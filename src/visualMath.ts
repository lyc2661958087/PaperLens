type RGB = [number, number, number]
export type Vision = 'original' | 'protan' | 'deutan' | 'tritan' | 'gray'

// Machado et al. (2009) severity 1.0 transforms, applied in linear sRGB.
const matrices: Record<Exclude<Vision, 'original'>, number[]> = {
  protan: [.152286, 1.052583, -.204868, .114503, .786281, .099216, -.003882, -.048116, 1.051998],
  deutan: [.367322, .860646, -.227968, .280085, .672501, .047413, -.01182, .04294, .968881],
  tritan: [1.255528, -.076749, -.178779, -.078411, .930809, .147602, .004733, .691367, .3039],
  gray: [.2126, .7152, .0722, .2126, .7152, .0722, .2126, .7152, .0722],
}
const linear = (n: number) => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4
const encode = (n: number) => n <= .0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - .055
const linearBytes = Array.from({ length: 256 }, (_, n) => linear(n / 255))
export const toRgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB
export const toHex = (rgb: ArrayLike<number>) => '#' + Array.from(rgb).slice(0, 3).map(n => n.toString(16).padStart(2, '0')).join('')

export function contrastRatio(first: string, second: string) {
  const luminance = (hex: string) => {
    const [r, g, b] = toRgb(hex).map(n => linearBytes[n])
    return .2126 * r + .7152 * g + .0722 * b
  }
  const [a, b] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (a + .05) / (b + .05)
}

export function transformPixel(rgb: RGB, mode: Vision): RGB {
  if (mode === 'original') return rgb
  const matrix = matrices[mode]
  const [r, g, b] = rgb.map(n => linearBytes[Math.max(0, Math.min(255, Math.round(n)))])
  const channel = (i: number) => 255 * encode(Math.max(0, Math.min(1, r * matrix[i] + g * matrix[i + 1] + b * matrix[i + 2])))
  return [channel(0), channel(3), channel(6)]
}
