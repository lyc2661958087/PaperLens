export function normalizedRect(first: number[], second: number[], width: number, height: number) {
  const clamp = (value: number) => Math.max(0, Math.min(1, value))
  const [a, b] = [clamp(first[0] / width), clamp(second[0] / width)].sort((a, b) => a - b)
  const [c, d] = [clamp(first[1] / height), clamp(second[1] / height)].sort((a, b) => a - b)
  return { x: a, y: c, w: b - a, h: d - c }
}

const reference = /(?:\b(fig(?:ure)?s?\.?|tables?)\s*|([图表])\s*)(\d+(?:\.\d+)*|[IVXLCDM]+\b)(\s*\([a-z]\))?/gi

export function* figureMatches(text: string) {
  for (const match of text.matchAll(reference)) {
    const kind = match[1]?.toLowerCase().startsWith('tab') || match[2] === '表' ? 'table' : 'figure'
    yield { key: kind + ':' + match[3].toUpperCase(), index: match.index, text: match[0] }
  }
}

export function figureName(key: string) {
  const [kind, number] = key.split(':')
  return (kind === 'table' ? 'Table ' : 'Figure ') + number
}
