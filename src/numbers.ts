import type { Pixels, Size } from './project'

export interface NumberGuide {
  frame: number
  target: Pixels
  colors: string[]
  numbers: number[]
}

export function makeGuide(frame: number, target: Pixels): NumberGuide {
  const colors = [...new Set(target.filter(color => color !== null))]
  const numbers = target.map(color => color === null ? 0 : colors.indexOf(color) + 1)
  return { frame, target, colors, numbers }
}

export function drawGuide(canvas: HTMLCanvasElement, guide: NumberGuide, pixels: Pixels, size: Size) {
  const cell = 24
  const width = size * cell
  if (canvas.width !== width) canvas.width = canvas.height = width
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, width, width)
  ctx.font = 'bold 18px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  guide.numbers.forEach((number, i) => {
    if (!number || pixels[i] === guide.target[i]) return
    const x = (i % size) * cell
    const y = Math.floor(i / size) * cell
    if (pixels[i] === null) {
      ctx.fillStyle = '#fffaf0'
      ctx.fillRect(x, y, cell - 1, cell - 1)
    }
    ctx.lineWidth = 3
    ctx.strokeStyle = '#fffaf0'
    ctx.fillStyle = '#3a2f2a'
    ctx.strokeText(String(number), x + cell / 2, y + cell / 2, cell - 2)
    ctx.fillText(String(number), x + cell / 2, y + cell / 2, cell - 2)
  })
}
