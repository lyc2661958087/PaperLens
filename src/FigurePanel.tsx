import { useEffect, useState } from 'react'
import { ArrowDownUp, ArrowRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Columns2, Crosshair, Expand, Image, ImageOff, List, Minus, PanelRightClose, Pin, Plus, ScanLine, X } from 'lucide-react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { figureName } from './coordinates'
import { demoId, demoOutline } from './demo'
import { cropFigure } from './pdf'
import type { TextLink } from './pdf'
import type { Anchor, Figure, ImageSource, Paper } from './types'
import { Empty, IconButton, Modal } from './ui'

export function useCrop(doc: PDFDocumentProxy | undefined, figure?: Figure) {
  const [state, setState] = useState<{ figure: Figure; url?: string; error?: string }>()
  useEffect(() => {
    if (!doc || !figure) return
    let active = true
    void cropFigure(doc, figure).then(url => { if (active) setState({ figure, url }) },
      () => { if (active) setState({ figure, error: '无法生成裁剪预览' }) })
    return () => { active = false }
  }, [doc, figure])
  return state?.figure === figure ? state : undefined
}

export function CropImage({ doc, figure, zoom = 1 }: { doc?: PDFDocumentProxy; figure: Figure; zoom?: number }) {
  const crop = useCrop(doc, figure)
  return crop?.url ? <img className="crop-image" src={crop.url} style={{ width: zoom * 100 + '%' }}
    alt={figureName(figure.key)} draggable={false} /> : <span className="image-placeholder">{crop?.error ?? '正在提取图表…'}</span>
}

type Props = {
  paper: Paper
  doc?: PDFDocumentProxy
  figures: Record<string, Figure>
  references: TextLink[]
  current: string
  revision: number
  select: (key: string) => void
  jump: (anchor: Anchor) => void
  onVisual: (source: ImageSource) => void
  onPin: (key: string) => void
  onDraw: () => void
  onClose: () => void
  onRemoveNote: (id: string) => void
  onResize: (offset: number) => void
  onNewNote: () => void
}

export default function FigurePanel({ paper, doc, figures, references, current, revision, select, jump, onVisual, onPin, onDraw, onClose, onRemoveNote, onResize, onNewNote }: Props) {
  const [tab, setTab] = useState<'figure' | 'outline' | 'notes'>('figure')
  const [zoom, setZoom] = useState<Record<string, number>>({})
  const [layout, setLayout] = useState<'tabs' | 'row' | 'column'>('tabs')
  const [comparison, setComparison] = useState<string[]>([])
  const [expanded, setExpanded] = useState(false)
  const [showReferences, setShowReferences] = useState(false)
  const keys = Object.keys(figures).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const key = current || keys[0]
  const figure = figures[key]
  const crop = useCrop(doc, figure)
  const index = keys.indexOf(key)
  const locations = references.filter(link => link.key === key && (!figure || link.anchor.page !== figure.page ||
    Math.abs(link.anchor.rect.y - (figure.rect.y + figure.rect.h)) > .038))
    .filter((link, i, all) => !all.slice(0, i).some(previous =>
      previous.anchor.page === link.anchor.page && Math.abs(previous.anchor.rect.y - link.anchor.rect.y) < .006))
  const pinned = paper.pins.includes(key)
  const pins = paper.pins.filter(id => figures[id])
  const first = pins.includes(comparison[0]) ? comparison[0] : pins[0]
  const remaining = pins.filter(id => id !== first)
  const second = remaining.includes(comparison[1]) ? comparison[1] : remaining[0]
  useEffect(() => {
    if (current) { setTab('figure'); setLayout('tabs'); setShowReferences(false) }
  }, [current, revision])

  const adjust = (id: string, step: number) => setZoom(values => ({ ...values, [id]: Math.min(3, Math.max(.75, (values[id] ?? 1) + step)) }))

  return <aside className="inspector figure-panel">
    <div className="inspector-resize" onPointerDown={e => {
      e.currentTarget.setPointerCapture(e.pointerId)
    }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onResize(-e.movementX) }} />
    <div className="inspector-heading">
      <span className="section-icon"><Image size={17} /></span><h2>阅读助手</h2>
      <IconButton label="收起阅读助手" onClick={onClose}><PanelRightClose /></IconButton>
    </div>
    <div className="inspector-tabs" aria-label="阅读助手选项">
      <button className={tab === 'figure' ? 'active' : ''} onClick={() => setTab('figure')}>图表</button>
      <button className={tab === 'outline' ? 'active' : ''} onClick={() => setTab('outline')}>大纲</button>
      <button className={tab === 'notes' ? 'active' : ''} onClick={() => setTab('notes')}>标注{paper.notes.length > 0 && <sup>{paper.notes.length}</sup>}</button>
    </div>
    <div className="inspector-scroll">
      {tab === 'outline' && <div className="inspector-body">
        <h3 className="eyebrow">论文大纲</h3>
        {paper.id === demoId ? demoOutline.map(([title, page, y, x], i) =>
          <button className="index-row" key={title} onClick={() => jump({ page, rect: { x, y, w: .41, h: .018 } })}>
            <span className="index-number">{String(i + 1).padStart(2, '0')}</span><b>{title}</b><small>P. {page}</small>
          </button>) : <Empty icon={<List />} title="按页浏览"><p>使用阅读工具栏中的页码或全文搜索定位章节。</p></Empty>}
      </div>}
      {tab === 'notes' && <div className="inspector-body">
        <div className="section-row"><h3 className="eyebrow">阅读标注</h3><IconButton label="添加标注" onClick={onNewNote}><Plus /></IconButton></div>
        {paper.notes.map(note => <article key={note.id} className="note-card">
          <div className="section-row"><button className="link-btn" onClick={() => jump(note.anchor)}>第 {note.anchor.page} 页</button>
            <IconButton label="删除标注" onClick={() => onRemoveNote(note.id)}><X /></IconButton></div>
          {note.quote && <blockquote>{note.quote}</blockquote>}<p>{note.text || '已收藏摘录'}</p>
        </article>)}
        {!paper.notes.length && <Empty icon={<BookOpen />} title="还没有标注"><p>选择原文后添加笔记或收藏摘录。</p></Empty>}
      </div>}
      {tab === 'figure' && <div className="inspector-body">
        <div className="section-row"><h3 className="eyebrow">{layout === 'tabs' ? '当前预览' : '图表比较'}</h3>
          <div className="cluster">
            <IconButton label="上一张图表" disabled={index < 1} onClick={() => select(keys[index - 1])}><ChevronLeft /></IconButton>
            <IconButton label="下一张图表" disabled={index < 0 || index >= keys.length - 1} onClick={() => select(keys[index + 1])}><ChevronRight /></IconButton>
          </div>
        </div>
        {layout === 'tabs' && figure && <article className="figure-card" key={figure.key + figure.page}>
          <div className="figure-card-head">
            <span className="figure-name">{figureName(key)}</span>
            <button className="page-chip" title="定位图表原文" onClick={() => jump(figure)}>P. {String(figure.page).padStart(2, '0')}</button>
            <div className="spacer" />
            <IconButton className={pinned ? 'is-on' : ''} label={pinned ? '取消固定图表' : '固定图表'} onClick={() => onPin(key)}><Pin /></IconButton>
            <IconButton label="全屏查看图表" onClick={() => setExpanded(true)}><Expand /></IconButton>
          </div>
          <div className="figure-picture"><CropImage doc={doc} figure={figure} zoom={zoom[key]} /></div>
          <div className="figure-caption">
            <p>{figure.caption || '手动绑定的 PDF 图表区域'}</p>
            {figure.originalCaption && <details className="caption-original"><summary>原文图注</summary><p>{figure.originalCaption}</p></details>}
            {figure.candidate && <button className="link-btn" onClick={onDraw}>调整候选区域</button>}
          </div>
          <div className="figure-foot">
            <div className="cluster"><IconButton label="缩小图表" onClick={() => adjust(key, -.25)}><Minus /></IconButton>
              <span className="mono tiny">{Math.round((zoom[key] ?? 1) * 100)}%</span>
              <IconButton label="放大图表" onClick={() => adjust(key, .25)}><Plus /></IconButton></div>
            <button className="link-btn" onClick={() => {
              if (locations.length === 1) jump(locations[0].anchor)
              else setShowReferences(!showReferences)
            }} disabled={!locations.length}><Crosshair size={14} /> 查看引用 {locations.length > 1 && <ChevronDown size={12} />}</button>
          </div>
        </article>}
        {layout === 'tabs' && !figure && <Empty icon={<ImageOff />} title={key ? figureName(key) + ' 尚未定位' : '从正文选取图表'}>
          <p>点击正文中的图表编号，或在原文中框选区域。</p>
          <button className="btn" onClick={onDraw}><ScanLine size={15} /> 框选图表</button>
        </Empty>}
        {layout !== 'tabs' && <>
          {pins.length > 2 && <div className="cluster compare-selects">
            <select className="field-select" aria-label="比较第一张" value={first} onChange={e => setComparison([e.target.value, second])}>
              {pins.map(id => <option key={id} value={id}>{figureName(id)}</option>)}
            </select>
            <select className="field-select" aria-label="比较第二张" value={second} onChange={e => setComparison([first, e.target.value])}>
              {remaining.map(id => <option key={id} value={id}>{figureName(id)}</option>)}
            </select>
          </div>}
          <div className={'figure-comparison ' + layout}>
          {[first, second].filter(Boolean).map(id => <article className="figure-card" key={id}>
            <div className="figure-card-head"><b>{figureName(id)}</b><div className="spacer" />
              <IconButton label={'缩小 ' + figureName(id)} onClick={() => adjust(id, -.25)}><Minus /></IconButton>
              <IconButton label={'放大 ' + figureName(id)} onClick={() => adjust(id, .25)}><Plus /></IconButton></div>
            <div className="figure-picture"><CropImage doc={doc} figure={figures[id]} zoom={zoom[id]} /></div>
            <div className="figure-caption"><p>{figures[id].caption}</p></div>
          </article>)}
          {paper.pins.length < 2 && <p className="muted">固定至少两张图表即可比较。</p>}
          </div>
        </>}
        {showReferences && layout === 'tabs' && <div className="reference-list">
          {locations.map((location, i) => <button className="index-row" key={i} onClick={() => jump(location.anchor)}>
            <span>引用 {i + 1}</span><small>P. {location.anchor.page}</small><ArrowRight size={13} />
          </button>)}
        </div>}
        {figure && layout === 'tabs' && <button className="btn analysis-button" disabled={!crop?.url}
          onClick={() => crop?.url && onVisual({ url: crop.url, name: figureName(key), figure })}>
          <ScanLine size={15} /> 视觉分析 <ArrowRight size={15} />
        </button>}
        <section className="inspector-section">
          <div className="section-row"><h3 className="eyebrow">固定图表 <span className="count">{paper.pins.length}</span></h3>
            <div className="cluster">
              <IconButton label="并排比较" className={layout === 'row' ? 'is-on' : ''} disabled={paper.pins.length < 2}
                onClick={() => setLayout(layout === 'row' ? 'tabs' : 'row')}><Columns2 /></IconButton>
              <IconButton label="上下比较" className={layout === 'column' ? 'is-on' : ''} disabled={paper.pins.length < 2}
                onClick={() => setLayout(layout === 'column' ? 'tabs' : 'column')}><ArrowDownUp /></IconButton>
            </div>
          </div>
          {paper.pins.length > 0 ? <div className="pin-items">{paper.pins.map(id =>
            <div key={id} className={'pin-chip ' + (id === key ? 'active' : '')}>
              <button onClick={() => { setLayout('tabs'); select(id) }}>{figureName(id)}</button>
              <IconButton label={'移除固定 ' + figureName(id)} onClick={() => onPin(id)}><X /></IconButton>
            </div>)}</div> : <div className="pin-empty"><Pin size={15} /> 固定图表，阅读时随手对照。</div>}
        </section>
        <section className="inspector-section">
          <div className="section-row"><h3 className="eyebrow">图表索引 <span className="count">{keys.length}</span></h3>
            <IconButton label="手动绑定图表" onClick={onDraw}><ScanLine /></IconButton></div>
          {keys.slice().sort((a, b) => figures[a].page - figures[b].page).map(id =>
            <button key={id} className={'index-row ' + (id === key ? 'active' : '')} onClick={() => { setLayout('tabs'); select(id) }}>
              <Image size={14} /><b>{figureName(id)}</b><small>P. {figures[id].page}</small><ChevronRight size={13} />
            </button>)}
        </section>
      </div>}
    </div>
    {expanded && figure && <Modal title={figureName(key) + ' · 第 ' + figure.page + ' 页'} onClose={() => setExpanded(false)}>
      <div className="large-preview"><CropImage doc={doc} figure={figure} zoom={zoom[key]} /></div>
      <div className="modal-actions"><IconButton label="缩小预览" onClick={() => adjust(key, -.25)}><Minus /></IconButton>
        <IconButton label="放大预览" onClick={() => adjust(key, .25)}><Plus /></IconButton></div>
    </Modal>}
  </aside>
}
