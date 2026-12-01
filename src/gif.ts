import type { Pixels, Project } from './project'

type RGB = [number, number, number]

function indexColors(pixels: Pixels) {
  const colors = [...new Set(pixels)].flatMap(ink => {
    if (ink === null) return []
    const rgb = Number.parseInt(ink.slice(1), 16)
    return [{ ink, rgb: [rgb >> 16, (rgb >> 8) & 255, rgb & 255] as RGB }]
  })
  const indices = new Map<string | null, number>([[null, 0]])
  const table: RGB[] = [[0, 0, 0]]

  // GIF reserves one of the 256 entries for transparency. Split larger
  // palettes along their widest RGB ranges and average each resulting group.
  const channels = [0, 1, 2] as const
  function addColors(group: typeof colors, slots: number) {
    if (slots === 1) {
      for (const { ink } of group) indices.set(ink, table.length)
      const average = (channel: number) =>
        Math.round(group.reduce((sum, { rgb }) => sum + rgb[channel], 0) / group.length)
      table.push([average(0), average(1), average(2)])
      return
    }
    const ranges = channels.map(channel => {
      const values = group.map(({ rgb }) => rgb[channel])
      return Math.max(...values) - Math.min(...values)
    })
    const channel = ranges.indexOf(Math.max(...ranges))
    group.sort((a, b) => a.rgb[channel] - b.rgb[channel])
    const leftSlots = Math.floor(slots / 2)
    const split = Math.floor(group.length * leftSlots / slots)
    addColors(group.slice(0, split), leftSlots)
    addColors(group.slice(split), slots - leftSlots)
  }

  if (colors.length > 255) addColors(colors, 255)
  else for (const { ink, rgb } of colors) {
    indices.set(ink, table.length)
    table.push(rgb)
  }
  return { table, pixels: Uint8Array.from(pixels, ink => indices.get(ink)!) }
}

function lzw(pixels: Uint8Array, minimum: number) {
  const clear = 1 << minimum
  const end = clear + 1
  const dictionary = new Map<number, number>()
  const bytes: number[] = []
  let next = end + 1
  let width = minimum + 1
  let buffer = 0
  let bits = 0
  function write(code: number) {
    buffer |= code << bits
    bits += width
    while (bits >= 8) {
      bytes.push(buffer & 255)
      buffer >>>= 8
      bits -= 8
    }
  }

  write(clear)
  let prefix = pixels[0]
  for (let i = 1; i < pixels.length; i++) {
    const pixel = pixels[i]
    const key = prefix * 256 + pixel
    const code = dictionary.get(key)
    if (code !== undefined) {
      prefix = code
      continue
    }
    write(prefix)
    // The decoder adds a dictionary entry one emitted code later.
    if (next === 1 << width && width < 12) width++
    if (next < 4096) dictionary.set(key, next++)
    else {
      write(clear)
      dictionary.clear()
      next = end + 1
      width = minimum + 1
    }
    prefix = pixel
  }
  write(prefix)
  if (next === 1 << width && width < 12) width++
  write(end)
  if (bits) bytes.push(buffer)
  return bytes
}

export function encodeGif({ frames, size, fps }: Pick<Project, 'frames' | 'size' | 'fps'>, scale: number) {
  const side = size * scale
  const bytes = [71, 73, 70, 56, 57, 97] // GIF89a
  const word = (value: number) => bytes.push(value & 255, value >> 8)
  word(side)
  word(side)
  bytes.push(0xf0, 0, 0, 0, 0, 0, 0, 0, 0) // Two-entry global table and background index 0
  bytes.push(0x21, 0xff, 11, ...new TextEncoder().encode('NETSCAPE2.0'), 3, 1, 0, 0, 0)

  frames.forEach((frame, i) => {
    const { table, pixels } = indexColors(frame)
    const tableBits = Math.ceil(Math.log2(Math.max(2, table.length)))
    const scaled = new Uint8Array(side * side)
    for (let y = 0; y < size; y++) {
      const start = y * scale * side
      for (let x = 0; x < size; x++) {
        scaled.fill(pixels[y * size + x], start + x * scale, start + (x + 1) * scale)
      }
      for (let dy = 1; dy < scale; dy++) scaled.copyWithin(start + dy * side, start, start + side)
    }

    bytes.push(0x21, 0xf9, 4, 0x09) // Restore background and use transparent index 0
    word(Math.round((i + 1) * 100 / fps) - Math.round(i * 100 / fps))
    bytes.push(0, 0, 0x2c)
    word(0)
    word(0)
    word(side)
    word(side)
    bytes.push(0x80 | (tableBits - 1))
    for (let j = 0; j < 1 << tableBits; j++) bytes.push(...(table[j] ?? [0, 0, 0]))
    const minimum = Math.max(2, tableBits)
    bytes.push(minimum)
    const compressed = lzw(scaled, minimum)
    for (let offset = 0; offset < compressed.length; offset += 255) {
      const block = compressed.slice(offset, offset + 255)
      bytes.push(block.length, ...block)
    }
    bytes.push(0)
  })
  bytes.push(0x3b)
  return Uint8Array.from(bytes)
}
