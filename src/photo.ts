import type { Pixels, Size } from './project'

export async function photoPixels(file: File, size: Size, palette: string[], dither: boolean): Promise<Pixels> {
  const url = URL.createObjectURL(file)
  const image = new Image()
  try {
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    const scale = size / Math.max(image.naturalWidth, image.naturalHeight)
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    ctx.drawImage(image, Math.floor((size - width) / 2), Math.floor((size - height) / 2), width, height)
    return quantize(ctx.getImageData(0, 0, size, size), palette, dither)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function quantize(image: ImageData, palette: string[], dither: boolean): Pixels {
  const { data, width, height } = image
  const colors = palette.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)))
  const samples = Float32Array.from(data)
  const neighbors = [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]]
  return Array.from({ length: width * height }, (_, i) => {
    const offset = i * 4
    if (data[offset + 3] < 128) return null
    const rgb = [0, 1, 2].map(channel => Math.max(0, Math.min(255, samples[offset + channel])))
    let best = 0
    let distance = Infinity
    colors.forEach((color, index) => {
      const squared = color.reduce((sum, value, channel) => sum + (value - rgb[channel]) ** 2, 0)
      if (squared < distance) {
        best = index
        distance = squared
      }
    })
    if (dither) {
      const x = i % width
      const y = Math.floor(i / width)
      const error = rgb.map((value, channel) => value - colors[best][channel])
      for (const [dx, dy, weight] of neighbors) {
        if (x + dx < 0 || x + dx >= width || y + dy >= height) continue
        const next = ((y + dy) * width + x + dx) * 4
        if (data[next + 3] < 128) continue
        error.forEach((value, channel) => { samples[next + channel] += value * weight / 16 })
      }
    }
    return palette[best]
  })
}
