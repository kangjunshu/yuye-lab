import { useEffect, useRef, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { useLab } from '../state/labStore'
import { downloadCanvasPng, downloadSvgString } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'
import { Switch } from '../components/ui/Switch'
import { Collapsible } from '../components/ui/Collapsible'

type PosterLayout = 'vertical' | 'swiss' | 'catalog' | 'display'

const SCALE_RATIOS = [
  { id: 1.125, label: '1.125 · Major Second' },
  { id: 1.2, label: '1.200 · Minor Third' },
  { id: 1.25, label: '1.250 · Major Third' },
  { id: 1.333, label: '1.333 · Perfect Fourth' },
  { id: 1.414, label: '1.414 · √2 Paper' },
  { id: 1.618, label: '1.618 · Golden' },
]

const STEPS: [string, number][] = [
  ['xs', -2],
  ['sm', -1],
  ['base', 0],
  ['lg', 1],
  ['xl', 2],
  ['2xl', 3],
  ['3xl', 4],
  ['4xl', 5],
]

export function KerningLab() {
  const { activePalette, notify } = useLab()
  const [tab, setTab] = useState<'poster' | 'scale'>('poster')
  const [text, setText] = useState('有些日子当时并未留意\n散场了才觉可惜')
  const [layout, setLayout] = useState<PosterLayout>('vertical')
  const [font, setFont] = useState<'serif' | 'sans' | 'mono'>('serif')
  const [fontSize, setFontSize] = useState(56)
  const [tracking, setTracking] = useState(14)
  const [leading, setLeading] = useState(1.75)
  const [showMarginGrid, setShowMarginGrid] = useState(true)
  const [colors, setColors] = useState<[string, string, string]>([
    activePalette.colors[0],
    activePalette.colors[4],
    activePalette.colors[3],
  ])

  // Modular type scale calculator
  const [baseSize, setBaseSize] = useState(16)
  const [ratio, setRatio] = useState(1.25)
  const [sampleText, setSampleText] = useState('白纸之上，字距决定呼吸。 Type Scale')

  const canvasRef = useRef<HTMLCanvasElement>(null)

  const applyPalette = () => {
    setColors([activePalette.colors[0], activePalette.colors[4], activePalette.colors[3]])
    notify('已同步当前配色')
  }

  useEffect(() => {
    if (tab !== 'poster') return
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const W = 1200, H = 1600
    c.width = W; c.height = H
    const [bg, ink, accent] = colors
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    if (showMarginGrid) {
      ctx.strokeStyle = `${ink}14`
      ctx.lineWidth = 1
      for (let i = 0; i <= 6; i++) {
        const x = 96 + i * ((W - 192) / 6)
        ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x, H - 96); ctx.stroke()
      }
      for (let i = 0; i <= 8; i++) {
        const y = 96 + i * ((H - 192) / 8)
        ctx.beginPath(); ctx.moveTo(96, y); ctx.lineTo(W - 96, y); ctx.stroke()
      }
    }

    const family =
      font === 'serif'
        ? '"Songti SC", "STSong", Georgia, serif'
        : font === 'mono'
        ? 'ui-monospace, Menlo, monospace'
        : '"IBM Plex Sans", "Yuye Text SC", sans-serif'

    const lines = text.split('\n').filter(Boolean)
    ctx.fillStyle = ink

    if (layout === 'vertical') {
      ctx.font = `400 ${fontSize * 1.4}px ${family}`
      const step = fontSize * 1.4 * leading
      const startX = W - 210
      lines.forEach((line, li) => {
        const x = startX - li * step
        let y = 210
        for (const ch of [...line]) {
          ctx.fillText(ch, x, y)
          y += fontSize * 1.4 + tracking
        }
      })
      ctx.fillStyle = accent
      ctx.fillRect(140, 210, 4, 150)
    } else if (layout === 'swiss') {
      ctx.fillStyle = accent
      ctx.fillRect(96, 96, W - 192, 16)
      ctx.fillStyle = ink
      ctx.font = `500 ${fontSize * 1.25}px ${family}`
      let y = 320
      lines.forEach(line => {
        let x = 96
        for (const ch of [...line]) {
          ctx.fillText(ch, x, y)
          x += ctx.measureText(ch).width + tracking
        }
        y += fontSize * 1.25 * leading
      })
      ctx.fillStyle = `${ink}99`
      ctx.font = '400 26px "DM", sans-serif'
      ctx.fillText('SWISS GRID / YUYE TYPE SPECIMEN', 96, H - 140)
    } else if (layout === 'catalog') {
      ctx.fillStyle = ink
      ctx.font = '400 26px "DM", sans-serif'
      ctx.fillText('EXHIBITION NO. 02', 96, 156)
      ctx.strokeStyle = ink
      ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(96, 184); ctx.lineTo(W - 96, 184); ctx.stroke()
      ctx.font = `400 ${fontSize * 1.15}px ${family}`
      let y = 520
      lines.forEach((line, i) => {
        ctx.fillStyle = i === 0 ? ink : `${ink}CC`
        ctx.fillText(line, 96, y)
        y += fontSize * 1.15 * leading
      })
      ctx.fillStyle = accent
      ctx.beginPath(); ctx.arc(W - 180, 1260, 88, 0, Math.PI * 2); ctx.fill()
    } else {
      ctx.fillStyle = ink
      const big = Math.max(fontSize * 2.1, 140)
      ctx.font = `500 ${big}px ${family}`
      const first = [...(lines[0] || '間')][0]
      ctx.fillText(first, 96, 460)
      ctx.font = `400 ${fontSize * 0.92}px ${family}`
      let y = 940
      lines.forEach(line => {
        ctx.fillText(line, 96, y)
        y += fontSize * 0.92 * leading
      })
      ctx.fillStyle = accent
      ctx.fillRect(96, 860, 180, 6)
    }

    ctx.fillStyle = `${ink}99`
    ctx.font = '400 22px "DM", sans-serif'
    ctx.fillText(`YUYE LAB · 02 字间   ${layout.toUpperCase()} · ${fontSize}px / LS ${tracking} / LH ${leading}`, 96, H - 56)
  }, [tab, text, layout, font, fontSize, tracking, leading, showMarginGrid, colors])

  const exportPoster = () => {
    if (canvasRef.current) {
      downloadCanvasPng(canvasRef.current, 'yuye-kerning-poster.png')
      notify('已导出高清排版海报')
    }
  }

  const exportSvg = () => {
    const [bg, ink, accent] = colors
    const lines = text.split('\n').filter(Boolean)
    const tspans = lines
      .map((l, i) => `<text x="120" y="${360 + i * fontSize * leading * 1.3}" font-size="${fontSize * 1.2}" letter-spacing="${tracking}" fill="${ink}" font-family="serif">${l.replace(/[<>&]/g, '')}</text>`)
      .join('\n')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600"><rect width="1200" height="1600" fill="${bg}"/><rect x="120" y="210" width="120" height="6" fill="${accent}"/>${tspans}</svg>`
    downloadSvgString(svg, 'yuye-kerning-vector.svg')
    notify('已导出矢量 SVG')
  }

  const copyClampCss = () => {
    const vars = STEPS.map(([name, exp]) => {
      const maxPx = baseSize * Math.pow(ratio, exp)
      const minPx = Math.max(12, maxPx * (exp > 0 ? 0.78 : 0.94))
      return `  --text-${name}: clamp(${(minPx / 16).toFixed(3)}rem, ${(minPx * 0.65).toFixed(2)}px + ${(exp * 0.45 + 0.5).toFixed(2)}vw, ${(maxPx / 16).toFixed(3)}rem); /* ${maxPx.toFixed(1)}px */`
    }).join('\n')
    void navigator.clipboard?.writeText(`:root {\n${vars}\n}`)
    notify('已复制响应式 clamp() 字阶变量')
  }

  return (
    <StudioShell
      id="kerning"
      variant={tab === 'scale' ? 'wide' : 'atelier'}
      tabs={[
        { id: 'poster', label: '海报排版' },
        { id: 'scale', label: '字阶计算器' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as 'poster' | 'scale')}
      mobilePrimaryAction={
        tab === 'poster' ? (
          <button type="button" className="lab-btn" onClick={exportPoster}>
            <Download className="icon" style={{ width: 16, height: 16 }} />
            导出海报
          </button>
        ) : (
          <button type="button" className="lab-btn" onClick={copyClampCss}>
            <Copy className="icon" style={{ width: 16, height: 16 }} />
            复制 CSS
          </button>
        )
      }
      controls={
        tab === 'poster' ? (
          <>
            <PaletteSyncBar onApply={applyPalette} />
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="kern-text">排版文字</label>
              <textarea id="kern-text" className="ctrl-textarea" value={text} onChange={e => setText(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <span className="ctrl-label">海报版式</span>
              <div className="seg-row">
                {([
                  ['vertical', '竖排诗笺'],
                  ['swiss', '瑞士网格'],
                  ['catalog', '展览目录'],
                  ['display', '封面大字'],
                ] as const).map(([k, l]) => (
                  <button key={k} type="button" className={`seg-btn${layout === k ? ' is-active' : ''}`} onClick={() => setLayout(k)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="ctrl-group">
              <span className="ctrl-label">字体气质</span>
              <div className="seg-row">
                {([['serif', '宋体'], ['sans', '黑体'], ['mono', '等宽']] as const).map(([k, l]) => (
                  <button key={k} type="button" className={`seg-btn${font === k ? ' is-active' : ''}`} onClick={() => setFont(k)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <Slider label="字号" value={fontSize} min={26} max={92} formatValue={v => `${v}px`} onChange={setFontSize} />
            <Collapsible title="字距、行距与网格" defaultOpen>
              <Slider label="字距" value={tracking} min={0} max={48} formatValue={v => `${v}px`} onChange={setTracking} />
              <Slider label="行距" value={leading} min={1.1} max={2.6} step={0.05} formatValue={v => v.toFixed(2)} onChange={setLeading} />
              <Switch label="显示印刷辅助网格" checked={showMarginGrid} onCheckedChange={setShowMarginGrid} />
            </Collapsible>
            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={exportPoster}>
                <Download className="icon" style={{ width: 16, height: 16 }} />
                导出 PNG
              </button>
              <button type="button" className="lab-btn" onClick={exportSvg}>
                导出 SVG
              </button>
            </div>
          </>
        ) : undefined
      }
      guide={<p>新增 4 种海报版式（竖排诗笺 / 瑞士网格 / 展览目录 / 封面大字）与矢量 SVG 导出；切换到「字阶计算器」可按经典模数比预览 <code>xs → 4xl</code> 字阶并一键复制响应式 <code>clamp()</code> CSS 变量。</p>}
    >
      {tab === 'poster' ? (
        <div className="studio-stage is-neutral">
          <div className="canvas-frame" style={{ maxWidth: 500, boxShadow: 'var(--shadow-soft)' }}>
            <canvas ref={canvasRef} />
          </div>
        </div>
      ) : (
        <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, alignItems: 'end' }}>
            <Slider label="基准字号 (base)" value={baseSize} min={14} max={22} formatValue={v => `${v}px`} onChange={setBaseSize} />
            <div className="ctrl-group">
              <span className="ctrl-label">模数比例</span>
              <select className="ctrl-select" value={ratio} onChange={e => setRatio(Number(e.target.value))}>
                {SCALE_RATIOS.map(r => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="ts-sample">预览文案</label>
              <input id="ts-sample" className="ctrl-input" value={sampleText} onChange={e => setSampleText(e.target.value)} />
            </div>
            <button type="button" className="lab-btn is-primary" onClick={copyClampCss}>
              <Copy className="icon" style={{ width: 16, height: 16 }} />
              复制 clamp() CSS
            </button>
          </div>

          <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: '8px 26px', display: 'flex', flexDirection: 'column' }}>
            {[...STEPS].reverse().map(([name, exp]) => {
              const px = baseSize * Math.pow(ratio, exp)
              const rem = px / 16
              return (
                <div key={name} style={{ display: 'grid', gridTemplateColumns: '140px minmax(0, 1fr)', gap: 20, padding: '18px 0', borderBottom: '1px solid var(--line)', alignItems: 'baseline' }}>
                  <div className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>
                    <strong style={{ color: 'var(--blue)' }}>{name}</strong> · {px.toFixed(1)}px
                    <div>{rem.toFixed(3)}rem</div>
                  </div>
                  <div style={{ fontSize: Math.min(84, px), lineHeight: 1.25, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {sampleText}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </StudioShell>
  )
}
