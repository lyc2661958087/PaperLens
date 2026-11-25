import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BookmarkPlus, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, FileText, Focus, Maximize, Minus, PanelRightOpen, Plus, ScanLine, Search, X } from 'lucide-react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { figureMatches, figureName } from './coordinates'
import FigurePanel, { CropImage } from './FigurePanel'
import PdfPage from './PdfPage'
import { searchPdf } from './pdf'
import type { PdfIndex, TextLink } from './pdf'
import type { Anchor, Formula, ImageSource, Paper, Rect } from './types'
import { IconButton, Modal } from './ui'

export type Jump = { anchor: Anchor; sequence: number }
type Props = {
  paper: Paper
  doc?: PDFDocumentProxy
  index?: PdfIndex
  active: boolean
  request?: Jump
  jump: (anchor: Anchor) => void
  update: (changes: Partial<Paper> | ((paper: Paper) => Partial<Paper>)) => void
  figureKey: string
  figureRevision: number
  selectFigure: (key: string) => void
  toFormula: (formula: Formula) => void
  toVisual: (source: ImageSource) => void
  binding?: Formula
  bind: (anchor?: Anchor) => void
  showSearch: number
  panelOpen: boolean
  setPanelOpen: (open: boolean) => void
}
const noLinks: TextLink[] = []

export default function Reader({ paper, doc, index, active, request, jump, update, figureKey, figureRevision, selectFigure, toFormula, toVisual, binding, bind, showSearch, panelOpen, setPanelOpen }: Props) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(640)
  const [panelWidth, setPanelWidth] = useState(334)
  const [page, setPage] = useState(paper.progress.page)
  const [pageInput, setPageInput] = useState(String(page))
  const [find, setFind] = useState(false)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(0)
  const [selected, setSelected] = useState('')
  const [drawing, setDrawing] = useState(false)
  const [area, setArea] = useState<(Anchor & { rect: Rect })>()
  const [areaKey, setAreaKey] = useState('')
  const [caption, setCaption] = useState('')
  const [quote, setQuote] = useState<{ text: string; anchor: Anchor }>()
  const [note, setNote] = useState<Anchor>()
  const [noteText, setNoteText] = useState('')
  const [locate, setLocate] = useState<Anchor>()
  const initialized = useRef(false)
  const appliedJump = useRef(0)
  const landing = useRef<{ page: number; offset: number; top: number } | undefined>(undefined)
  const findInput = useRef<HTMLInputElement>(null)
  const currentProgress = useRef(paper.progress)
  const currentActive = useRef(active)
  currentActive.current = active
  const zoom = paper.progress.zoom
  const pageWidth = Math.round(Math.min(800, Math.max(250, width - (width < 560 ? 24 : 72))) * zoom)
  const pageCount = doc?.numPages ?? 0
  const figures = useMemo(() => ({ ...index?.figures, ...paper.figures }), [index, paper.figures])
  const matches = useMemo(() => searchPdf(index?.pages ?? [], query), [index, query])
  const references = index?.references ?? noLinks
  const linksByPage = useMemo(() => {
    const byPage: Record<number, TextLink[]> = {}
    const add = (link: TextLink) => (byPage[link.anchor.page] ??= []).push(link)
    references.forEach(add)
    for (const link of index?.equations ?? []) {
      const formula = paper.formulas.find(item => item.number === link.key)
      if (!formula) continue
      const anchor = formula.anchor
      const explicitlyCalled = !link.text.startsWith('(')
      const inferred = !anchor?.rect || (anchor.page === link.anchor.page && Math.abs(anchor.rect.y - link.anchor.rect.y) < .11)
      if (explicitlyCalled || inferred) add({ ...link, key: formula.id })
    }
    for (const formula of paper.formulas) {
      const anchor = formula.anchor
      if (!anchor?.rect) continue
      const { x, y, w, h } = anchor.rect
      const existing = byPage[anchor.page]?.some(link => link.kind === 'formula' && link.key === formula.id &&
        link.anchor.rect.x < x + w && link.anchor.rect.x + link.anchor.rect.w > x &&
        link.anchor.rect.y < y + h && link.anchor.rect.y + link.anchor.rect.h > y)
      if (!existing) add({ key: formula.id, text: '(' + formula.number + ')', kind: 'formula', anchor: { page: anchor.page, rect: anchor.rect }, manual: true })
    }
    if (find) matches.forEach(add)
    return byPage
  }, [references, index, paper.formulas, matches, find])

  useEffect(() => {
    if (!root) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setWidth(entry.contentRect.width)
    })
    observer.observe(root)
    return () => observer.disconnect()
  }, [root])

  function pageElement(number: number) {
    return root?.querySelector<HTMLElement>('[data-pdf-page="' + number + '"]')
  }

  function scrollPosition(number: number, y: number) {
    const element = pageElement(number)
    if (!root || !element) return
    const requestedTop = root.scrollTop + element.getBoundingClientRect().top - root.getBoundingClientRect().top + element.offsetHeight * y
    const top = Math.max(0, Math.min(root.scrollHeight - root.clientHeight, requestedTop))
    landing.current = { page: number, offset: y, top }
    root.scrollTop = top
  }

  useLayoutEffect(() => {
    if (!root || !pageCount || !active) return
    if (request && request.sequence !== appliedJump.current) {
      appliedJump.current = request.sequence
      const target = request.anchor
      const offset = target.rect ? Math.max(0, target.rect.y - .15) : -.015
      scrollPosition(target.page, offset)
      currentProgress.current = { zoom, page: target.page, offset }
      update({ progress: currentProgress.current })
      setPage(target.page)
      setLocate(target)
      initialized.current = true
    } else {
      scrollPosition(currentProgress.current.page, currentProgress.current.offset ?? -.015)
      initialized.current = true
    }
  }, [root, pageCount, request, active, pageWidth, index?.pages, zoom, update])

  useEffect(() => { setPageInput(String(page)) }, [page])

  useEffect(() => {
    if (!root || !pageCount || !active) return
    let lastWrite = 0
    let settle = 0
    const read = () => {
      if (!currentActive.current || !initialized.current) return
      const bounds = root.getBoundingClientRect()
      const pages = Array.from(root.querySelectorAll<HTMLElement>('[data-pdf-page]'))
      if (landing.current && Math.abs(root.scrollTop - landing.current.top) > 1) landing.current = undefined
      const atEnd = root.scrollHeight - root.clientHeight - root.scrollTop < 2
      const first = landing.current ? pages[landing.current.page - 1] : atEnd ? pages.at(-1) :
        pages.find(element => element.getBoundingClientRect().bottom > bounds.top + 65)
      if (!first) return
      const rect = first.getBoundingClientRect()
      const next = Number(first.dataset.pdfPage)
      const offset = landing.current?.offset ?? Math.max(-.05, Math.min(.98, (bounds.top - rect.top) / rect.height))
      setPage(next)
      currentProgress.current = { page: next, offset, zoom }
      window.clearTimeout(settle)
      const persist = () => {
        lastWrite = Date.now()
        update({ progress: currentProgress.current })
      }
      if (Date.now() - lastWrite > 500) persist()
      else settle = window.setTimeout(persist, 180)
    }
    root.addEventListener('scroll', read, { passive: true })
    return () => {
      root.removeEventListener('scroll', read)
      if (settle) {
        window.clearTimeout(settle)
        update({ progress: currentProgress.current })
      }
    }
  }, [root, active, pageCount, zoom, update])

  useEffect(() => {
    if (showSearch) { setFind(true); requestAnimationFrame(() => findInput.current?.focus()) }
  }, [showSearch])
  useEffect(() => {
    if (!active) return
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        setFind(true)
        requestAnimationFrame(() => findInput.current?.focus())
      }
      if (event.key === 'Escape') { setFind(false); setDrawing(false); if (binding) bind() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [active, binding, bind])

  function stepSearch(next: number) {
    if (!matches.length) return
    const i = (next + matches.length) % matches.length
    setResult(i)
    setSelected(matches[i].key)
    jump(matches[i].anchor)
  }
  function zoomTo(next: number) {
    const progress = { ...currentProgress.current, zoom: Math.min(2.6, Math.max(.55, next)) }
    currentProgress.current = progress
    update({ progress })
  }
  function togglePin(key: string) {
    update(current => ({ pins: current.pins.includes(key) ? current.pins.filter(id => id !== key) : [...current.pins, key] }))
  }
  function jumpPage(number: number) {
    if (!pageCount) return
    jump({ page: Math.max(1, Math.min(pageCount, number)) })
  }
  function openNote() {
    setNoteText('')
    setNote(quote?.anchor ?? { page })
  }
  const normalizedKey = [...figureMatches(areaKey.trim())][0]?.key

  return <section className="module-grid reader-module" style={{ gridTemplateColumns: 'minmax(0, 1fr) ' + (panelOpen ? 'var(--inspector-width)' : '0px'), '--inspector-width': panelWidth + 'px' } as React.CSSProperties}>
    <div className="reader-main">
      <div className="reader-toolbar">
        <div className="cluster toolbar-group">
          <IconButton label="上一页" disabled={page <= 1} onClick={() => jumpPage(page - 1)}><ChevronLeft /></IconButton>
          <form className="page-form" onSubmit={e => { e.preventDefault(); jumpPage(Number(pageInput) || page) }}>
            <input aria-label="跳转页码" value={pageInput} inputMode="numeric" onChange={e => setPageInput(e.target.value.replace(/\D/g, ''))}
              onFocus={e => e.currentTarget.select()} onBlur={() => setPageInput(String(page))} />
            <span>/ {pageCount || '…'}</span>
          </form>
          <IconButton label="下一页" disabled={page >= pageCount} onClick={() => jumpPage(page + 1)}><ChevronRight /></IconButton>
        </div>
        <div className="cluster toolbar-group">
          <IconButton label="缩小 PDF" onClick={() => zoomTo(zoom - .15)}><Minus /></IconButton>
          <button className="zoom-value mono" title="重置为适应宽度" onClick={() => zoomTo(1)}>{Math.round(zoom * 100)}%</button>
          <IconButton label="放大 PDF" onClick={() => zoomTo(zoom + .15)}><Plus /></IconButton>
          <IconButton className="optional-tool" label="适应宽度" onClick={() => zoomTo(1)}><Maximize /></IconButton>
        </div>
        <div className="spacer" />
        <div className="cluster reader-tools">
          <IconButton className={find ? 'is-on' : ''} label="搜索原文" onClick={() => { setFind(!find); requestAnimationFrame(() => findInput.current?.focus()) }}><Search /></IconButton>
          <IconButton className={drawing || binding ? 'is-on' : ''} label="框选图表" onClick={() => { if (binding) bind(); else setDrawing(!drawing) }}><ScanLine /></IconButton>
          <IconButton className={quote ? 'is-on' : ''} label="添加笔记" onClick={openNote}><BookmarkPlus /></IconButton>
          {!panelOpen && <IconButton label="展开阅读助手" onClick={() => setPanelOpen(true)}><PanelRightOpen /></IconButton>}
        </div>
      </div>
      {find && <form className="reader-search" onSubmit={e => { e.preventDefault(); stepSearch(selected === matches[result]?.key ? result + 1 : result) }}>
        <Search size={16} /><input ref={findInput} placeholder="在论文中搜索…" aria-label="全文搜索" value={query}
          onChange={e => { setResult(0); setSelected(''); setQuery(e.target.value) }} />
        <span className="mono tiny">{matches.length ? (result + 1) + ' / ' + matches.length : query ? '无结果' : ''}</span>
        <IconButton label="上一个搜索结果" onClick={() => stepSearch(result - 1)}><ChevronUp /></IconButton>
        <IconButton label="下一个搜索结果" onClick={() => stepSearch(selected === matches[result]?.key ? result + 1 : result)}><ChevronDown /></IconButton>
        <IconButton label="关闭全文搜索" onClick={() => setFind(false)}><X /></IconButton>
      </form>}
      {(drawing || binding) && <div className="draw-banner"><Focus size={15} />
        <span>{binding ? '在原文上拖动，绑定公式 (' + binding.number + ') 的位置' : '在 PDF 页面上拖动，框选图表区域'}</span>
        <button className="link-btn" onClick={() => { setDrawing(false); if (binding) bind() }}>取消</button>
      </div>}
      {quote && <div className="quote-banner"><span>已选择原文</span><button className="link-btn" onClick={openNote}>添加标注</button>
        <IconButton label="清除文字选区" onClick={() => { setQuote(undefined); window.getSelection()?.removeAllRanges() }}><X /></IconButton></div>}
      <div className="pdf-scroll" ref={setRoot} aria-label="PDF 原文">
        {doc ? <div className="page-stack" style={{ minWidth: pageWidth + 24 }}>
          {Array.from({ length: doc.numPages }, (_, i) => {
            const number = i + 1
            return <PdfPage key={number} doc={doc} page={number} data={index?.pages[i]} ratio={index?.pages[0]?.ratio ?? 792 / 612}
              width={pageWidth} root={root} links={linksByPage[number] ?? noLinks} selected={selected} activeFigure={figureKey}
              highlight={locate?.page === number ? locate.rect : undefined} drawing={drawing || !!binding}
              onQuote={(text, anchor) => { if (text) setQuote({ text, anchor }) }}
              onLink={link => {
                setSelected(link.key)
                if (link.kind === 'figure') { selectFigure(link.key); setPanelOpen(true) }
                else {
                  const formula = paper.formulas.find(item => item.id === link.key)
                  if (formula) toFormula(formula)
                }
              }}
              onArea={next => {
                if (binding) { bind(next); return }
                setArea(next); setDrawing(false)
                setAreaKey(figureKey ? figureName(figureKey) : '')
                setCaption(figures[figureKey]?.caption ?? '')
              }} />
          })}
        </div> : <div className="reader-loading"><FileText size={28} /><span>正在加载 PDF…</span></div>}
      </div>
      <div className="reader-status"><span className="status-dot" /><span>{index ? (index.pages.some(item => item.text.trim()) ? '文本层就绪' : '图像 PDF') : '正在索引原文'}</span>
        <span className="spacer" /><span>第 {page} 页{pageCount ? ' / ' + pageCount : ''}</span></div>
    </div>
    {panelOpen && <FigurePanel paper={paper} doc={doc} figures={figures} references={references} current={figureKey} revision={figureRevision}
      select={key => { selectFigure(key); setSelected(key) }} jump={jump} onVisual={toVisual} onPin={togglePin}
      onClose={() => setPanelOpen(false)} onDraw={() => setDrawing(true)} onNewNote={openNote}
      onRemoveNote={id => update(p => ({ notes: p.notes.filter(item => item.id !== id) }))}
      onResize={offset => setPanelWidth(value => Math.max(280, Math.min(490, value + offset)))} />}
    {area && <Modal title="绑定图表区域" onClose={() => setArea(undefined)}>
      <form onSubmit={e => {
        e.preventDefault()
        if (!normalizedKey) return
        const figure = { ...area, key: normalizedKey, caption: caption.trim() }
        update(current => ({ figures: { ...current.figures, [normalizedKey]: figure } }))
        selectFigure(normalizedKey); setSelected(normalizedKey); setPanelOpen(true); setArea(undefined)
      }}>
        <div className="large-preview"><CropImage doc={doc} figure={{ ...area, key: normalizedKey ?? 'figure:', caption }} /></div>
        <label>图表编号<input required autoFocus value={areaKey} placeholder="Figure 2 / Table I" onChange={e => setAreaKey(e.target.value)} /></label>
        <label>图表说明<textarea value={caption} rows={2} onChange={e => setCaption(e.target.value)} /></label>
        <div className="modal-actions"><button type="button" className="btn" onClick={() => { setArea(undefined); setDrawing(true) }}>重新框选</button>
          <button type="submit" className="btn primary" disabled={!normalizedKey}>保存绑定</button></div>
      </form>
    </Modal>}
    {note && <Modal title="添加阅读标注" onClose={() => setNote(undefined)}>
      <form onSubmit={e => {
        e.preventDefault()
        const record = { id: crypto.randomUUID(), anchor: note, text: noteText.trim(), quote: quote?.text ?? '' }
        update(current => ({ notes: [...current.notes, record] }))
        setNote(undefined); setQuote(undefined); setPanelOpen(true)
        window.getSelection()?.removeAllRanges()
      }}>
        {quote && <blockquote>{quote.text}</blockquote>}
        <label>笔记 · 第 {note.page} 页<textarea autoFocus rows={4} value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="写下想法，或直接收藏所选文字" /></label>
        <div className="modal-actions"><button className="btn primary">保存标注</button></div>
      </form>
    </Modal>}
  </section>
}
