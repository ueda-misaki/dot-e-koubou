import './style.css'
import { artworkPixels, gallery, misakiPalette, palette, templates } from './art'
import { randomPalette } from './colors'
import { facePixels, type Face } from './face'
import { makeGuide, drawGuide, type NumberGuide } from './numbers'
import { photoPixels } from './photo'
import { encodeGif } from './gif'
import {
  blank, drawPixels, flood, line, paint, readProject, rectangle,
  type Mirror, type Pixels, type Point, type Project, type Size,
} from './project'
import { icon, markup, type Tool } from './ui'

declare global {
  interface Window {
    showBootError(error: unknown): void
    studioReady: boolean
  }
}

const reactions = {
  png: ['PNG、焼けたよ〜！', 'つやつやのドット、PNGでお持ち帰り〜。'],
  gif: ['GIFできた！ 星煎餅も踊ってる〜。', '動いた動いた！ 私の初作品より身軽だね〜。'],
  save: ['保存したよ〜。私みたいに置き場所忘れないでね。', 'よし、ここまで袋にとじとこ。湿気る前にね！'],
  photo: ['写真がドットになったよ〜。ここからは先輩の筆で！', '色をぎゅっと詰めたよ。星煎餅サイズだね〜。'],
  face: ['いい顔！ 星煎餅の袋に載せたいな〜。', 'お顔できたよ〜。前髪の仕上げは先輩におまかせ！'],
  numbers: ['ぜんぶぴったり！ 私から星煎餅ひとつ、どうぞ〜！', 'ぬりえ完成！ 最後のひと粒まできれいに焼けたね〜。'],
  template: ['ひな形、ぽんっ。ここから先は先輩の味つけね！', 'ひな形を広げたよ〜。私も横で一枚焼こっかな。'],
}

function start() {
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  el('app').innerHTML = markup

  const storageKey = 'dot-e-koubou.project.v1'
  const canvas = el<HTMLCanvasElement>('canvas')
  const preview = el<HTMLCanvasElement>('preview')
  const viewport = el('viewport')
  const board = el('board')
  const cursor = el('keyboard-cursor')
  const sizeSelect = el<HTMLSelectElement>('size')
  const colorInput = el<HTMLInputElement>('color')
  const slider = el<HTMLInputElement>('zoom')
  const fpsInput = el<HTMLInputElement>('fps')
  const fileInput = el<HTMLInputElement>('project-file')
  const buttons = <T extends HTMLElement = HTMLButtonElement>(selector: string) => [...document.querySelectorAll<T>(selector)]
  const button = (id: string) => el<HTMLButtonElement>(id)
  const onClick = (id: string, callback: () => void) => button(id).addEventListener('click', callback)

  let project: Project = { version: 1, size: 32, frames: [artworkPixels(gallery[0], 32)], active: 0, fps: 6, recent: [] }
  let storageMessage = ''
  let savedProject: string | null = null
  try {
    savedProject = localStorage.getItem(storageKey)
    if (savedProject !== null) project = readProject(savedProject)
  } catch {
    storageMessage = '保存データを開けませんでした · Autosave unavailable'
  }

  let tool: Tool = 'pen'
  let ink = colorInput.value
  let mirror: Mirror = 'none'
  let grid = true
  let zoom = 100
  let pan = { x: 0, y: 0 }
  let cursorCell: Point = { x: 0, y: 0 }
  let timer: number | undefined
  let playingFrame = 0
  let noticeTimer: number | undefined
  const nextReaction = { png: 0, gif: 0, save: 0, template: 0, photo: 0, face: 0, numbers: 0 }
  let cachedGuide: NumberGuide | undefined
  let renderedGuide: NumberGuide | undefined
  const guideCanvas = el<HTMLCanvasElement>('number-guide')
  const guideToggle = el<HTMLInputElement>('show-guide')
  function activeGuide() {
    const guide = project.guide
    if (guide?.frame !== project.active) return undefined
    if (cachedGuide?.target !== guide.target || cachedGuide.frame !== guide.frame) {
      cachedGuide = makeGuide(guide.frame, guide.target)
    }
    return cachedGuide
  }

  type Snapshot = Pick<Project, 'size' | 'frames' | 'active'> & Partial<Pick<Project, 'fps' | 'recent'>> & { guide: Project['guide'] }
  const undo: Snapshot[] = []
  const redo: Snapshot[] = []
  type Gesture = {
    id: number
    start: Point
    last?: Point
    pixels: Pixels
    tool: 'pen' | 'eraser' | 'line' | 'rectangle'
    ink: string
    mirror: Mirror
  } | {
    id: number
    tool: 'pan'
    start: Point
    offset: Point
  }
  let gesture: Gesture | undefined
  const activePixels = () => project.frames[project.active]
  function snapshot(includeSettings = false): Snapshot {
    const { size, frames, active, fps, recent, guide } = project
    return { ...structuredClone(includeSettings ? { size, frames, active, fps, recent } : { size, frames, active }), guide }
  }

  function notice(message: string) {
    const status = el('notice')
    status.textContent = message
    status.hidden = false
    window.clearTimeout(noticeTimer)
    noticeTimer = window.setTimeout(() => { status.hidden = true }, 3800)
  }

  function react(event: keyof typeof reactions) {
    const lines = reactions[event]
    notice(lines[nextReaction[event]])
    nextReaction[event] = (nextReaction[event] + 1) % lines.length
  }

  function save() {
    let error = ''
    try {
      if (localStorage.getItem(storageKey) !== savedProject) {
        error = '別のタブで保存データが変更されました · Autosave paused because saved data changed in another tab'
      } else {
        const serialized = JSON.stringify(project)
        localStorage.setItem(storageKey, serialized)
        savedProject = serialized
      }
    } catch {
      error = '自動保存できません · Autosave unavailable'
    }
    const status = el('save-state')
    status.textContent = error ? error.split(' · ')[0] : '自動保存済み'
    status.title = error || 'Autosaved on this device'
    status.classList.toggle('warning', Boolean(error))
  }

  function edit(change: () => void, includeSettings = false) {
    undo.push(snapshot(includeSettings))
    if (undo.length > 64) undo.shift()
    redo.length = 0
    change()
    save()
    render()
  }

  function restore(from: Snapshot[], to: Snapshot[]) {
    if (gesture) return
    const prior = from.pop()
    if (!prior) return
    stop()
    to.push(snapshot(prior.fps !== undefined))
    if (prior.size !== project.size) resetView()
    Object.assign(project, prior)
    save()
    render()
  }

  function updateView() {
    const fit = Math.min(viewport.clientWidth, viewport.clientHeight) - 28
    const cell = Math.max(2, Math.floor(fit / project.size * zoom / 100))
    const width = cell * project.size
    const maxX = Math.max(0, (width - viewport.clientWidth) / 2 + 14)
    const maxY = Math.max(0, (width - viewport.clientHeight) / 2 + 14)
    pan.x = Math.max(-maxX, Math.min(maxX, pan.x))
    pan.y = Math.max(-maxY, Math.min(maxY, pan.y))
    board.style.setProperty('--board-size', width + 'px')
    board.style.setProperty('--cell', cell + 'px')
    board.style.setProperty('--check', cell * 2 + 'px')
    board.style.transform = `translate(${pan.x}px, ${pan.y}px)`
    board.classList.toggle('with-grid', grid)
    slider.value = String(zoom)
    el('zoom-value').textContent = zoom + '%'
    button('zoom-in').disabled = zoom === Number(slider.max)
    button('zoom-out').disabled = zoom === Number(slider.min)
    button('grid').setAttribute('aria-pressed', String(grid))
  }

  function resetView() {
    zoom = 100
    pan = { x: 0, y: 0 }
  }

  function moveCursor(point: Point) {
    const clamp = (coordinate: number) => Math.max(0, Math.min(project.size - 1, coordinate))
    cursorCell = { x: clamp(point.x), y: clamp(point.y) }
    cursor.style.left = `${cursorCell.x / project.size * 100}%`
    cursor.style.top = `${cursorCell.y / project.size * 100}%`
  }

  function revealCursor() {
    const cell = cursor.getBoundingClientRect()
    const visible = viewport.getBoundingClientRect()
    const offset = (start: number, end: number, min: number, max: number) =>
      Math.max(0, min - start) + Math.min(0, max - end)
    pan.x += offset(cell.left, cell.right, visible.left + 2, visible.right - 2)
    pan.y += offset(cell.top, cell.bottom, visible.top + 2, visible.bottom - 2)
    updateView()
  }

  function swatch(color: string) {
    const node = document.createElement('button')
    node.className = 'swatch'
    node.type = 'button'
    node.style.setProperty('--ink', color)
    node.title = color
    node.setAttribute('aria-label', color)
    node.setAttribute('aria-pressed', String(color === ink))
    node.onclick = () => selectColor(color)
    return node
  }

  function selectColor(color: string) {
    ink = color
    colorInput.value = color
    buttons('.swatch, #number-colors button').forEach(node => node.setAttribute('aria-pressed', String(node.title === color)))
  }

  function remember(color: string) {
    project.recent = [color, ...project.recent.filter(item => item !== color)].slice(0, 8)
  }

  function showPreview() {
    drawPixels(preview, [project.frames[playingFrame % project.frames.length]], project.size)
  }

  function stop() {
    window.clearInterval(timer)
    timer = undefined
  }

  function play() {
    if (timer === undefined) playingFrame = project.active
    stop()
    timer = window.setInterval(() => {
      playingFrame = (playingFrame + 1) % project.frames.length
      showPreview()
    }, 1000 / project.fps)
    renderPlayback()
  }

  function renderPlayback() {
    if (timer === undefined) playingFrame = project.active
    showPreview()
    const playing = timer !== undefined
    const playback = button('play')
    playback.innerHTML = icon(playing ? 'pause' : 'play')
    playback.setAttribute('aria-label', playing ? '停止 · Stop' : '再生 · Play')
    playback.title = playback.getAttribute('aria-label')!
    playback.setAttribute('aria-pressed', String(playing))
    playback.disabled = project.frames.length < 2
  }

  function renderGuide(pixels = activePixels()) {
    const current = activeGuide()
    guideCanvas.hidden = !current || !guideToggle.checked
    if (current && guideToggle.checked) drawGuide(guideCanvas, current, pixels, project.size)
  }

  function renderNumberPalette() {
    const current = activeGuide()
    el('number-palette').hidden = !current
    if (!current) return
    const counts = current.colors.map(() => 0)
    current.numbers.forEach((number, i) => {
      if (number && activePixels()[i] !== current.target[i]) counts[number - 1]++
    })
    const list = el('number-colors')
    if (renderedGuide !== current) {
      renderedGuide = current
      list.replaceChildren(...current.colors.map((color, i) => {
        const node = document.createElement('button')
        node.type = 'button'
        node.title = color
        node.style.setProperty('--ink', color)
        node.setAttribute('aria-pressed', String(color === ink))
        node.innerHTML = `<span class="chip" aria-hidden="true"></span><span>${i + 1}</span><span class="done" aria-hidden="true"></span>`
        node.onclick = () => selectColor(color)
        return node
      }))
    }
    counts.forEach((count, i) => {
      const node = list.children[i]
      node.querySelector('.done')!.textContent = count ? '' : '✓'
      node.setAttribute('aria-label', `${i + 1}番 ${current.colors[i]}、${count ? `あと${count}マス` : 'ぬれたよ'}`)
    })
  }

  function render() {
    moveCursor(cursorCell)
    drawPixels(canvas, [activePixels()], project.size)
    renderGuide()
    renderNumberPalette()
    sizeSelect.value = String(project.size)
    button('undo').disabled = !undo.length
    button('redo').disabled = !redo.length
    el('recent').replaceChildren(...project.recent.map(swatch))
    fpsInput.value = String(project.fps)
    el('fps-value').textContent = String(project.fps)
    const frames = el('frames')
    for (let i = 0; i < 4; i++) {
      const node = frames.children[i] as HTMLButtonElement
      const exists = i < project.frames.length
      node.disabled = !exists
      node.classList.toggle('empty', !exists)
      node.setAttribute('aria-pressed', String(i === project.active))
      const thumbnail = node.querySelector('canvas')!
      thumbnail.hidden = !exists
      if (exists) drawPixels(thumbnail, [project.frames[i]], project.size)
    }
    button('add-frame').disabled = project.frames.length === 4
    button('duplicate-frame').disabled = project.frames.length === 4
    button('delete-frame').disabled = project.frames.length === 1
    renderPlayback()
    updateView()
    if (document.activeElement === canvas && !gesture) revealCursor()
  }

  function selectTool(next: Tool) {
    tool = next
    viewport.dataset.tool = tool
    buttons('.tools [data-tool]').forEach(node => {
      node.setAttribute('aria-pressed', String(node.dataset.tool === tool))
    })
  }

  function finishPixels(pixels: Pixels, usedColor?: string, replace = false) {
    const current = activeGuide()
    if (!(replace && current) && pixels.every((pixel, i) => pixel === activePixels()[i])) return
    const complete = (frame: Pixels) => current?.target.every((color, i) => frame[i] === color)
    const justCompleted = !replace && !complete(activePixels()) && complete(pixels)
    edit(() => {
      if (replace && current) project.guide = undefined
      project.frames[project.active] = pixels
      if (usedColor) remember(usedColor)
    })
    if (justCompleted) react('numbers')
  }

  function pixelAt(event: PointerEvent): Point | undefined {
    const bounds = canvas.getBoundingClientRect()
    const visible = viewport.getBoundingClientRect()
    const { clientX, clientY } = event
    if (clientX < Math.max(bounds.left, visible.left) || clientX >= Math.min(bounds.right, visible.right)
      || clientY < Math.max(bounds.top, visible.top) || clientY >= Math.min(bounds.bottom, visible.bottom)) return
    return {
      x: Math.floor((clientX - bounds.left) * project.size / bounds.width),
      y: Math.floor((clientY - bounds.top) * project.size / bounds.height),
    }
  }

  function applyAt(point: Point) {
    if (tool === 'picker') {
      const sample = activePixels()[point.y * project.size + point.x]
      if (sample) {
        selectColor(sample)
        remember(sample)
        save()
        render()
      }
      return
    }
    const pixels = activePixels().slice()
    const current = activeGuide()
    if (tool === 'fill' && current) {
      // Use the guide boundaries for the bucket, while keeping the result in the frame.
      const regions = current.target.slice()
      flood(regions, point, project.size, mirror, '', current.numbers)
      regions.forEach((region, i) => { if (region === '') pixels[i] = ink })
    } else if (tool === 'fill') {
      flood(pixels, point, project.size, mirror, ink)
    } else {
      paint(pixels, [point], project.size, mirror, tool === 'eraser' ? null : ink, current?.numbers)
    }
    finishPixels(pixels, tool === 'eraser' ? undefined : ink)
  }

  canvas.addEventListener('focus', revealCursor)
  canvas.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { x, y } = cursorCell
    switch (event.key) {
      case 'ArrowLeft': moveCursor({ x: x - 1, y }); break
      case 'ArrowRight': moveCursor({ x: x + 1, y }); break
      case 'ArrowUp': moveCursor({ x, y: y - 1 }); break
      case 'ArrowDown': moveCursor({ x, y: y + 1 }); break
      case ' ':
      case 'Enter':
        event.preventDefault()
        if (!gesture) {
          revealCursor()
          applyAt(cursorCell)
        }
        return
      default: return
    }
    event.preventDefault()
    if (!gesture) revealCursor()
  })

  function updateGesture(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    if (gesture.tool === 'pan') {
      pan = { x: gesture.offset.x + event.clientX - gesture.start.x, y: gesture.offset.y + event.clientY - gesture.start.y }
      updateView()
      return
    }
    const point = pixelAt(event)
    if (!point) {
      gesture.last = undefined
      return
    }
    const { start, last, tool: currentTool } = gesture
    const numbers = activeGuide()?.numbers
    if (currentTool === 'line' || currentTool === 'rectangle') {
      gesture.pixels = activePixels().slice()
      const shape = currentTool === 'line' ? line : rectangle
      paint(gesture.pixels, shape(start, point), project.size, gesture.mirror, gesture.ink, numbers)
    } else {
      paint(gesture.pixels, line(last ?? point, point), project.size, gesture.mirror, currentTool === 'eraser' ? null : gesture.ink, numbers)
    }
    gesture.last = point
    moveCursor(point)
    drawPixels(canvas, [gesture.pixels], project.size)
    renderGuide(gesture.pixels)
  }

  viewport.addEventListener('pointerdown', event => {
    if (gesture || event.button !== 0 || !event.isPrimary || (tool !== 'pan' && event.target !== canvas)) return
    if (event.pointerType === 'touch' && event.target !== canvas) return
    if (tool === 'pan') {
      event.preventDefault()
      gesture = { id: event.pointerId, tool, start: { x: event.clientX, y: event.clientY }, offset: { ...pan } }
    } else {
      const point = pixelAt(event)
      if (!point) return
      event.preventDefault()
      moveCursor(point)
      if (tool === 'picker' || tool === 'fill') {
        applyAt(point)
        return
      }
      gesture = { id: event.pointerId, tool, start: point, last: point, pixels: activePixels().slice(), ink, mirror }
    }
    viewport.setPointerCapture(event.pointerId)
    updateGesture(event)
  })
  function endGesture(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    const finished = gesture
    gesture = undefined
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId)
    if (finished.tool !== 'pan') finishPixels(finished.pixels, finished.tool === 'eraser' ? undefined : finished.ink)
  }
  viewport.addEventListener('pointermove', event => {
    if ((event.buttons & 1) === 0) endGesture(event)
    else updateGesture(event)
  })
  viewport.addEventListener('pointerup', event => {
    if (event.button === 0) updateGesture(event)
    endGesture(event)
  })
  const cancelGesture = (event: PointerEvent) => {
    if (gesture?.id !== event.pointerId) return
    if (gesture.tool === 'pan') pan = gesture.offset
    gesture = undefined
    render()
  }
  viewport.addEventListener('pointercancel', cancelGesture)
  viewport.addEventListener('lostpointercapture', cancelGesture)

  buttons('.tools button').forEach(node => { node.onclick = () => selectTool(node.dataset.tool as Tool) })
  const paletteChoice = el<HTMLSelectElement>('palette-choice')
  const selectedPalette = () => paletteChoice.value === 'misaki' ? misakiPalette : palette
  function renderPalette() {
    el('palette').replaceChildren(...selectedPalette().map(swatch))
  }
  paletteChoice.onchange = renderPalette
  renderPalette()
  onClick('random-palette', () => {
    const customPalette = el('custom-palette')
    customPalette.replaceChildren(...randomPalette().map(swatch))
    customPalette.hidden = false
  })
  colorInput.oninput = () => selectColor(colorInput.value)
  el<HTMLSelectElement>('mirror').onchange = event => { mirror = (event.currentTarget as HTMLSelectElement).value as Mirror }
  onClick('grid', () => { grid = !grid; updateView() })
  slider.oninput = () => { zoom = Number(slider.value); updateView() }
  function stepZoom(delta: number) {
    zoom = Math.max(Number(slider.min), Math.min(Number(slider.max), zoom + delta))
    updateView()
  }
  onClick('zoom-in', () => stepZoom(25))
  onClick('zoom-out', () => stepZoom(-25))
  new ResizeObserver(updateView).observe(viewport)

  sizeSelect.onchange = () => {
    const size = Number(sizeSelect.value) as Size
    if (size === project.size) return
    if (gesture || !window.confirm('サイズを変更して全フレームを消去しますか？\nChange size and clear all frames?')) {
      sizeSelect.value = String(project.size)
      return
    }
    stop()
    resetView()
    edit(() => {
      project.guide = undefined
      project.size = size
      project.frames = [blank(size)]
      project.active = 0
    })
  }
  onClick('undo', () => restore(undo, redo))
  onClick('redo', () => restore(redo, undo))
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey)) return
    const key = event.key.toLowerCase()
    if (key !== 'z' && key !== 'y') return
    event.preventDefault()
    if (key === 'y' || event.shiftKey) restore(redo, undo)
    else restore(undo, redo)
  })

  for (let i = 0; i < 4; i++) {
    const node = document.createElement('button')
    node.type = 'button'
    node.setAttribute('aria-label', `フレーム ${i + 1} · Frame ${i + 1}`)
    node.innerHTML = `<canvas aria-hidden="true"></canvas><span>${i + 1}</span>`
    node.onclick = () => {
      if (gesture || i >= project.frames.length) return
      project.active = i
      save()
      render()
    }
    el('frames').append(node)
  }

  function insertFrame(copy: boolean) {
    if (gesture || project.frames.length >= 4) return
    stop()
    edit(() => {
      const { guide } = project
      if (guide && guide.frame > project.active) project.guide = { ...guide, frame: guide.frame + 1 }
      project.frames.splice(project.active + 1, 0, copy ? activePixels().slice() : blank(project.size))
      project.active++
    })
  }

  onClick('add-frame', () => insertFrame(false))
  onClick('duplicate-frame', () => insertFrame(true))
  onClick('delete-frame', () => {
    if (gesture || project.frames.length <= 1) return
    stop()
    edit(() => {
      const { guide } = project
      if (guide?.frame === project.active) project.guide = undefined
      else if (guide && guide.frame > project.active) project.guide = { ...guide, frame: guide.frame - 1 }
      project.frames.splice(project.active, 1)
      project.active = Math.min(project.active, project.frames.length - 1)
    })
  })
  onClick('play', () => {
    if (timer === undefined) play()
    else { stop(); renderPlayback() }
  })
  fpsInput.oninput = () => {
    project.fps = Number(fpsInput.value)
    el('fps-value').textContent = fpsInput.value
    if (timer !== undefined) play()
    save()
  }

  for (const art of templates) {
    const node = document.createElement('button')
    node.innerHTML = `<canvas aria-hidden="true"></canvas><span>${art.name} <small>${art.english}</small></span>`
    node.style.setProperty('--art-backdrop', art.backdrop)
    drawPixels(node.querySelector('canvas')!, [artworkPixels(art, 16)], 16)
    node.onclick = () => {
      if (gesture) return
      finishPixels(artworkPixels(art, project.size), undefined, true)
      react('template')
    }
    el('templates').append(node)
  }
  const photoInput = el<HTMLInputElement>('photo-file')
  photoInput.onchange = async () => {
    const file = photoInput.files?.[0]
    photoInput.value = ''
    if (!file) return
    const { size, frames, active } = project
    const source = activePixels()
    const colors = selectedPalette()
    const dither = el<HTMLInputElement>('photo-dither').checked
    photoInput.disabled = true
    try {
      const pixels = await photoPixels(file, size, colors, dither)
      if (gesture || frames !== project.frames || active !== project.active || source !== activePixels()) {
        notice('キャンバスが変わったみたい。写真をもう一度選んでね〜。')
        return
      }
      finishPixels(pixels, undefined, true)
      react('photo')
    } catch {
      notice('写真が開けなかったよ。別の一枚で焼いてみよっか。')
    } finally {
      photoInput.disabled = false
    }
  }

  const facePreview = el<HTMLCanvasElement>('face-preview')
  const faceParts = buttons<HTMLSelectElement>('[data-face-part]')
  const readFace = () => Object.fromEntries(faceParts.map(part => [part.dataset.facePart, Number(part.value)])) as Face
  const renderFace = () => drawPixels(facePreview, [facePixels(readFace())], 32)
  faceParts.forEach(part => { part.onchange = renderFace })
  onClick('random-face', () => {
    faceParts.forEach(part => { part.selectedIndex = Math.floor(Math.random() * part.options.length) })
    renderFace()
  })
  onClick('apply-face', () => {
    if (gesture) return
    if (project.size !== 32 && !window.confirm('全フレームを 32 × 32 に変換します。細い線が消えることがあります。続けますか？')) return
    const pixels = facePixels(readFace())
    if (project.size === 32) {
      finishPixels(pixels, undefined, true)
    } else {
      const size = project.size
      stop()
      resetView()
      edit(() => {
        project.guide = undefined
        project.frames = project.frames.map((frame, index) => {
          if (index === project.active) return pixels
          return Array.from({ length: 32 ** 2 }, (_, i) => {
            const x = Math.floor((i % 32 + 0.5) * size / 32)
            const y = Math.floor((Math.floor(i / 32) + 0.5) * size / 32)
            return frame[y * size + x]
          })
        })
        project.size = 32
      })
    }
    react('face')
  })
  renderFace()

  const numberTemplate = el<HTMLSelectElement>('number-template')
  numberTemplate.replaceChildren(...templates.map((art, i) => new Option(art.name, String(i))))
  guideToggle.onchange = () => renderGuide()
  onClick('start-numbers', () => {
    if (gesture) return
    const target = artworkPixels(templates[Number(numberTemplate.value)], project.size)
    selectTool('pen')
    guideToggle.checked = true
    edit(() => {
      project.guide = { frame: project.active, target }
      project.frames[project.active] = blank(project.size)
    })
    selectColor(activeGuide()!.colors[0])
    notice('番号と色を合わせてみてね。まずはひと粒から〜！')
  })

  for (const art of gallery) {
    const node = document.createElement('figure')
    node.style.setProperty('--art-backdrop', art.backdrop)
    node.innerHTML = `<div><canvas aria-hidden="true"></canvas></div><figcaption>${art.name} <small>${art.english}</small></figcaption>`
    drawPixels(node.querySelector('canvas')!, [artworkPixels(art, 32)], 32)
    el('gallery').append(node)
  }

  const menus = buttons<HTMLDetailsElement>('details.files')
  function closeMenus() { menus.forEach(node => { node.open = false }) }
  menus.forEach(node => node.querySelector('summary')!.addEventListener('click', () => {
    if (!node.open) menus.filter(other => other !== node).forEach(other => { other.open = false })
  }))
  document.addEventListener('click', event => { if (!(event.target as Element).closest('details.files')) closeMenus() })
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenus() })

  function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const exportScale = () => Number(el<HTMLSelectElement>('export-scale').value)

  function exportPng(sheet: boolean) {
    const target = document.createElement('canvas')
    const scale = exportScale()
    drawPixels(target, sheet ? project.frames : [activePixels()], project.size, scale)
    const suffix = sheet ? 'spritesheet' : `frame-${project.active + 1}`
    target.toBlob(blob => {
      if (!blob) { notice('PNG、焼き損ねちゃった。もう一枚いこっか。'); return }
      download(blob, `dot-e-koubou-${suffix}.png`)
      react('png')
    }, 'image/png')
    closeMenus()
  }
  onClick('export-png', () => exportPng(false))
  onClick('export-sheet', () => exportPng(true))
  onClick('export-gif', () => {
    try {
      const gif = encodeGif(project, exportScale())
      download(new Blob([gif], { type: 'image/gif' }), 'dot-e-koubou.gif')
      react('gif')
    } catch {
      notice('GIF、途中でこけちゃった。もう一回いこ〜。')
    }
    closeMenus()
  })
  onClick('save-project', () => {
    download(new Blob([JSON.stringify(project)], { type: 'application/json' }), 'dot-e-koubou.json')
    react('save')
    closeMenus()
  })
  onClick('load-project', () => { closeMenus(); fileInput.click() })
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    try {
      const imported = readProject(await file.text())
      if (gesture) {
        notice('操作を終えてから再度読み込んでください · Finish the current gesture and reopen the project file')
        return
      }
      stop()
      resetView()
      notice('プロジェクトを読み込みました · Project opened')
      edit(() => { project = imported }, true)
    } catch {
      notice('JSON を読み込めませんでした · Invalid project file')
    }
  }

  selectTool(tool)
  render()
  if (storageMessage) {
    const status = el('save-state')
    status.textContent = storageMessage.split(' · ')[0]
    status.title = storageMessage
    status.classList.add('warning')
  } else {
    save()
  }
}

try {
  start()
  window.studioReady = true
  document.getElementById('boot-error')?.setAttribute('hidden', '')
} catch (error) {
  window.showBootError(error)
}
