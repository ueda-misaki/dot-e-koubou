function hslHex(hue: number, saturation: number, lightness: number) {
  const amplitude = saturation * Math.min(lightness, 1 - lightness)
  return '#' + [0, 8, 4].map(offset => {
    const k = (offset + hue / 30) % 12
    const channel = lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * channel).toString(16).padStart(2, '0')
  }).join('')
}

export function randomPalette() {
  const hue = Math.random() * 360
  const direction = Math.random() < 0.5 ? -1 : 1
  const saturation = 0.55 + Math.random() * 0.18
  return [
    [-24, 0.58, 0.18], [-16, 0.72, 0.30], [-8, 0.9, 0.44], [0, 1, 0.58],
    [20, 0.98, 0.70], [36, 0.85, 0.83], [50, 0.6, 0.92], [150, 0.85, 0.62],
  ].map(([shift, intensity, lightness]) =>
    hslHex((hue + shift * direction + 360) % 360, saturation * intensity, lightness))
}
