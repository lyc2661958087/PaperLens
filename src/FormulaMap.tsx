import { useEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import '@xyflow/react/dist/style.css'
import { ArrowLeft, ArrowRight, BookOpen, Copy, Crosshair, FileCode2, GitBranch, Layers3, Link2, List, Network, Pencil, Plus, ScanLine, Search, Sigma, Trash2, Upload } from 'lucide-react'
import { applyNodeChanges, Background, BackgroundVariant, Controls, Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react'
import type { Edge, Node, NodeProps } from '@xyflow/react'
import { figureMatches, figureName } from './coordinates'
import { displayLatex, explicitTargets, parseLatex, symbolsOf } from './latex'
import type { PdfIndex } from './pdf'
import type { Anchor, Definition, Formula, Paper, Relation } from './types'
import { Empty, IconButton, Modal } from './ui'

function MathText({ latex, formulas = [], block = false }: { latex: string; formulas?: Formula[]; block?: boolean }) {
  const html = katex.renderToString(displayLatex(latex, formulas), { displayMode: block, throwOnError: false, strict: 'ignore', trust: false })
  return <span className="math-text" dangerouslySetInnerHTML={{ __html: html }} />
}

type GraphData = { kind: 'formula' | 'symbol' | 'definition'; title: string; sub?: string; latex?: string; nearby?: boolean; muted?: boolean }
type GraphNode = Node<GraphData, 'academic'>

function AcademicNode({ data, selected }: NodeProps<GraphNode>) {
  return <div className={'graph-node ' + data.kind + (selected ? ' selected' : '') + (data.nearby ? ' nearby' : '') + (data.muted ? ' faded' : '')}>
    <Handle type="target" position={Position.Top} isConnectable={false} />
    {data.kind === 'formula' ? <><div className="graph-node-label"><Sigma size={13} /> {data.sub}</div><b>{data.title}</b></> :
      data.kind === 'symbol' ? <><MathText latex={data.latex ?? ''} />{data.title && <small>{data.title}</small>}</> :
        <><span className="graph-node-label"><BookOpen size={12} /> 定义</span><b>{data.title}</b></>}
    <Handle type="source" position={Position.Bottom} isConnectable={false} />
  </div>
}
const nodeTypes = { academic: AcademicNode }

type Props = {
  paper: Paper
  index?: PdfIndex
  selected: string
  focusRequest: number
  select: (id: string) => void
  update: (changes: Partial<Paper> | ((paper: Paper) => Partial<Paper>)) => void
  onRead: (anchor?: Anchor) => void
  onBind: (formula: Formula) => void
  onFigure: (key: string) => void
  notice: (message: string) => void
}

const blankFormula = { id: '', number: '', title: '', latex: '', description: '' }
const blankDefinition = { symbol: '', name: '', description: '' }

export default function FormulaMap(props: Props) {
  return <ReactFlowProvider><MapWorkspace {...props} /></ReactFlowProvider>
}

function MapWorkspace({ paper, index, selected, focusRequest, select, update, onRead, onBind, onFigure, notice }: Props) {
  const graph = useReactFlow<GraphNode>()
  const upload = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [showList, setShowList] = useState(false)
  const [showSymbols, setShowSymbols] = useState(true)
  const [showDefinitions, setShowDefinitions] = useState(false)
  const [showShared, setShowShared] = useState(false)
  const [edit, setEdit] = useState<Formula>()
  const [pageNumber, setPageNumber] = useState('')
  const [batch, setBatch] = useState<string>()
  const [definition, setDefinition] = useState<Definition>()
  const [editingSymbol, setEditingSymbol] = useState('')
  const [relation, setRelation] = useState<Relation>()
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [details, setDetails] = useState(true)
  const formulas = paper.formulas
  const definitions = paper.definitions
  const formula = formulas.find(item => item.id === selected)
  const symbol = selected.startsWith('symbol:') ? selected.slice(7) : selected.startsWith('definition:') ? selected.slice(11) : ''
  const currentDefinition = definitions.find(item => item.symbol === symbol)
  const formulaSymbols = useMemo(() => new Map(formulas.map(item => [item.id, symbolsOf(item.latex)])), [formulas])
  const everyone = useMemo(() => [...new Set([...definitions.map(item => item.symbol), ...Array.from(formulaSymbols.values()).flat()])], [definitions, formulaSymbols])
  const outgoing = formula ? explicitTargets(formula, formulas) : []
  const incoming = formula ? formulas.filter(item => explicitTargets(item, formulas).some(target => target.id === formula.id)) : []
  const relatedToSymbol = symbol ? formulas.filter(item => formulaSymbols.get(item.id)?.includes(symbol)) : []
  const sharedWith = formula ? formulas.filter(item => item.id !== formula.id && formulaSymbols.get(item.id)?.some(s => formulaSymbols.get(formula.id)?.includes(s))) : []
  const relatedFigures = formula ? [...new Set([...figureMatches(formula.description ?? '')].map(match => match.key))]
    .filter(key => paper.figures[key] || index?.figures[key]) : []

  const recognizedAnchor = (item: Formula): Anchor | undefined => {
    if (item.anchor) return item.anchor
    const matches = index?.equations.filter(link => link.key === item.number && link.displayNumber) ?? []
    const labeledPages = item.label ? index?.pages.filter(page => page.text.includes(item.label!)).map(page => page.page) ?? [] : []
    const candidates = labeledPages.length ? matches.filter(link => labeledPages.includes(link.anchor.page)) : matches
    if (candidates.length !== 1) return undefined
    return candidates[0].anchor
  }

  const edges = useMemo(() => {
    const result: Edge[] = []
    for (const item of formulas) {
      for (const target of explicitTargets(item, formulas)) {
        result.push({ id: item.id + '>' + target.id, source: item.id, target: target.id, data: { kind: 'explicit' } })
      }
      if (showSymbols) for (const name of formulaSymbols.get(item.id) ?? []) {
        result.push({ id: item.id + ':symbol:' + name, source: item.id, target: 'symbol:' + name, data: { kind: 'contains' } })
      }
    }
    if (showShared) formulas.forEach((item, i) => {
      const own = new Set(formulaSymbols.get(item.id))
      for (const other of formulas.slice(i + 1)) {
        const shared = formulaSymbols.get(other.id)?.filter(name => own.has(name))
        if (shared?.length) result.push({ id: item.id + '~' + other.id, source: item.id, target: other.id, data: { kind: 'shared' } })
      }
    })
    if (showSymbols && showDefinitions) for (const item of definitions) {
      result.push({ id: 'def:' + item.symbol, source: 'symbol:' + item.symbol, target: 'definition:' + item.symbol, data: { kind: 'definition' } })
    }
    for (const item of paper.relations) {
      result.push({ id: item.from + '=' + item.to, source: item.from, target: item.to, label: item.label, data: { kind: 'manual' } })
    }
    return result.map(edge => {
      const kind = edge.data?.kind
      const near = edge.source === selected || edge.target === selected
      const directed = kind === 'explicit' || kind === 'manual'
      const stroke = kind === 'manual' ? '#92724b' : directed || near ? '#3f7a5e' : '#a5b9ac'
      return { ...edge, type: directed ? 'smoothstep' : 'default', style: {
        stroke, strokeWidth: near ? 2 : directed ? 1.6 : 1, opacity: selected && !near ? (directed ? .55 : .25) : .9,
        strokeDasharray: kind === 'manual' ? '5 4' : kind === 'shared' ? '2 4' : undefined,
      }, ...(directed && { markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15, color: stroke } }) }
    })
  }, [formulas, formulaSymbols, showSymbols, showDefinitions, showShared, definitions, paper.relations, selected])

  const nodes = useMemo(() => {
    const neighbors = new Set(edges.flatMap(edge => edge.source === selected ? [edge.target] : edge.target === selected ? [edge.source] : []))
    const floor = Math.ceil(formulas.length / 3) * 102 + 48
    const node = (id: string, data: GraphData, x: number, y: number): GraphNode => ({
      id, type: 'academic', data: { ...data, nearby: neighbors.has(id), muted: !!selected && id !== selected && !neighbors.has(id) }, position: positions[id] ?? { x, y }, selected: id === selected,
    })
    return [
      ...formulas.map((item, i) => node(item.id, { kind: 'formula', title: item.title || '公式 (' + item.number + ')', sub: 'Equation (' + item.number + ')' }, (i % 3) * 213, Math.floor(i / 3) * 102)),
      ...(showSymbols ? everyone.map((name, i) => node('symbol:' + name,
        { kind: 'symbol', title: definitions.find(item => item.symbol === name)?.name ?? '', latex: name }, (i % 6) * 106, floor + Math.floor(i / 6) * 70)) : []),
      ...(showSymbols && showDefinitions ? definitions.map((item, i) => node('definition:' + item.symbol, { kind: 'definition', title: item.name },
        (i % 4) * 166, floor + Math.ceil(everyone.length / 6) * 70 + 42 + Math.floor(i / 4) * 65)) : []),
    ]
  }, [edges, selected, formulas, positions, showSymbols, everyone, definitions, showDefinitions])

  function focus(id: string) {
    select(id)
    setDetails(true)
    if (id.startsWith('symbol:')) setShowSymbols(true)
    if (id.startsWith('definition:')) { setShowSymbols(true); setShowDefinitions(true) }
    window.setTimeout(() => { void graph.fitView({ nodes: [{ id }], duration: 260, maxZoom: 1.12, padding: .5 }) }, 50)
  }

  const nodeCount = nodes.length
  useEffect(() => {
    const timer = window.setTimeout(() => { void graph.fitView({ padding: .13, maxZoom: 1.08 }) }, 75)
    return () => window.clearTimeout(timer)
  }, [graph, nodeCount, details])

  const requestedSelection = useRef(selected)
  requestedSelection.current = selected
  useEffect(() => {
    if (!focusRequest) return
    const target = requestedSelection.current
    setDetails(true)
    const timer = window.setTimeout(() => {
      const node = graph.getNode(target)
      if (node) void graph.setCenter(node.position.x + 89, node.position.y + 31, { zoom: Math.max(graph.getZoom(), .87), duration: 220 })
    }, 165)
    return () => window.clearTimeout(timer)
  }, [graph, focusRequest])

  const nextNumber = () => Math.max(0, ...formulas.map(item => Number(item.number) || 0)) + 1
  function editFormula(value: Formula) {
    setEdit(value)
    setPageNumber(String(recognizedAnchor(value)?.page ?? ''))
  }
  function importEquations(text: string, raw = true) {
    const additions = parseLatex(text, nextNumber(), raw)
    if (!additions.length) { notice('未找到可导入的公式环境'); return }
    const merged = [...formulas]
    let focused = additions[0].id
    for (const item of additions) {
      const previous = item.label ? merged.findIndex(eq => eq.label === item.label) : -1
      if (previous >= 0) {
        const old = merged[previous]
        merged[previous] = { ...old, latex: item.latex, number: /\\tag\{/.test(item.latex) ? item.number : old.number }
        if (focused === item.id) focused = old.id
      } else merged.push(item)
    }
    update({ formulas: merged })
    select(focused)
    setBatch(undefined)
    setDetails(true)
    notice('已导入 ' + additions.length + ' 条公式')
  }
  const filtered = nodes.filter(node => [node.data.title, node.data.sub, node.data.latex].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const anchor = formula ? recognizedAnchor(formula) : undefined
  const relationOptions = formulas.filter(item => item.id !== relation?.from)

  return <section className={'module-grid formula-module ' + (!details ? 'aside-closed' : '')}>
    <div className="studio-main">
      <header className="studio-head"><div className="eyebrow"><Network size={15} /> FORMULAMAP</div>
        <div className="studio-heading-row"><div><h1>公式关系地图</h1><p>探索公式、符号与论文中的明确关联。</p></div>
          <div className="cluster">
            <button className="btn" onClick={() => upload.current?.click()}><Upload size={15} /> 导入 .tex</button>
            <button className="btn primary" onClick={() => editFormula({ ...blankFormula, number: String(nextNumber()) })}><Plus size={16} /> 添加公式</button>
            <input hidden ref={upload} type="file" accept=".tex,text/x-tex" onChange={e => {
              const file = e.target.files?.[0]
              if (file) void file.text().then(text => importEquations(text, false), () => notice('无法读取 LaTeX 文件'))
              e.target.value = ''
            }} />
          </div>
        </div>
      </header>
      <div className="studio-toolbar">
        <form className="search-field graph-search" onSubmit={e => { e.preventDefault(); if (filtered[0]) { focus(filtered[0].id); setQuery('') } }}>
          <Search size={15} /><input aria-label="搜索节点" placeholder="搜索公式或符号…" value={query} onChange={e => setQuery(e.target.value)} />
          {query && <div className="search-results">{filtered.length ? filtered.slice(0, 12).map(item =>
            <button type="button" key={item.id} onClick={() => { focus(item.id); setQuery('') }}><span>{item.data.sub || item.data.latex || '定义'}</span>{item.data.title}</button>) : <p>未找到节点</p>}</div>}
        </form>
        <IconButton label="公式列表" className={showList ? 'is-on' : ''} onClick={() => setShowList(!showList)}><List /></IconButton>
        <div className="separator" />
        <button className={'btn small ' + (showSymbols ? 'is-on' : '')} onClick={() => setShowSymbols(!showSymbols)}><Layers3 size={14} /> 符号</button>
        <button className={'btn small ' + (showDefinitions ? 'is-on' : '')} onClick={() => { setShowSymbols(true); setShowDefinitions(!showDefinitions) }}>定义</button>
        <button className={'btn small ' + (showShared ? 'is-on' : '')} onClick={() => setShowShared(!showShared)}>共享关系</button>
        <div className="spacer" />
        <IconButton label="自动布局" onClick={() => { setPositions({}); requestAnimationFrame(() => { void graph.fitView({ padding: .13, duration: 250 }) }) }}><Crosshair /></IconButton>
        <IconButton label="添加关系" disabled={formulas.length < 2} onClick={() => setRelation({ from: formula?.id ?? formulas[0].id, to: '', label: '' })}><Link2 /></IconButton>
      </div>
      <div className="graph-stage">
        {formulas.length ? <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: .13, maxZoom: 1.08 }}
          minZoom={.15} maxZoom={2.5} nodesConnectable={false} deleteKeyCode={null} zoomOnScroll panOnDrag
          onNodesChange={changes => {
            const updated = applyNodeChanges(changes, nodes)
            if (changes.some(change => change.type === 'position')) setPositions(Object.fromEntries(updated.map(node => [node.id, node.position])))
          }} onNodeClick={(_, node) => { select(node.id); setDetails(true) }} onPaneClick={() => select('')}>
          <Background color="#cdd7cd" gap={19} size={1} variant={BackgroundVariant.Dots} />
          <Controls position="bottom-right" showInteractive={false} />
        </ReactFlow> : <Empty icon={<Sigma />} title="建立论文的公式关系图">
          <p>添加一条公式，或从 LaTeX 源文件导入。</p>
          <button className="btn primary" onClick={() => editFormula({ ...blankFormula, number: '1' })}><Plus size={15} /> 添加公式</button>
        </Empty>}
        {showList && <aside className="formula-list"><div className="section-row"><h3 className="eyebrow">公式列表</h3><span className="count">{formulas.length}</span></div>
          {formulas.map(item => <button className={'index-row ' + (selected === item.id ? 'active' : '')} key={item.id} onClick={() => focus(item.id)}>
            <span className="index-number">({item.number})</span><b>{item.title || '公式'}</b><ArrowRight size={13} /></button>)}
          <button className="btn small" onClick={() => setBatch('')}><FileCode2 size={14} /> 批量粘贴</button>
        </aside>}
      </div>
      <footer className="graph-legend"><span><i className="solid-line" /> 显式引用</span><span><i className="faint-line" /> 包含符号</span>
        <span><i className="dotted-line" /> 共享符号</span><span><i className="dashed-line" /> 手动关联</span>
        <button className="link-btn" onClick={() => setBatch('')}>批量粘贴 LaTeX</button>
      </footer>
    </div>
    {details && <aside className="inspector">
      <div className="inspector-heading"><span className="section-icon"><Sigma size={17} /></span><h2>节点详情</h2>
        <IconButton label="收起节点详情" onClick={() => setDetails(false)}><ArrowRight /></IconButton></div>
      <div className="inspector-scroll inspector-body">
        {formula && <>
          <div className="section-row"><span className="figure-name">Equation ({formula.number})</span><div className="cluster">
            <IconButton label="编辑公式" onClick={() => editFormula(formula)}><Pencil /></IconButton>
            <IconButton label="复制 LaTeX" onClick={() => {
              void navigator.clipboard.writeText(formula.latex).then(() => notice('已复制 LaTeX'), () => notice('可从原始 LaTeX 区域手动复制'))
            }}><Copy /></IconButton>
          </div></div>
          <h3 className="detail-title">{formula.title || '公式 (' + formula.number + ')'}</h3>
          <div className="math-card"><MathText latex={formula.latex} formulas={formulas} block /></div>
          {formula.description && <p className="detail-description">{formula.description}</p>}
          <div className="cluster wrap detail-actions">
            {anchor && <button className="btn primary" onClick={() => onRead(anchor)}><ArrowLeft size={15} /> 查看原文 · P. {anchor.page}</button>}
            <button className="btn" onClick={() => onBind(formula)}><ScanLine size={14} /> {anchor ? '重绑位置' : '绑定 PDF'}</button>
          </div>
          <section className="inspector-section"><h3 className="eyebrow">相关符号</h3>
            <div className="symbol-chips">{formulaSymbols.get(formula.id)?.map(name =>
              <button className="chip" key={name} onClick={() => focus('symbol:' + name)} title={definitions.find(item => item.symbol === name)?.name}><MathText latex={name} /></button>)}</div>
          </section>
          {[
            ['引用的公式', outgoing],
            ['引用此式', incoming],
            ['共享符号', sharedWith],
          ].map(([label, items]) => (items as Formula[]).length > 0 && <section className="inspector-section" key={label as string}>
            <h3 className="eyebrow">{label as string}</h3>
            {(items as Formula[]).map(item => <button className="index-row" key={item.id} onClick={() => focus(item.id)}>
              <span className="index-number">({item.number})</span><b>{item.title || '公式'}</b><ArrowRight size={13} /></button>)}
          </section>)}
          {relatedFigures.length > 0 && <section className="inspector-section"><h3 className="eyebrow">关联图表</h3>
            {relatedFigures.map(key => <button key={key} className="index-row" onClick={() => onFigure(key)}><b>{figureName(key)}</b><ArrowRight size={13} /></button>)}
          </section>}
          {paper.relations.filter(item => item.from === formula.id || item.to === formula.id).map(item => {
            const other = formulas.find(eq => eq.id === (item.from === formula.id ? item.to : item.from))
            return <div key={item.from + item.to} className="index-row"><button className="link-btn" onClick={() => other && focus(other.id)}><GitBranch size={14} /> {item.label} · ({other?.number})</button>
              <IconButton label="删除关联" onClick={() => update(p => ({ relations: p.relations.filter(link => link.from !== item.from || link.to !== item.to) }))}><Trash2 /></IconButton></div>
          })}
          <details className="inspector-section source-details"><summary>原始 LaTeX</summary><pre>{formula.latex}</pre></details>
        </>}
        {symbol && <>
          <div className="section-row"><span className="figure-name">{selected.startsWith('definition:') ? '定义' : '符号'}</span>
            <IconButton label="编辑符号定义" onClick={() => { setEditingSymbol(symbol); setDefinition(currentDefinition ?? { ...blankDefinition, symbol }) }}><Pencil /></IconButton></div>
          <div className="math-card symbol-card"><MathText latex={symbol} block /></div>
          <h3 className="detail-title">{currentDefinition?.name || '未命名符号'}</h3>
          <p className="detail-description">{currentDefinition?.description || '可添加这篇论文中的符号定义。'}</p>
          {relatedToSymbol.some(item => recognizedAnchor(item)) && <p className="muted">首次记录 · 第 {Math.min(...relatedToSymbol.flatMap(item => recognizedAnchor(item)?.page ?? []))} 页</p>}
          <section className="inspector-section"><h3 className="eyebrow">出现的公式</h3>
            {relatedToSymbol.map(item => <button className="index-row" key={item.id} onClick={() => focus(item.id)}>
              <span className="index-number">({item.number})</span><b>{item.title || '公式'}</b><ArrowRight size={13} /></button>)}</section>
        </>}
        {!formula && !symbol && <Empty icon={<Network />} title="选择公式或符号节点"><p>节点详情会显示公式、定义和关联的原文位置。</p></Empty>}
        <section className="inspector-section"><button className="btn small" onClick={() => { setEditingSymbol(''); setDefinition(blankDefinition) }}><Plus size={14} /> 添加符号定义</button></section>
      </div>
    </aside>}
    {edit && <Modal title={edit.id ? '编辑公式' : '添加公式'} onClose={() => setEdit(undefined)}>
      <form onSubmit={e => {
        e.preventDefault()
        if (!edit.latex.trim() || !edit.number.trim()) return
        const id = edit.id || crypto.randomUUID()
        const location = recognizedAnchor(edit)
        const updated = { ...edit, id, number: edit.number.trim(), label: edit.label?.trim() || /\\label\{([^{}]+)\}/.exec(edit.latex)?.[1],
          anchor: pageNumber ? (location?.page === Number(pageNumber) ? location : { page: Number(pageNumber) }) : undefined }
        update({ formulas: edit.id ? formulas.map(item => item.id === id ? updated : item) : [...formulas, updated] })
        select(id); setEdit(undefined); setDetails(true)
      }}>
        <div className="form-grid"><label>编号<input autoFocus required value={edit.number} onChange={e => setEdit({ ...edit, number: e.target.value })} /></label>
          <label>PDF 页码<input type="number" min="1" max={index?.pages.length} value={pageNumber} onChange={e => setPageNumber(e.target.value)} /></label></div>
        <label>名称<input value={edit.title ?? ''} onChange={e => setEdit({ ...edit, title: e.target.value })} /></label>
        <label>LaTeX<textarea required rows={4} className="mono" value={edit.latex} onChange={e => setEdit({ ...edit, latex: e.target.value })} /></label>
        {edit.latex && <div className="math-card"><MathText latex={edit.latex} formulas={formulas} block /></div>}
        <div className="form-grid"><label>标签<input placeholder="eq:label" value={edit.label ?? ''} onChange={e => setEdit({ ...edit, label: e.target.value })} /></label>
          <label>说明<input value={edit.description ?? ''} onChange={e => setEdit({ ...edit, description: e.target.value })} /></label></div>
        <div className="modal-actions">
          {edit.id && <button type="button" className="btn danger" onClick={() => {
            update({ formulas: formulas.filter(item => item.id !== edit.id), relations: paper.relations.filter(link => ![link.from, link.to].includes(edit.id)) })
            select(''); setEdit(undefined)
          }}><Trash2 size={15} /> 删除公式</button>}
          <button className="btn primary">保存公式</button>
        </div>
      </form>
    </Modal>}
    {batch !== undefined && <Modal title="批量粘贴 LaTeX" onClose={() => setBatch(undefined)}>
      <form onSubmit={e => { e.preventDefault(); importEquations(batch) }}>
        <label>equation、align 或 gather<textarea autoFocus required rows={9} className="mono" value={batch} onChange={e => setBatch(e.target.value)}
          placeholder={'\\begin{equation}\n  y = f(x) \\label{eq:example}\n\\end{equation}'} /></label>
        <div className="modal-actions"><button className="btn primary">导入公式</button></div>
      </form>
    </Modal>}
    {definition && <Modal title="符号定义" onClose={() => setDefinition(undefined)}>
      <form onSubmit={e => {
        e.preventDefault()
        const record = { ...definition, symbol: definition.symbol.trim() }
        if (!record.symbol || !record.name.trim()) return
        update({ definitions: [...definitions.filter(item => item.symbol !== record.symbol && item.symbol !== editingSymbol), record] })
        setDefinition(undefined); focus('symbol:' + record.symbol)
      }}>
        <div className="form-grid"><label>符号<input className="mono" autoFocus required value={definition.symbol} onChange={e => setDefinition({ ...definition, symbol: e.target.value })} /></label>
          <label>名称<input required value={definition.name} onChange={e => setDefinition({ ...definition, name: e.target.value })} /></label></div>
        <label>定义<textarea rows={4} value={definition.description} onChange={e => setDefinition({ ...definition, description: e.target.value })} /></label>
        <div className="modal-actions"><button className="btn primary">保存定义</button></div>
      </form>
    </Modal>}
    {relation && <Modal title="添加公式关联" onClose={() => setRelation(undefined)}>
      <form onSubmit={e => {
        e.preventDefault()
        if (!relation.to || relation.to === relation.from) return
        update({ relations: [...paper.relations.filter(link => link.from !== relation.from || link.to !== relation.to),
          { ...relation, label: relation.label.trim() || '手动关联' }] })
        focus(relation.from); setRelation(undefined)
      }}>
        <div className="form-grid">
          <label>起点<select value={relation.from} onChange={e => setRelation({ ...relation, from: e.target.value, to: '' })}>
            {formulas.map(item => <option value={item.id} key={item.id}>({item.number}) {item.title}</option>)}</select></label>
          <label>目标<select required value={relation.to} onChange={e => setRelation({ ...relation, to: e.target.value })}>
            <option value="">选择公式</option>{relationOptions.map(item => <option value={item.id} key={item.id}>({item.number}) {item.title}</option>)}
          </select></label>
        </div>
        <label>关系说明<input placeholder="例如：直接依赖的假设" value={relation.label} onChange={e => setRelation({ ...relation, label: e.target.value })} /></label>
        <div className="modal-actions"><button className="btn primary">保存关联</button></div>
      </form>
    </Modal>}
  </section>
}
