import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { useLab } from '../state/labStore'
import { downloadCanvasPng } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'

export function KerningLab() {
  const { activePalette, notify } = useLab()
  const [text, setText] = useState('有些日子当时并未留意\n散场了才觉可惜')
  const [direction, setDirection] = useState<'horizontal' | 'vertical'>('vertical')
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
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const applyPalette = () => {
    setColors([activePalette.colors[0], activePalette.colors[4], activePalette.colors[3]])
    notify('已同步当前配色')
  }

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const W = 1200, H = 1600
    c.width = W
    c.height = H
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

    ctx.fillStyle = ink
    ctx.font = `400 ${fontSize * 1.4}px ${family}`
    const lines = text.split('\n').filter(Boolean)
    const step = fontSize * 1.4 * leading

    if (direction === 'vertical') {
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
      ctx.fillRect(140, 210, 4, 140)
    } else {
      let y = 420
      lines.forEach(line => {
        let x = 128
        for (const ch of [...line]) {
          ctx.fillText(ch, x, y)
          x += ctx.measureText(ch).width + tracking
        }
        y += step
      })
      ctx.fillStyle = accent
      ctx.fillRect(128, 300, 120, 4)
    }

    ctx.fillStyle = `${ink}99`
    ctx.font = '400 20px "DM", sans-serif'
    ctx.fillText(`YUYE LAB · 02 字间   ${fontSize}px / LS ${tracking} / LH ${leading}`, 96, H - 56)
  }, [text, direction, font, fontSize, tracking, leading, showMarginGrid, colors])

  return (
    <StudioShell id="kerning">
      <div className="studio-stage">
        <div className="canvas-frame" style={{ maxWidth: 460 }}>
          <canvas ref={canvasRef} />
        </div>
      </div>

      <aside className="studio-rail">
        <PaletteSyncBar onApply={applyPalette} />
        <div className="ctrl-group">
          <label className="ctrl-label">排版文字</label>
          <textarea className="ctrl-textarea" value={text} onChange={e => setText(e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">排版方向</label>
          <div className="seg-row">
            <button type="button" className={`seg-btn${direction === 'vertical' ? ' is-active' : ''}`} onClick={() => setDirection('vertical')}>
              竖排
            </button>
            <button type="button" className={`seg-btn${direction === 'horizontal' ? ' is-active' : ''}`} onClick={() => setDirection('horizontal')}>
              横排
            </button>
          </div>
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">字体</label>
          <div className="seg-row">
            {([['serif', '宋体'], ['sans', '黑体'], ['mono', '等宽']] as const).map(([k, l]) => (
              <button key={k} type="button" className={`seg-btn${font === k ? ' is-active' : ''}`} onClick={() => setFont(k)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">字号 <output className="mono">{fontSize}px</output></label>
          <input type="range" className="ctrl-range" min={26} max={92} value={fontSize} onChange={e => setFontSize(+e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">字距 <output className="mono">{tracking}px</output></label>
          <input type="range" className="ctrl-range" min={0} max={48} value={tracking} onChange={e => setTracking(+e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">行距 <output className="mono">{leading.toFixed(2)}</output></label>
          <input type="range" className="ctrl-range" min={1.1} max={2.6} step={0.05} value={leading} onChange={e => setLeading(+e.target.value)} />
        </div>
        <button type="button" className={`lab-btn${showMarginGrid ? ' is-active' : ''}`} onClick={() => setShowMarginGrid(v => !v)}>
          {showMarginGrid ? '隐藏辅助网格' : '显示辅助网格'}
        </button>
        <button
          type="button"
          className="lab-btn is-primary"
          onClick={() => {
            if (canvasRef.current) {
              downloadCanvasPng(canvasRef.current, 'yuye-kerning-poster.png')
              notify('已导出高清排版海报')
            }
          }}
        >
          <Download className="icon" style={{ width: 15, height: 15 }} />
          导出 1200×1600 PNG
        </button>
      </aside>
    </StudioShell>
  )
}
