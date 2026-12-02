export const sizes = [16, 32, 48, 64] as const
export type Size = typeof sizes[number]
export type Ink = string | null
export type Pixels = Ink[]
export type Mirror = 'none' | 'horizontal' | 'vertical' | 'quad'
export type Point = { x: number; y: number }

export interface GuideData {
  frame: number
  target: Pixels
}

export interface Project {
  version: 1
  size: Size
  frames: Pixels[]
  active: number
  fps: number
  recent: string[]
  guide?: GuideData
}

export const blank = (size: Size): Pixels => Array(size * size).fill(null)
const color = /^#[0-9a-f]{6}$/i

function isPixelFrame(frame: unknown, size: Size): frame is Pixels {
  return Array.isArray(frame) && frame.length === size ** 2 &&
    frame.every(ink => ink === null || (typeof ink === 'string' && color.test(ink)))
}

export function readProject(raw: string): Project {
  const value = JSON.parse(raw)
  if (!value || value.version !== 1 || !sizes.includes(value.size) ||
      !Array.isArray(value.frames) || value.frames.length < 1 || value.frames.length > 4 ||
      !value.frames.every((frame: unknown) => isPixelFrame(frame, value.size)) ||
      !Number.isInteger(value.active) || value.active < 0 || value.active >= value.frames.length ||
      !Number.isInteger(value.fps) || value.fps < 2 || value.fps > 12 ||
      !Array.isArray(value.recent) || value.recent.length > 8 ||
      !value.recent.every((ink: unknown) => typeof ink === 'string' && color.test(ink))) {
    throw new Error('Invalid project format')
  }
  const guide = value.guide
  if (guide !== undefined && (!guide || !Number.isInteger(guide.frame) ||
      guide.frame < 0 || guide.frame >= value.frames.length || !isPixelFrame(guide.target, value.size))) {
    throw new Error('Invalid project guide')
  }
  return {
    version: 1, size: value.size,
    frames: value.frames.map((frame: Pixels) => frame.map(ink => ink?.toLowerCase() ?? null)),
    active: value.active, fps: value.fps, recent: value.recent.map((ink: string) => ink.toLowerCase()),
    ...(guide && { guide: { frame: guide.frame, target: guide.target.map((ink: Ink) => ink?.toLowerCase() ?? null) } }),
  }
}

export function mirrored(point: Point, size: Size, mirror: Mirror): Point[] {
  const xs = mirror === 'horizontal' || mirror === 'quad' ? [point.x, size - 1 - point.x] : [point.x]
  const ys = mirror === 'vertical' || mirror === 'quad' ? [point.y, size - 1 - point.y] : [point.y]
  return ys.flatMap(y => xs.map(x => ({ x, y })))
}

export function line(from: Point, to: Point): Point[] {
  let { x, y } = from
  const dx = Math.abs(to.x - x), dy = -Math.abs(to.y - y)
  const sx = x < to.x ? 1 : -1, sy = y < to.y ? 1 : -1
  let error = dx + dy
  const points: Point[] = []
  while (true) {
    points.push({ x, y })
    if (x === to.x && y === to.y) return points
    const twice = 2 * error
    if (twice >= dy) { error += dy; x += sx }
    if (twice <= dx) { error += dx; y += sy }
  }
}

export function rectangle(from: Point, to: Point): Point[] {
  const a = { x: from.x, y: to.y }
  const b = { x: to.x, y: from.y }
  return [...line(from, a), ...line(a, to), ...line(to, b), ...line(b, from)]
}

export function paint(pixels: Pixels, points: Point[], size: Size, mirror: Mirror, ink: Ink, numbers?: number[]) {
  for (const point of points) {
    for (const { x, y } of mirrored(point, size, mirror)) {
      const i = y * size + x
      if (numbers?.[i] !== 0) pixels[i] = ink
    }
  }
}

export function flood(pixels: Pixels, origin: Point, size: Size, mirror: Mirror, ink: Ink, numbers?: number[]) {
  const source = pixels.slice()
  const visited = new Uint8Array(source.length)
  for (const start of mirrored(origin, size, mirror)) {
    const index = start.y * size + start.x
    const target = source[index]
    if (target === ink || numbers?.[index] === 0) continue
    const queue = [index]
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head]
      if (visited[i] || source[i] !== target || numbers?.[i] === 0) continue
      visited[i] = 1
      pixels[i] = ink
      const x = i % size
      if (x > 0) queue.push(i - 1)
      if (x < size - 1) queue.push(i + 1)
      if (i >= size) queue.push(i - size)
      if (i < source.length - size) queue.push(i + size)
    }
  }
}

export function drawPixels(canvas: HTMLCanvasElement, frames: Pixels[], size: Size, scale = 1) {
  const width = frames.length * size * scale
  const height = size * scale
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is unavailable')
  ctx.clearRect(0, 0, width, height)
  frames.forEach((pixels, frame) => pixels.forEach((ink, i) => {
    if (ink === null) return
    ctx.fillStyle = ink
    ctx.fillRect((frame * size + i % size) * scale, Math.floor(i / size) * scale, scale, scale)
  }))
}
