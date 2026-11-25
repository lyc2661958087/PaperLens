import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import type { TextContent, TextItem } from 'pdfjs-dist/types/src/display/api'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { asset } from './demo'
import { figureMatches } from './coordinates'
import type { Anchor, Figure, Rect } from './types'

GlobalWorkerOptions.workerSrc = workerUrl

export async function openPdf(file?: Blob) {
  const resources = import.meta.env.DEV ? asset('node_modules/pdfjs-dist/') : asset('pdfjs/')
  const source = file ? { data: await file.arrayBuffer() } : { url: asset('demo-paper.pdf') }
  const task = getDocument({
    ...source, cMapUrl: resources + 'cmaps/', cMapPacked: true,
    standardFontDataUrl: resources + 'standard_fonts/', wasmUrl: resources + 'wasm/',
    iccUrl: resources + 'iccs/',
  })
  return task.promise
}

type Run = { item: TextItem; start: number; end: number; rect: Rect }
export type PageData = { page: number; ratio: number; content: TextContent; text: string; runs: Run[] }
export type TextLink = { key: string; text: string; anchor: Anchor & { rect: Rect }; kind: 'figure' | 'formula' | 'search'; displayNumber?: boolean; manual?: boolean }
export type PdfIndex = { pages: PageData[]; figures: Record<string, Figure>; references: TextLink[]; equations: TextLink[] }

export async function readPage(page: PDFPageProxy): Promise<PageData> {
  const viewport = page.getViewport({ scale: 1 })
  const content = await page.getTextContent()
  let text = ''
  const runs = []
  for (const item of content.items) {
    if (!('str' in item)) continue
    const [a, b, , , x, y] = item.transform
    const angle = Math.atan2(b, a)
    const [x0, y0] = viewport.convertToViewportPoint(x, y)
    const [x1, y1] = viewport.convertToViewportPoint(
      x + item.width * Math.cos(angle) - item.height * Math.sin(angle),
      y + item.width * Math.sin(angle) + item.height * Math.cos(angle),
    )
    const rect = {
      x: Math.min(x0, x1) / viewport.width, y: Math.min(y0, y1) / viewport.height,
      w: Math.abs(x1 - x0) / viewport.width, h: Math.abs(y1 - y0) / viewport.height,
    }
    const start = text.length
    text += item.str
    runs.push({ item, start, end: text.length, rect })
    if (item.hasEOL && !text.endsWith(' ')) text += ' '
  }
  return { page: page.pageNumber, ratio: viewport.height / viewport.width, content, text, runs }
}

function makeLinks(data: PageData, key: string, kind: TextLink['kind'], text: string, start: number) {
  const links: TextLink[] = []
  for (const run of data.runs) {
    if (run.end <= start) continue
    if (run.start >= start + text.length) break
    const offset = Math.max(0, start - run.start) / run.item.str.length
    const end = Math.min(run.item.str.length, start + text.length - run.start) / run.item.str.length
    if (offset === end || !run.rect.w || !run.rect.h) continue
    const rect = { ...run.rect, x: run.rect.x + offset * run.rect.w, w: run.rect.w * (end - offset) }
    const previous = links.at(-1)?.anchor.rect
    if (previous && Math.abs(previous.y - rect.y) < .006 && Math.abs(previous.x + previous.w - rect.x) < .025) {
      previous.w = rect.x + rect.w - previous.x
      previous.h = Math.max(previous.h, rect.h)
    } else {
      links.push({ key, kind, text, anchor: { page: data.page, rect } })
    }
  }
  return links
}

function captionCandidates(data: PageData, figures: Record<string, Figure>) {
  const lines = data.runs.filter(run => run.item.str.trim() && run.rect.h)
  for (const match of figureMatches(data.text)) {
    const run = lines.find(run => run.start <= match.index && run.end > match.index)
    if (!run || run.start + run.item.str.search(/\S/) !== match.index) continue
    const { x, y } = run.rect
    const rest = data.text.slice(match.index + match.text.length)
    const table = match.key.startsWith('table:')
    if (!table && !/^[.:]\s/.test(rest)) continue
    if (table && !/^TABLE\s/.test(match.text) && !/^[.:]\s/.test(rest)) continue
    const line = lines.filter(other => Math.abs(other.rect.y - y) < .003 && other.rect.x >= x - .006)
    const edge = Math.max(...line.map(other => other.rect.x + other.rect.w))
    const wide = edge > .58 && x < .35 || (table && x > .37 && x < .58)
    const right = !wide && x > .47
    const x0 = wide || !right ? .065 : .50
    const x1 = wide || right ? .935 : .498
    const above = lines.filter(other => other.rect.y < y - .023 && other.rect.x >= x0 - .015 && other.rect.x < x1)
    const preceding = Math.max(.055, ...above.map(other => other.rect.y + other.rect.h))
    const top = table ? y + .022 : y - preceding > .075 ? preceding + .006 : Math.max(.053, y - .27)
    const bottom = table ? Math.min(.94, top + .28) : y - .006
    if (bottom - top < .035 || figures[match.key]) continue
    figures[match.key] = {
      key: match.key, page: data.page, candidate: true,
      rect: { x: x0, w: x1 - x0, y: top, h: bottom - top },
      caption: line.map(other => other.item.str).join(' ').replace(/\s+/g, ' ').trim(),
    }
  }
}

export async function indexPdf(doc: PDFDocumentProxy): Promise<PdfIndex> {
  const pages: PageData[] = []
  const figures: Record<string, Figure> = {}
  const references: TextLink[] = []
  const equations: TextLink[] = []
  for (let start = 1; start <= doc.numPages; start += 6) {
    const group = await Promise.all(Array.from({ length: Math.min(6, doc.numPages - start + 1) },
      (_, offset) => doc.getPage(start + offset).then(readPage)))
    for (const page of group) {
      pages.push(page)
      captionCandidates(page, figures)
      for (const match of figureMatches(page.text)) {
        references.push(...makeLinks(page, match.key, 'figure', match.text.trimEnd(), match.index))
      }
      for (const match of page.text.matchAll(/(?:(?:\bEq(?:uation)?s?\.?|式)\s*)?\((\d+(?:\.\d+)*[a-z]?)\)/gi)) {
        const links = makeLinks(page, match[1], 'formula', match[0], match.index)
        const bare = match[0].startsWith('(')
        const isolated = page.runs.some(run => run.start === match.index && run.item.str.trim() === match[0])
        const displayNumber = bare && links.some(({ anchor: { rect } }) => rect.x > .86 || (rect.x > .445 && rect.x < .489))
        if (!bare || displayNumber || isolated) equations.push(...links.map(link => ({ ...link, displayNumber })))
      }
    }
  }
  return { pages, figures, references, equations }
}

export function searchPdf(pages: PageData[], query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  return pages.flatMap(page => {
    const matches: TextLink[] = []
    const text = page.text.toLowerCase()
    for (let index = text.indexOf(needle); index !== -1; index = text.indexOf(needle, index + needle.length)) {
      const parts = makeLinks(page, page.page + ':' + index, 'search', page.text.slice(index, index + needle.length), index)
      const link = parts[0]
      if (link) matches.push(link)
    }
    return matches
  })
}

const cropCache = new WeakMap<PDFDocumentProxy, Map<string, Promise<string>>>()

export function cropFigure(doc: PDFDocumentProxy, figure: Figure) {
  const cache = cropCache.get(doc) ?? new Map<string, Promise<string>>()
  cropCache.set(doc, cache)
  const key = JSON.stringify([figure.page, figure.rect])
  let image = cache.get(key)
  if (!image) {
    image = renderCrop(doc, figure).catch(error => {
      cache.delete(key)
      throw error
    })
    cache.set(key, image)
  }
  return image
}

async function renderCrop(doc: PDFDocumentProxy, figure: Figure) {
  const page = await doc.getPage(figure.page)
  const { x, y, w, h } = figure.rect
  const original = page.getViewport({ scale: 1 })
  const scale = Math.min(4, 1400 / Math.max(w * original.width, h * original.height))
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * viewport.width))
  canvas.height = Math.max(1, Math.round(h * viewport.height))
  await page.render({ canvas, viewport, transform: [1, 0, 0, 1, -x * viewport.width, -y * viewport.height] }).promise
  return canvas.toDataURL('image/png')
}
