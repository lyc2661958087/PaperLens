import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, ChevronDown, CircleHelp, Eye, FileText, HardDrive, Library, Menu, Network, PanelLeftClose, Plus, Search, Settings2, Trash2, Upload, X } from 'lucide-react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { asset, demoDoi, demoId, demoPaper, newPaper } from './demo'
import { figureName } from './coordinates'
import { cropFigure, indexPdf, openPdf } from './pdf'
import type { PdfIndex } from './pdf'
import Reader from './Reader'
import type { Jump } from './Reader'
import { deletePaper, listPapers, savePaper } from './storage'
import type { Anchor, Formula, ImageSource, Module, Paper } from './types'
import { Empty, IconButton, Modal } from './ui'

const FormulaMap = lazy(() => import('./FormulaMap'))
const VisualLab = lazy(() => import('./VisualLab'))

const navigation = [
  { id: 'reader', name: '论文阅读', icon: BookOpen },
  { id: 'formula', name: '公式地图', icon: Network },
  { id: 'visual', name: '视觉实验室', icon: Eye },
] as const

export default function App() {
  const [papers, setPapers] = useState<Paper[]>([])
  const records = useRef<Paper[]>([])
  const [active, setActive] = useState(localStorage.getItem('paperlens.paper') ?? demoId)
  const [module, setModule] = useState<Module>('reader')
  const [sidebar, setSidebar] = useState(() => window.innerWidth > 880 && localStorage.getItem('paperlens.sidebar') !== 'closed')
  const [panel, setPanel] = useState(() => window.innerWidth > 970 && localStorage.getItem('paperlens.inspector') !== 'closed')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState(0)
  const [settings, setSettings] = useState(false)
  const [help, setHelp] = useState(false)
  const [detail, setDetail] = useState<Paper>()
  const [confirm, setConfirm] = useState<Paper>()
  const [toast, setToast] = useState('')
  const [dragging, setDragging] = useState(false)
  const [opening, setOpening] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const checkedDocs = useRef(new Map<string, PDFDocumentProxy>())
  const timer = useRef(0)
  const notice = useCallback((text: string) => {
    setToast(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 4200)
  }, [])

  useEffect(() => {
    void listPapers().then(saved => {
      const byId = new Map(saved.map(paper => [paper.id, paper]))
      if (!byId.has(demoId)) byId.set(demoId, demoPaper())
      records.current = [...byId.values()]
      setPapers(records.current)
      setActive(id => byId.has(id) ? id : demoId)
    }, () => {
      const demo = demoPaper()
      records.current = [demo]
      setPapers([demo])
      setActive(demoId)
      notice('浏览器存储不可用，本次记录可能无法保存。')
    })
  }, [notice])

  const put = useCallback((paper: Paper) => {
    records.current = [paper, ...records.current.filter(item => item.id !== paper.id)]
    setPapers(records.current)
    void savePaper(paper).catch(() => notice('无法保存本地记录'))
  }, [notice])
  const update = useCallback((changes: Partial<Paper> | ((paper: Paper) => Partial<Paper>)) => {
    const current = records.current.find(paper => paper.id === active)
    if (current) put({ ...current, ...(typeof changes === 'function' ? changes(current) : changes) })
  }, [active, put])
  const setAssistant = useCallback((open: boolean) => {
    setPanel(open)
    if (window.innerWidth > 970) localStorage.setItem('paperlens.inspector', open ? 'open' : 'closed')
  }, [])
  function toggleSidebar(value: boolean) {
    setSidebar(value)
    if (window.innerWidth > 880) localStorage.setItem('paperlens.sidebar', value ? 'open' : 'closed')
  }
  function choose(id: string) {
    const paper = records.current.find(item => item.id === id)
    if (!paper) return
    if (id !== active) put({ ...paper, openedAt: Date.now() })
    setActive(id)
    localStorage.setItem('paperlens.paper', id)
    setModule('reader')
    setSearch(0)
    if (window.innerWidth <= 880) setSidebar(false)
  }
  async function importPdf(file?: File) {
    if (!file || opening) return
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      notice('请选择 PDF 文件')
      return
    }
    setOpening(true)
    try {
      const doc = await openPdf(file)
      const metadata = await doc.getMetadata().catch(() => undefined)
      const info = metadata?.info as { Title?: string; Author?: string } | undefined
      const id = crypto.randomUUID()
      const record = newPaper(id, info?.Title?.trim() || file.name.replace(/\.pdf$/i, ''), file)
      record.authors = info?.Author?.trim() || undefined
      record.pages = doc.numPages
      checkedDocs.current.set(id, doc)
      put(record)
      choose(id)
      notice('已导入 PDF')
    } catch {
      notice('无法打开这份 PDF，请检查文件格式或密码设置。')
    } finally {
      setOpening(false)
    }
  }

  const paper = papers.find(item => item.id === active)
  const matches = papers.filter(item => item.title.toLowerCase().includes(query.trim().toLowerCase()))
  const ordered = [...matches].sort((a, b) => b.openedAt - a.openedAt)
  const others = ordered.filter(item => item.id !== active && item.id !== demoId)

  function paperRow(item: Paper, short = false) {
    return <div className={'paper-row ' + (item.id === active ? 'selected' : '')} key={item.id}>
      <button className="paper-open" onClick={() => choose(item.id)} title={item.title}>
        <span className="paper-file"><FileText size={16} /></span>
        <span className="paper-row-text"><b>{short && item.id === demoId ? 'Robust Reinforcement Learning' : item.title}</b>
          <small>{item.id === demoId ? 'IEEE TNNLS · 2026' : 'PDF · 第 ' + item.progress.page + ' 页'}</small></span>
      </button>
      {item.id !== demoId && <IconButton label={'删除文献 ' + item.title} onClick={() => setConfirm(item)}><Trash2 /></IconButton>}
    </div>
  }

  return <div className={'app-shell ' + (sidebar ? 'with-sidebar' : '')}
    onDragOver={event => {
      if (module === 'visual' || !event.dataTransfer.types.includes('Files')) return
      event.preventDefault(); setDragging(true)
    }} onDragLeave={event => {
      if (event.target === event.currentTarget || !event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
    }} onDrop={event => {
      event.preventDefault(); setDragging(false)
      void importPdf(event.dataTransfer.files[0])
    }}>
    <input type="file" accept="application/pdf,.pdf" hidden ref={input} onChange={event => {
      void importPdf(event.target.files?.[0]); event.target.value = ''
    }} />
    {sidebar && <>
      <button className="sidebar-scrim" aria-label="关闭文献侧栏" onClick={() => toggleSidebar(false)} />
      <aside className="library">
        <header className="brand"><img src={asset('favicon.svg')} alt="" /><div><strong>PaperLens</strong><span>学术阅读工作台</span></div>
          <IconButton label="收起文献侧栏" onClick={() => toggleSidebar(false)}><PanelLeftClose /></IconButton></header>
        <div className="library-scroll">
          <button className="btn primary import-button" onClick={() => input.current?.click()} disabled={opening}>
            {opening ? <Upload size={17} /> : <Plus size={18} />} {opening ? '正在导入…' : '导入论文'} <span className="import-type">PDF</span>
          </button>
          <label className="search-field library-search"><Search size={15} /><input aria-label="搜索文献" placeholder="搜索文献…" value={query} onChange={e => setQuery(e.target.value)} /></label>
          {paper && matches.includes(paper) && <section className="library-section"><h2 className="eyebrow">正在阅读</h2>{paperRow(paper, true)}
            <div className="sidebar-progress"><div><span>阅读进度</span><b>第 {paper.progress.page} 页</b></div>
              {paper.pages && <div className="progress-track"><i style={{ width: Math.min(100, paper.progress.page / paper.pages * 100) + '%' }} /></div>}</div>
          </section>}
          {others.length > 0 && <section className="library-section"><h2 className="eyebrow">最近阅读</h2>{others.slice(0, 3).map(item => paperRow(item, true))}</section>}
          {others.length > 3 && <section className="library-section"><h2 className="eyebrow">本地文献</h2>{others.slice(3).map(item => paperRow(item))}</section>}
          {query && !matches.length && <p className="muted library-section">未找到匹配的文献</p>}
          {(!query || matches.some(item => item.id === demoId)) && <section className="library-section demo-section">
            <h2 className="eyebrow">示例文献</h2>
            <button className="demo-entry" onClick={() => choose(demoId)}>
              <span className="demo-icon"><BookOpen size={16} /></span><span><b>HORP · 强化学习</b><small>体验示例论文</small></span><ChevronDown size={14} className="turn-chevron" />
            </button>
          </section>}
        </div>
        <div className="library-footer"><span className="local-icon"><HardDrive size={17} /></span><span><b>本地工作区</b><small>当前浏览器存储</small></span>
          <IconButton label="工作台帮助" onClick={() => setHelp(true)}><CircleHelp /></IconButton></div>
      </aside>
    </>}
    <div className="app-main">
      <header className="app-top">
        {!sidebar && <IconButton label="展开文献侧栏" onClick={() => toggleSidebar(true)}><Menu /></IconButton>}
        <nav aria-label="工作区模块">
          {navigation.map(({ id, name, icon: Icon }) => <button aria-current={module === id ? 'page' : undefined}
            className={module === id ? 'active' : ''} key={id} onClick={() => setModule(id)}><Icon size={17} /> {name}</button>)}
        </nav>
        <div className="spacer" />
        {paper && <button className={module === 'reader' ? 'current-paper current-paper-reader' : 'current-paper'}
          title="当前论文信息" aria-label="当前论文信息" onClick={() => setDetail(paper)}>
          <span className="status-dot" /><span>{paper.id === demoId ? 'HORP · 示例论文' : paper.title}</span><ChevronDown size={13} />
          <FileText className="current-paper-icon" size={15} />
        </button>}
        <IconButton label="全文搜索" onClick={() => { setModule('reader'); setSearch(value => value + 1) }}><Search /></IconButton>
        <IconButton label="阅读设置" onClick={() => setSettings(true)}><Settings2 /></IconButton>
      </header>
      <main>
        {paper ? <Workspace key={paper.id} paper={paper} update={update} module={module} setModule={setModule}
          takeDocument={() => { const doc = checkedDocs.current.get(paper.id); checkedDocs.current.delete(paper.id); return doc }}
          notice={notice} search={search} panel={panel} setPanel={setAssistant} />
          : <Empty icon={<Library />} title="正在打开文献库" />}
      </main>
    </div>
    {dragging && <div className="drop-overlay"><div><Upload size={30} /><h2>拖入 PDF 论文</h2><p>添加到你的本地文献库</p></div></div>}
    {toast && <div className="toast" role="status"><span className="status-dot" />{toast}<IconButton label="关闭提示" onClick={() => setToast('')}><X /></IconButton></div>}
    {settings && <Modal title="阅读设置" onClose={() => setSettings(false)}>
      <label className="checkbox-label"><input type="checkbox" checked={sidebar} onChange={e => toggleSidebar(e.target.checked)} /> 显示文献侧栏</label>
      <label className="checkbox-label"><input type="checkbox" checked={panel} onChange={e => setAssistant(e.target.checked)} /> 显示阅读助手</label>
      <p className="muted">PDF 页面工具栏支持缩放与全文搜索。</p></Modal>}
    {help && <Modal title="使用 PaperLens" onClose={() => setHelp(false)}>
      <ol className="help-list"><li>导入 PDF 或打开示例论文，点击正文中有绿色标记的图表引用。</li>
        <li>在图表预览中固定、比较图表，或打开视觉实验室取样。</li>
        <li>点击公式编号探索公式地图，使用“查看原文”回到 PDF。</li>
        <li>为未识别的图表或公式框选原文区域，记录保存在当前浏览器。</li></ol>
    </Modal>}
    {detail && <Modal title="当前论文" onClose={() => setDetail(undefined)}>
      <h3>{detail.title}</h3>
      <p>{detail.authors}</p>
      <p>{detail.source}</p>
      {detail.id === demoId && <p>2026 年 · 期刊论文 · <a href={demoDoi} target="_blank" rel="noreferrer">DOI ↗</a></p>}
      <p className="muted">上次阅读 · 第 {detail.progress.page} 页</p>
    </Modal>}
    {confirm && <Modal title="删除本地文献" onClose={() => setConfirm(undefined)}>
      <p>删除《{confirm.title}》及其本地阅读记录？</p>
      <div className="modal-actions"><button className="btn" onClick={() => setConfirm(undefined)}>取消</button>
        <button className="btn danger" onClick={() => {
          const id = confirm.id
          void deletePaper(id).then(() => {
            records.current = records.current.filter(item => item.id !== id)
            setPapers(records.current)
            if (active === id) choose(demoId)
            setConfirm(undefined); notice('已删除本地文献')
          }, () => notice('无法删除本地文献'))
        }}>删除文献</button></div></Modal>}
  </div>
}

type WorkspaceProps = {
  paper: Paper
  module: Module
  setModule: (module: Module) => void
  update: (changes: Partial<Paper> | ((paper: Paper) => Partial<Paper>)) => void
  takeDocument: () => PDFDocumentProxy | undefined
  notice: (text: string) => void
  search: number
  panel: boolean
  setPanel: (open: boolean) => void
}

function Workspace({ paper, module, setModule, update, takeDocument, notice, search, panel, setPanel }: WorkspaceProps) {
  const [doc, setDoc] = useState<PDFDocumentProxy>()
  const [index, setIndex] = useState<PdfIndex>()
  const [error, setError] = useState('')
  const [figureKey, setFigureKey] = useState(paper.id === demoId ? 'figure:1' : '')
  const [figureRevision, setFigureRevision] = useState(0)
  const [formulaKey, setFormulaKey] = useState(paper.id === demoId ? 'eq11' : '')
  const [formulaFocus, setFormulaFocus] = useState(0)
  const [visual, setVisual] = useState<ImageSource>()
  const [binding, setBinding] = useState<Formula>()
  const [request, setRequest] = useState<Jump>()
  const [mounted, setMounted] = useState<Module[]>(['reader'])
  const startDoc = useRef(takeDocument)
  const sequence = useRef(0)
  const selectFigure = useCallback((key: string) => {
    setFigureKey(key)
    setFigureRevision(value => value + 1)
  }, [])

  useEffect(() => {
    let active = true
    let loaded: PDFDocumentProxy | undefined
    void (async () => {
      loaded = startDoc.current() ?? await openPdf(paper.file)
      if (!active) { await loaded.destroy(); return }
      setDoc(loaded)
      try {
        const result = await indexPdf(loaded)
        if (active) setIndex(result)
      } catch {
        if (active) notice('部分 PDF 文本无法索引，页面仍可阅读。')
      }
    })().catch(() => { if (active) setError('无法加载论文 PDF') })
    return () => { active = false; if (loaded) void loaded.destroy() }
  }, [paper.file, notice])

  useEffect(() => {
    setMounted(visited => visited.includes(module) ? visited : [...visited, module])
  }, [module])

  const jump = useCallback((anchor: Anchor) => {
    setRequest({ anchor, sequence: ++sequence.current })
    setModule('reader')
  }, [setModule])
  const bind = useCallback((anchor?: Anchor) => {
    if (anchor && binding) {
      update(current => ({ formulas: current.formulas.map(formula => formula.id === binding.id ? { ...formula, anchor } : formula) }))
      notice('已保存公式原文位置')
      setModule('formula')
    }
    setBinding(undefined)
  }, [binding, notice, setModule, update])

  const showFigure = () => {
    const figures = { ...index?.figures, ...paper.figures }
    const figure = figures[figureKey] ?? Object.values(figures)[0]
    if (doc && figure) void cropFigure(doc, figure).then(url => setVisual({ name: figureName(figure.key), url, figure }),
      () => notice('无法生成图表预览'))
  }
  const toVisual = (source: ImageSource) => { setVisual(source); setModule('visual') }

  return <>
    <div className={'screen ' + (module === 'reader' ? '' : 'screen-hidden')}>
      {error ? <Empty icon={<FileText />} title={error} /> : <Reader paper={paper} doc={doc} index={index} active={module === 'reader'}
        request={request} jump={jump} update={update} figureKey={figureKey} figureRevision={figureRevision} selectFigure={selectFigure}
        toFormula={formula => { setFormulaKey(formula.id); setFormulaFocus(value => value + 1); setModule('formula') }} toVisual={toVisual}
        binding={binding} bind={bind} showSearch={search} panelOpen={panel} setPanelOpen={setPanel} />}
    </div>
    {(mounted.includes('formula') || module === 'formula') && <div className={'screen ' + (module === 'formula' ? '' : 'screen-hidden')}>
      <Suspense fallback={<div className="module-loading">正在加载公式地图…</div>}>
        <FormulaMap paper={paper} index={index} update={update} selected={formulaKey} focusRequest={formulaFocus} select={setFormulaKey} notice={notice}
          onRead={anchor => anchor ? jump(anchor) : setModule('reader')}
          onBind={formula => { setBinding(formula); setModule('reader'); if (formula.anchor) jump(formula.anchor) }}
          onFigure={key => { selectFigure(key); setPanel(true); setModule('reader') }} />
      </Suspense>
    </div>}
    {(mounted.includes('visual') || module === 'visual') && <div className={'screen ' + (module === 'visual' ? '' : 'screen-hidden')}>
      <Suspense fallback={<div className="module-loading">正在加载视觉实验室…</div>}>
        <VisualLab source={visual} setSource={setVisual} openFigure={showFigure}
          availableFigure={!!doc && !!(Object.keys(paper.figures).length || Object.keys(index?.figures ?? {}).length)}
          onRead={() => setModule('reader')} reports={paper.reports} notice={notice}
          saveReport={report => update(current => ({ reports: [...current.reports, report] }))} />
      </Suspense>
    </div>}
  </>
}
