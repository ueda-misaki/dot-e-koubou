import './style.css'
import { artworkPixels, gallery, palette, templates } from './art'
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

function start() {
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  el('app').innerHTML = markup

  const storageKey = 'dot-e-koubou.project.v1'
  const canvas = el<HTMLCanvasElement>('canvas')
  const preview = el<HTMLCanvasElement>('preview')
  const viewport = el('viewport')
  const board = el('board')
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
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw !== null) project = readProject(raw)
  } catch {
    storageMessage = '保存データを開けませんでした · Autosave unavailable'
  }

  let tool: Tool = 'pen'
  let ink = colorInput.value
  let mirror: Mirror = 'none'
  let grid = true
  let zoom = 100
  let pan = { x: 0, y: 0 }
  let timer: number | undefined
  let playingFrame = 0
  let noticeTimer: number | undefined

  type Snapshot = Pick<Project, 'size' | 'frames' | 'active'> & Partial<Pick<Project, 'fps' | 'recent'>>
  const undo: Snapshot[] = []
  const redo: Snapshot[] = []
  type Gesture = {
    id: number
    start: Point
    last: Point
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
    const { size, frames, active, fps, recent } = project
    return structuredClone(includeSettings ? { size, frames, active, fps, recent } : { size, frames, active })
  }

  function notice(message: string) {
    const status = el('notice')
    status.textContent = message
    status.hidden = false
    window.clearTimeout(noticeTimer)
    noticeTimer = window.setTimeout(() => { status.hidden = true }, 3800)
  }

  function save() {
    let message = '自動保存済み'
    try {
      localStorage.setItem(storageKey, JSON.stringify(project))
      storageMessage = ''
    } catch {
      message = '自動保存できません'
    }
    const status = el('save-state')
    status.textContent = message
    status.title = message === '自動保存済み' ? 'Autosaved on this device' : 'Autosave unavailable'
    status.classList.toggle('warning', message !== '自動保存済み')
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
    buttons('.swatch').forEach(node => node.setAttribute('aria-pressed', String(node.title === color)))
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
    stop()
    playingFrame = project.active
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

  function render() {
    drawPixels(canvas, [activePixels()], project.size)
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
  }

  function selectTool(next: Tool) {
    tool = next
    viewport.dataset.tool = tool
    buttons('.tools [data-tool]').forEach(node => {
      node.setAttribute('aria-pressed', String(node.dataset.tool === tool))
    })
  }

  function finishPixels(pixels: Pixels, usedColor?: string) {
    if (pixels.every((pixel, i) => pixel === activePixels()[i])) return
    edit(() => {
      project.frames[project.active] = pixels
      if (usedColor) remember(usedColor)
    })
  }

  function pixelAt(event: PointerEvent): Point {
    const bounds = canvas.getBoundingClientRect()
    const coordinate = (offset: number, length: number) =>
      Math.max(0, Math.min(project.size - 1, Math.floor(offset * project.size / length)))
    return { x: coordinate(event.clientX - bounds.left, bounds.width), y: coordinate(event.clientY - bounds.top, bounds.height) }
  }

  function updateGesture(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    if (gesture.tool === 'pan') {
      pan = { x: gesture.offset.x + event.clientX - gesture.start.x, y: gesture.offset.y + event.clientY - gesture.start.y }
      updateView()
      return
    }
    const point = pixelAt(event)
    const { start, last, tool: currentTool } = gesture
    if (currentTool === 'line' || currentTool === 'rectangle') {
      gesture.pixels = activePixels().slice()
      const shape = currentTool === 'line' ? line : rectangle
      paint(gesture.pixels, shape(start, point), project.size, gesture.mirror, gesture.ink)
    } else {
      paint(gesture.pixels, line(last, point), project.size, gesture.mirror, currentTool === 'eraser' ? null : gesture.ink)
    }
    gesture.last = point
    drawPixels(canvas, [gesture.pixels], project.size)
  }

  viewport.addEventListener('pointerdown', event => {
    if (gesture || event.button !== 0 || !event.isPrimary || (tool !== 'pan' && event.target !== canvas)) return
    event.preventDefault()
    const point = pixelAt(event)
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
    if (tool === 'fill') {
      const pixels = activePixels().slice()
      flood(pixels, point, project.size, mirror, ink)
      finishPixels(pixels, ink)
      return
    }
    gesture = tool === 'pan'
      ? { id: event.pointerId, tool, start: { x: event.clientX, y: event.clientY }, offset: { ...pan } }
      : { id: event.pointerId, tool, start: point, last: point, pixels: activePixels().slice(), ink, mirror }
    viewport.setPointerCapture(event.pointerId)
    updateGesture(event)
  })
  viewport.addEventListener('pointermove', updateGesture)
  viewport.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return
    updateGesture(event)
    const finished = gesture
    gesture = undefined
    if (finished.tool !== 'pan') finishPixels(finished.pixels, finished.tool === 'eraser' ? undefined : finished.ink)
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
  el('palette').replaceChildren(...palette.map(swatch))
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
      project.size = size
      project.frames = [blank(size)]
      project.active = 0
    })
  }
  onClick('undo', () => restore(undo, redo))
  onClick('redo', () => restore(redo, undo))
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || /INPUT|SELECT|TEXTAREA/.test((event.target as HTMLElement)?.tagName ?? '')) return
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
      if (!gesture) finishPixels(artworkPixels(art, project.size))
    }
    el('templates').append(node)
  }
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

  function exportPng(sheet: boolean) {
    const target = document.createElement('canvas')
    const scale = Number(el<HTMLSelectElement>('export-scale').value)
    drawPixels(target, sheet ? project.frames : [activePixels()], project.size, scale)
    const suffix = sheet ? 'spritesheet' : `frame-${project.active + 1}`
    target.toBlob(blob => {
      if (!blob) { notice('PNG を作成できませんでした · PNG export failed'); return }
      download(blob, `dot-e-koubou-${suffix}.png`)
    }, 'image/png')
    closeMenus()
  }
  onClick('export-png', () => exportPng(false))
  onClick('export-sheet', () => exportPng(true))
  onClick('save-project', () => {
    download(new Blob([JSON.stringify(project)], { type: 'application/json' }), 'dot-e-koubou.json')
    closeMenus()
  })
  onClick('load-project', () => { closeMenus(); fileInput.click() })
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    try {
      const imported = readProject(await file.text())
      if (gesture) return
      stop()
      resetView()
      edit(() => { project = imported }, true)
      notice('プロジェクトを読み込みました · Project opened')
    } catch {
      notice('JSON を読み込めませんでした · Invalid project file')
    }
  }

  selectTool(tool)
  render()
  if (storageMessage) {
    el('save-state').textContent = '自動保存を未確認'
    el('save-state').classList.add('warning')
    notice(storageMessage)
  } else {
    save()
  }
}

try {
  start()
  window.studioReady = true
} catch (error) {
  window.showBootError(error)
}
