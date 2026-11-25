import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Columns2, Download, Eye, Focus, Image, Minus, Pipette, Plus, RotateCcw, ScanLine, SlidersHorizontal, Upload, X } from 'lucide-react'
import { normalizedRect } from './coordinates'
import { rectStyle } from './PdfPage'
import { downloadBlob } from './storage'
import type { ImageSource, Mark, Rect, Report } from './types'
import { Empty, IconButton } from './ui'
import { contrastRatio, toHex, toRgb, transformPixel } from './visualMath'
import type { Vision } from './visualMath'

const visionModes: Record<Vision, string> = {
  original: '原始视图', protan: '红色辨识差异', deutan: '绿色辨识差异', tritan: '蓝黄色辨识差异', gray: '灰度',
}
const issueTypes = {
  '文字难以辨认': '增加文字与背景的亮度差，必要时加粗或放大标签。',
  '曲线颜色过近': '为不同曲线增加实线、虚线或不同形状的点标记。',
  '图例难以对应': '在曲线附近使用直接标签，并与图例保持同样的线型。',
  '信息仅依赖颜色': '用图案、标签或标记形状补充颜色编码。',
}
const thresholds = [['普通文字 AA', 4.5], ['大文字 AA', 3], ['普通文字 AAA', 7], ['大文字 AAA', 4.5], ['非文本元素', 3]] as const
const adjustmentDefaults = { brightness: 100, saturation: 100, contrast: 100 }
type View = 'slider' | 'split' | 'original' | 'processed'
type Tool = '' | 'fg' | 'bg' | 'mark' | 'area'
const viewLabels: Record<View, string> = { slider: '滑块比较', split: '并排', original: '原图', processed: '模拟图' }
const rgb = (value: string) => 'RGB ' + toRgb(value).join(', ')
const maxSide = 1600

type Props = {
  source?: ImageSource
  setSource: (source: ImageSource) => void
  openFigure: () => void
  availableFigure: boolean
  onRead: () => void
  reports: Report[]
  saveReport: (report: Report) => void
  notice: (text: string) => void
}

export default function VisualLab({ source, setSource, openFigure, availableFigure, onRead, reports, saveReport, notice }: Props) {
  const [original, setOriginal] = useState<HTMLCanvasElement>()
  const [processed, setProcessed] = useState('')
  const [mode, setMode] = useState<Vision>('deutan')
  const [view, setView] = useState<View>('slider')
  const [split, setSplit] = useState(52)
  const [zoom, setZoom] = useState(1)
  const [foreground, setForeground] = useState('#286247')
  const [background, setBackground] = useState('#f7f7f4')
  const [sample, setSample] = useState('')
  const [tool, setTool] = useState<Tool>('')
  const [marks, setMarks] = useState<Mark[]>([])
  const [area, setArea] = useState<Rect>()
  const [selection, setSelection] = useState<Rect>()
  const [issue, setIssue] = useState<keyof typeof issueTypes>('文字难以辨认')
  const [adjust, setAdjust] = useState(adjustmentDefaults)
  const [recolor, setRecolor] = useState(false)
  const [replaceWith, setReplaceWith] = useState('#286247')
  const [tolerance, setTolerance] = useState(28)
  const [tab, setTab] = useState<'check' | 'adjust' | 'report'>('check')
  const [exporting, setExporting] = useState(false)
  const start = useRef<number[] | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const resultCanvas = useRef<HTMLCanvasElement | null>(null)
  const ratio = contrastRatio(foreground, background)
  const suggestions = [...new Set([
    ...(ratio < 4.5 ? ['提高前景与背景的亮度差，以通过普通文字 AA。'] : []),
    ...marks.map(mark => issueTypes[mark.type as keyof typeof issueTypes]),
  ])]

  useEffect(() => {
    if (!source) return
    let active = true
    setOriginal(undefined)
    setProcessed('')
    setMarks([])
    setArea(undefined)
    setSample('')
    setTool('')
    setAdjust(adjustmentDefaults)
    setRecolor(false)
    setZoom(1)
    const image = new window.Image()
    image.onload = () => {
      if (!active) return
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      setOriginal(canvas)
    }
    image.onerror = () => { if (active) notice('无法读取图片') }
    image.src = source.url
    return () => { active = false }
  }, [source, notice])

  useEffect(() => {
    if (!original) return
    const frame = requestAnimationFrame(() => {
      const canvas = resultCanvas.current ?? document.createElement('canvas')
      resultCanvas.current = canvas
      const { width, height } = original
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      const pixels = original.getContext('2d')!.getImageData(0, 0, width, height)
      const from = toRgb(sample || foreground)
      const to = toRgb(replaceWith)
      const brightness = adjust.brightness / 100
      const saturation = adjust.saturation / 100
      const contrast = adjust.contrast / 100
      const modifying = recolor || brightness !== 1 || saturation !== 1 || contrast !== 1
      for (let i = 0; i < pixels.data.length; i += 4) {
        let r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2]
        if (modifying) {
          const x = (i / 4 % width) / width
          const y = Math.floor(i / 4 / width) / height
          if (!area || (x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h)) {
            if (recolor && Math.hypot(r - from[0], g - from[1], b - from[2]) <= tolerance) [r, g, b] = to
            const gray = .2126 * r + .7152 * g + .0722 * b
            r = ((gray + (r - gray) * saturation) * brightness - 128) * contrast + 128
            g = ((gray + (g - gray) * saturation) * brightness - 128) * contrast + 128
            b = ((gray + (b - gray) * saturation) * brightness - 128) * contrast + 128
          }
        }
        const result = transformPixel([r, g, b], mode)
        pixels.data[i] = result[0]
        pixels.data[i + 1] = result[1]
        pixels.data[i + 2] = result[2]
      }
      ctx.putImageData(pixels, 0, 0)
      setProcessed(canvas.toDataURL('image/png'))
    })
    return () => cancelAnimationFrame(frame)
  }, [original, mode, adjust, area, recolor, tolerance, sample, foreground, replaceWith])

  function readImage(file?: File) {
    if (!file) return
    if (!/^image\/(?:png|jpeg|webp|gif|avif|bmp)$/.test(file.type)) { notice('请选择 PNG、JPG 或 WebP 等图片'); return }
    const reader = new FileReader()
    reader.onload = () => setSource({ name: file.name, url: String(reader.result) })
    reader.onerror = () => notice('无法读取图片')
    reader.readAsDataURL(file)
  }

  function gesture(e: PointerEvent<HTMLDivElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    return { bounds, point: [e.clientX - bounds.left, e.clientY - bounds.top] }
  }
  function pointerUp(e: PointerEvent<HTMLDivElement>, showingProcessed: boolean) {
    if (!original || !tool) return
    const { bounds, point } = gesture(e)
    if (tool === 'fg' || tool === 'bg') {
      const canvas = showingProcessed ? resultCanvas.current ?? original : original
      const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(point[0] / bounds.width * canvas.width)))
      const y = Math.max(0, Math.min(canvas.height - 1, Math.floor(point[1] / bounds.height * canvas.height)))
      const color = toHex(canvas.getContext('2d')!.getImageData(x, y, 1, 1).data)
      setSample(color)
      if (tool === 'fg') setForeground(color)
      else setBackground(color)
      setTool('')
    } else if (start.current) {
      const rect = normalizedRect(start.current, point, bounds.width, bounds.height)
      start.current = undefined
      setSelection(undefined)
      if (rect.w < .005 || rect.h < .005) return
      if (tool === 'area') setArea(rect)
      else setMarks(items => [...items, { id: crypto.randomUUID(), rect, type: issue }])
      setTool('')
    }
  }

  function renderImage(kind: View) {
    if (!original || !source) return
    return <div className={'lab-image ' + (tool ? 'sampling' : '')} style={{ aspectRatio: original.width + ' / ' + original.height }}
      onPointerDown={e => {
        if (tool !== 'mark' && tool !== 'area') return
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); start.current = gesture(e).point
      }}
      onPointerMove={e => {
        if (!start.current) return
        const { point, bounds } = gesture(e)
        setSelection(normalizedRect(start.current, point, bounds.width, bounds.height))
      }}
      onPointerCancel={() => { start.current = undefined; setSelection(undefined) }}
      onPointerUp={e => {
        const frame = e.currentTarget.getBoundingClientRect()
        pointerUp(e, kind === 'processed' || (kind === 'slider' && (e.clientX - frame.left) / frame.width * 100 > split))
      }}>
      <img alt={kind === 'processed' ? '模拟结果' : '原始图表'} draggable={false} src={kind === 'processed' ? processed || source.url : source.url} />
      {kind === 'slider' && processed && <>
        <img className="comparison-after" alt="" draggable={false} src={processed} style={{ clipPath: 'inset(0 0 0 ' + split + '%)' }} />
        <div className="comparison-divider" style={{ left: split + '%' }}><span><ChevronLeft size={14} /><ChevronRight size={14} /></span></div>
        <input className="comparison-range" aria-label="前后对比分割位置" type="range" min="0" max="100" value={split} disabled={!!tool}
          onPointerUp={e => e.stopPropagation()} onChange={e => setSplit(Number(e.target.value))} />
      </>}
      {marks.map((mark, i) => <span className="visual-mark" key={mark.id} style={rectStyle(mark.rect)}><b>{i + 1}</b></span>)}
      {area && tab === 'adjust' && <span className="visual-mark adjustment-area" style={rectStyle(area)} />}
      {selection && <span className="visual-mark adjustment-area" style={rectStyle(selection)} />}
    </div>
  }

  function exportReport() {
    const simulated = resultCanvas.current
    if (!source || !original || !simulated) return
    setExporting(true)
    const header = 196
    const chartWidth = 692
    const chartHeight = Math.round(original.height * chartWidth / original.width)
    const entries = [...marks.map((mark, i) => (i + 1) + '. ' + mark.type), ...suggestions]
    const canvas = document.createElement('canvas')
    canvas.width = 1480
    canvas.height = header + chartHeight + 76 + entries.length * 26
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#f7f7f4'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#214d39'; ctx.font = 'bold 31px sans-serif'
    ctx.fillText('PaperLens  /  视觉检查报告', 32, 53)
    ctx.fillStyle = '#344139'; ctx.font = '18px sans-serif'
    ctx.fillText(source.name + ' · ' + visionModes[mode], 32, 88, 1400)
    ctx.fillText('对比度 ' + ratio.toFixed(2) + ':1  ·  ' + foreground + ' / ' + background, 32, 116)
    ctx.font = '15px sans-serif'
    ctx.fillText(thresholds.map(([title, value]) => title + ' ' + (ratio >= value ? '通过' : '未通过')).join('    '), 32, 146)
    for (const [i, image] of [original, simulated].entries()) {
      const x = 32 + i * 724
      ctx.fillStyle = '#344139'
      ctx.fillText(i === 0 ? '原图' : '当前模拟与调整结果', x, header - 10)
      ctx.drawImage(image, x, header, chartWidth, chartHeight)
      ctx.lineWidth = 3; ctx.strokeStyle = '#b76538'; ctx.fillStyle = '#b76538'
      marks.forEach(({ rect }, n) => {
        ctx.strokeRect(x + rect.x * chartWidth, header + rect.y * chartHeight, rect.w * chartWidth, rect.h * chartHeight)
        ctx.fillText(String(n + 1), x + rect.x * chartWidth + 4, header + rect.y * chartHeight + 17)
      })
    }
    ctx.fillStyle = '#344139'; ctx.font = '16px sans-serif'
    entries.forEach((entry, i) => ctx.fillText(entry, 32, header + chartHeight + 30 + i * 26, 1400))
    canvas.toBlob(blob => {
      setExporting(false)
      if (!blob) { notice('无法导出报告'); return }
      const report = { id: crypto.randomUUID(), name: source.name, date: Date.now(), ratio, mode: visionModes[mode], png: blob }
      saveReport(report)
      downloadBlob(blob, 'PaperLens-ContrastCraft-' + Date.now() + '.png')
      notice('已下载 PNG，并保存到当前论文')
    })
  }

  return <section className="module-grid visual-module">
    <div className="studio-main">
      <header className="studio-head"><div className="eyebrow"><Eye size={15} /> CONTRASTCRAFT</div>
        <div className="studio-heading-row"><div><h1>视觉实验室</h1><p>在同一张图上检查颜色辨识度与文字对比度。</p></div>
          <div className="cluster">
            {source?.figure && <button className="btn" onClick={onRead}><ArrowLeft size={15} /> 返回论文</button>}
            <button className="btn primary" onClick={() => input.current?.click()}><Upload size={15} /> 上传图片</button>
            <input type="file" hidden ref={input} accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp"
              onChange={e => { readImage(e.target.files?.[0]); e.target.value = '' }} />
          </div>
        </div>
      </header>
      <div className="studio-toolbar">
        <div className="cluster view-selector">{Object.entries(viewLabels).map(([key, label]) =>
          <button key={key} className={'btn small ' + (view === key ? 'is-on' : '')} onClick={() => setView(key as View)}>{key === 'split' && <Columns2 size={14} />}{label}</button>)}</div>
        <div className="spacer" />
        <IconButton label="缩小图像" onClick={() => setZoom(Math.max(.65, zoom - .15))}><Minus /></IconButton>
        <button className="zoom-value mono" onClick={() => setZoom(1)} title="重置缩放">{Math.round(zoom * 100)}%</button>
        <IconButton label="放大图像" onClick={() => setZoom(Math.min(2.5, zoom + .15))}><Plus /></IconButton>
      </div>
      {!!tool && <div className="draw-banner"><Focus size={15} /><span>{tool === 'fg' || tool === 'bg' ? '点击图像像素取样' : tool === 'mark' ? '拖动鼠标，标记问题区域' : '拖动鼠标，限定配色调整区域'}</span>
        <button className="link-btn" onClick={() => setTool('')}>取消</button></div>}
      <div className="visual-stage" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); e.stopPropagation(); readImage(e.dataTransfer.files[0]) }}>
        {source && original ? <div className="visual-frame" style={{
          width: 'min(' + zoom * 100 + '%, calc(max(240px, 100dvh - 345px) * ' +
            original.width / original.height * zoom * (view === 'split' ? 2 : 1) + '))',
        }}>
          <div className="comparison-labels"><span><span className="status-dot" /> {view === 'processed' ? visionModes[mode] : '原始图像'}</span>
            {(view === 'split' || view === 'slider') && <span>{visionModes[mode]} <span className="status-dot amber" /></span>}</div>
          <div className={'image-comparison ' + (view === 'split' ? 'split' : '')}>
            {view === 'split' ? <>{renderImage('original')}{renderImage('processed')}</> : renderImage(view)}
          </div>
          <div className="image-meta"><Image size={14} /><b>{source.name}</b><span className="spacer" /><span className="mono">{original.width} × {original.height} px</span></div>
        </div> : <Empty icon={<Image />} title={source ? '正在读取图像' : '选择一张图表开始分析'}>
          {!source && <><p>导入论文图表，或拖入 PNG、JPG、WebP 图像。</p>
            <div className="cluster">{availableFigure && <button className="btn primary" onClick={openFigure}><ScanLine size={15} /> 使用论文图表</button>}
              <button className="btn" onClick={() => input.current?.click()}><Upload size={15} /> 上传图片</button></div></>}
        </Empty>}
      </div>
      <footer className="reader-status"><span className="status-dot" /><span>模拟用于辅助设计。实际色觉体验因人而异。</span></footer>
    </div>
    <aside className="inspector visual-inspector">
      <div className="inspector-heading"><span className="section-icon"><SlidersHorizontal size={17} /></span><h2>分析工具</h2></div>
      <div className="inspector-tabs">
        <button className={tab === 'check' ? 'active' : ''} onClick={() => setTab('check')}>检查</button>
        <button className={tab === 'adjust' ? 'active' : ''} onClick={() => setTab('adjust')}>调整</button>
        <button className={tab === 'report' ? 'active' : ''} onClick={() => setTab('report')}>记录 <sup>{reports.length || ''}</sup></button>
      </div>
      <div className="inspector-scroll inspector-body">
        {tab === 'check' && <>
          <h3 className="eyebrow">色觉模拟</h3>
          <select aria-label="色觉模拟模式" className="field-select" value={mode} onChange={e => setMode(e.target.value as Vision)}>
            {Object.entries(visionModes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <section className="inspector-section">
            <div className="section-row"><h3 className="eyebrow">色彩对比度</h3><span className="quiet-pill">WCAG 2.2</span></div>
            <div className="contrast-colors">
              {([['fg', '前景色', foreground, setForeground], ['bg', '背景色', background, setBackground]] as const).map(([key, label, color, change]) =>
                <div className="color-control" key={key}><label><input type="color" aria-label={label} value={color} onChange={e => change(e.target.value)} />
                  <span>{label}<b>{color.toUpperCase()}</b></span></label>
                  <IconButton label={'取样' + label} className={tool === key ? 'is-on' : ''} disabled={!original}
                    onClick={() => setTool(tool === key ? '' : key)}><Pipette /></IconButton></div>)}
            </div>
            {sample && <div className="sample-value"><Pipette size={13} /> <b>{sample.toUpperCase()}</b> {rgb(sample)}</div>}
            <div className="contrast-result">
              <span className="ratio">{ratio.toFixed(2)}<small>:1</small></span><span className="contrast-aa" style={{ background, color: foreground }}>Aa</span>
            </div>
            <div className="thresholds">{thresholds.map(([label, threshold]) =>
              <div key={label}><span>{label}</span><small className="mono">{threshold}:1</small>
                <span className={'check-result ' + (ratio >= threshold ? 'pass' : 'fail')}>{ratio >= threshold ? <Check size={12} /> : <X size={12} />}{ratio >= threshold ? '通过' : '未达标'}</span></div>)}</div>
            <p className="muted small-note">结果对应此颜色对。截图取样仅代表所选像素。</p>
          </section>
          <section className="inspector-section"><h3 className="eyebrow">问题标记</h3>
            <div className="cluster"><select aria-label="标记类型" className="field-select" value={issue} onChange={e => setIssue(e.target.value as keyof typeof issueTypes)}>
              {Object.keys(issueTypes).map(key => <option key={key}>{key}</option>)}</select>
              <IconButton label="框选问题区域" className={tool === 'mark' ? 'is-on' : ''} disabled={!original} onClick={() => setTool(tool === 'mark' ? '' : 'mark')}><ScanLine /></IconButton></div>
            {marks.map((mark, i) => <div className="index-row" key={mark.id}><span className="index-number">{i + 1}</span><b>{mark.type}</b>
              <IconButton label={'删除标记 ' + (i + 1)} onClick={() => setMarks(items => items.filter(item => item.id !== mark.id))}><X /></IconButton></div>)}
          </section>
        </>}
        {tab === 'adjust' && <>
          <div className="section-row"><h3 className="eyebrow">图像调整</h3><IconButton label="重置配色" onClick={() => { setAdjust(adjustmentDefaults); setArea(undefined); setRecolor(false) }}><RotateCcw /></IconButton></div>
          {([['brightness', '亮度'], ['saturation', '饱和度'], ['contrast', '对比度']] as const).map(([key, label]) =>
            <label className="range-field" key={key}><span>{label}<b>{adjust[key]}%</b></span>
              <input aria-label={label} type="range" min={key === 'saturation' ? 0 : 50} max="175" value={adjust[key]} onChange={e => setAdjust({ ...adjust, [key]: Number(e.target.value) })} /></label>)}
          <section className="inspector-section"><h3 className="eyebrow">局部区域</h3>
            <div className="cluster wrap"><button className="btn" disabled={!original} onClick={() => setTool(tool === 'area' ? '' : 'area')}><ScanLine size={15} /> {area ? '重选区域' : '框选区域'}</button>
              {area && <button className="link-btn" onClick={() => setArea(undefined)}>应用到全图</button>}</div>
          </section>
          <section className="inspector-section"><label className="checkbox-label"><input type="checkbox" checked={recolor} onChange={e => setRecolor(e.target.checked)} /> 替换相近颜色</label>
            {recolor && <><div className="contrast-colors">
              <div className="color-control"><label><input type="color" aria-label="原颜色" value={sample || foreground} onChange={e => setSample(e.target.value)} /><span>原颜色<b>{sample || foreground}</b></span></label></div>
              <div className="color-control"><label><input type="color" aria-label="替换颜色" value={replaceWith} onChange={e => setReplaceWith(e.target.value)} /><span>替换为<b>{replaceWith}</b></span></label></div>
            </div><label className="range-field"><span>颜色容差<b>{tolerance}</b></span><input type="range" min="0" max="160" value={tolerance} onChange={e => setTolerance(Number(e.target.value))} /></label></>}
          </section>
        </>}
        {tab === 'report' && <>
          <h3 className="eyebrow">本论文的检查记录</h3>
          {!reports.length && <Empty icon={<Download />} title="暂无检查报告"><p>导出后可在这里再次下载 PNG。</p></Empty>}
          {reports.slice().reverse().map(report => <article className="note-card" key={report.id}>
            <div className="section-row"><b>{report.name}</b><IconButton label={'下载报告 ' + report.name} onClick={() => downloadBlob(report.png, 'PaperLens-' + report.date + '.png')}><Download /></IconButton></div>
            <p>{report.mode} · {report.ratio.toFixed(2)}:1 · {new Date(report.date).toLocaleDateString('zh-CN')}</p>
          </article>)}
        </>}
        {suggestions.length > 0 && tab !== 'report' && <section className="inspector-section"><h3 className="eyebrow">改进建议</h3>
          {suggestions.map(text => <p className="suggestion" key={text}><ArrowRight size={13} />{text}</p>)}</section>}
      </div>
      <div className="inspector-bottom"><button className="btn primary wide" disabled={!original || !processed || exporting} onClick={exportReport}><Download size={15} /> {exporting ? '正在生成…' : '导出 PNG 报告'}</button></div>
    </aside>
  </section>
}
