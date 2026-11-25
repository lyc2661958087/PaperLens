import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { TextLayer } from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { normalizedRect } from './coordinates'
import type { PageData, TextLink } from './pdf'
import type { Anchor, Rect } from './types'

export const rectStyle = ({ x, y, w, h }: Rect): CSSProperties => ({
  left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%',
})

type Props = {
  doc: PDFDocumentProxy
  page: number
  data?: PageData
  ratio: number
  width: number
  root: HTMLElement | null
  links: TextLink[]
  selected: string
  activeFigure: string
  highlight?: Rect
  drawing: boolean
  onLink: (link: TextLink) => void
  onArea: (anchor: Anchor & { rect: Rect }) => void
  onQuote: (text: string, anchor: Anchor) => void
}

export default function PdfPage({ doc, page, data, ratio, width, root, links, selected, activeFigure, highlight, drawing, onLink, onArea, onQuote }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const textHost = useRef<HTMLDivElement>(null)
  const bitmap = useRef<HTMLDivElement>(null)
  const start = useRef<number[] | null>(null)
  const [visible, setVisible] = useState(false)
  const [ready, setReady] = useState(false)
  const [problem, setProblem] = useState('')
  const [selection, setSelection] = useState<Rect>()

  useEffect(() => {
    if (!host.current || !root) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { root, rootMargin: '700px 0px' })
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [root])

  useEffect(() => {
    const target = bitmap.current!
    const textTarget = textHost.current!
    if (!visible) {
      target.replaceChildren()
      textTarget.replaceChildren()
      setReady(false)
      return
    }
    let active = true
    let cancel: (() => void) | undefined
    let layer: TextLayer | undefined
    void doc.getPage(page).then(async pdfPage => {
      if (!active) return
      const scale = width / pdfPage.getViewport({ scale: 1 }).width
      const viewport = pdfPage.getViewport({ scale })
      const dpr = Math.min(2, devicePixelRatio || 1)
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width * dpr)
      canvas.height = Math.ceil(viewport.height * dpr)
      const task = pdfPage.render({ canvas, viewport, transform: [dpr, 0, 0, dpr, 0, 0] })
      cancel = () => task.cancel()
      await task.promise
      if (!active) return
      target.replaceChildren(canvas)
      setReady(true)
      const textContentSource = data?.content ?? pdfPage.streamTextContent()
      textTarget.style.setProperty('--total-scale-factor', String(scale * pdfPage.userUnit))
      textTarget.replaceChildren()
      layer = new TextLayer({ textContentSource, viewport, container: textTarget })
      await layer.render()
    }).catch(() => { if (active) setProblem('页面渲染失败') })
    return () => {
      active = false
      cancel?.()
      layer?.cancel()
    }
  }, [doc, page, visible, width])

  function box(e: PointerEvent<HTMLDivElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    return { bounds, point: [e.clientX - bounds.left, e.clientY - bounds.top] }
  }

  return <div ref={host} className="pdf-page" data-pdf-page={page}
    style={{ width, height: width * (data?.ratio ?? ratio) }}
    onPointerUp={() => {
      const selectedText = window.getSelection()
      if (!selectedText?.rangeCount || selectedText.isCollapsed || !host.current?.contains(selectedText.anchorNode)) return
      const bounds = host.current.getBoundingClientRect()
      const first = selectedText.getRangeAt(0).getClientRects()[0]
      if (first) onQuote(selectedText.toString().trim(), {
        page, rect: normalizedRect([first.left - bounds.left, first.top - bounds.top], [first.right - bounds.left, first.bottom - bounds.top], bounds.width, bounds.height),
      })
    }}>
    <span className="page-watermark">{problem || (ready ? '' : '第 ' + page + ' 页')}</span>
    <div ref={bitmap} className="pdf-bitmap" />
    <div ref={textHost} className="textLayer" />
    {ready && !drawing && links.map((link, i) => link.kind === 'search'
      ? <div key={i} className={'pdf-overlay search-hit ' + (selected === link.key ? 'selected' : '')} style={rectStyle(link.anchor.rect)} />
      : <button type="button" key={i} title={link.kind === 'formula' ? '查看公式 ' + link.text : '查看 ' + link.text}
        className={'pdf-overlay pdf-link ' + link.kind + (link.manual ? ' linked-area' : '') +
          ((link.kind === 'figure' ? activeFigure : selected) === link.key ? ' selected' : '')}
        aria-label={(link.kind === 'formula' ? '公式 ' : '图表引用 ') + link.text}
        style={rectStyle(link.anchor.rect)} onClick={() => onLink(link)} />)}
    {highlight && <div className="pdf-overlay anchor-hit" style={rectStyle(highlight)} />}
    {drawing && <div className="draw-surface" data-testid={'pdf-draw-' + page}
      onPointerDown={e => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = box(e).point
      }}
      onPointerMove={e => {
        if (!start.current) return
        const { bounds, point } = box(e)
        setSelection(normalizedRect(start.current, point, bounds.width, bounds.height))
      }}
      onPointerUp={e => {
        if (!start.current) return
        const { bounds, point } = box(e)
        const rect = normalizedRect(start.current, point, bounds.width, bounds.height)
        start.current = null
        setSelection(undefined)
        if (rect.w > .008 && rect.h > .008) onArea({ page, rect })
      }}
      onPointerCancel={() => { start.current = null; setSelection(undefined) }}>
      {selection && <div className="pdf-overlay draw-outline" style={rectStyle(selection)} />}
    </div>}
  </div>
}
