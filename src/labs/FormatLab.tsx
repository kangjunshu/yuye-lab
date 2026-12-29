import { useMemo, useRef, useState } from 'react'
import { Copy, Download, Upload } from 'lucide-react'
import { useLab } from '../state/labStore'
import { downloadCanvasPng } from '../utils/export'
import { StudioShell } from '../components/StudioShell'

const PAPER_FORMATS = [
  { name: 'A3', w: 297, h: 420 },
  { name: 'A4', w: 210, h: 297 },
  { name: 'A5', w: 148, h: 210 },
  { name: 'A6', w: 105, h: 148 },
]

const CINEMA_RATIOS = [
  { name: '2.39:1 宽银幕', r: 2.39 },
  { name: '1.85:1 院线', r: 1.85 },
  { name: '16:9 电视', r: 16 / 9 },
  { name: '4:3 胶片', r: 4 / 3 },
]

function solarGradient(hour: number): [string, string, string] {
  if (hour < 5) return ['#0E1624', '#1C2B40', '#2E3B52']
  if (hour < 8) return ['#3A5173', '#9EAAB8', '#E9C5A8']
  if (hour < 12) return ['#5F8BB5', '#B9CFE0', '#F3F1EA']
  if (hour < 16) return ['#4F7EA8', '#98BCD6', '#EBEBE6']
  if (hour < 19) return ['#2B4A6D', '#B8846D', '#F2D5B3']
  return ['#152133', '#2E3B52', '#525E70']
}

export function FormatLab() {
  const { notify } = useLab()
  const [tab, setTab] = useState<'spectrum' | 'scale' | 'frames'>('spectrum')
  const [hour, setHour] = useState(17.5)
  const [cols, setCols] = useState(12)
  const [gutter, setGutter] = useState(20)
  const [frames, setFrames] = useState<string[]>([])
  const [frameStatus, setFrameStatus] = useState('上传本地视频可自动抽取 6 帧分镜')
  const sheetRef = useRef<HTMLCanvasElement>(null)

  const grad = useMemo(() => solarGradient(hour), [hour])
  const gradCss = `linear-gradient(160deg, ${grad[0]} 0%, ${grad[1]} 52%, ${grad[2]} 100%)`

  const extractVideoFrames = async (file: File) => {
    setFrameStatus('正在抽帧…')
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.src = url
    video.muted = true
    video.playsInline = true
    await new Promise<void>((res, rej) => {
      video.onloadedmetadata = () => res()
      video.onerror = () => rej()
    })
    const out: string[] = []
    const count = 6
    const c = document.createElement('canvas')
    c.width = 480; c.height = 270
    const ctx = c.getContext('2d')!
    for (let i = 0; i < count; i++) {
      const t = (video.duration * (i + 0.5)) / count
      video.currentTime = t
      await new Promise<void>(res => { video.onseeked = () => res() })
      ctx.drawImage(video, 0, 0, c.width, c.height)
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillRect(10, 232, 74, 28)
      ctx.fillStyle = '#fff'
      ctx.font = '13px monospace'
      ctx.fillText(`${t.toFixed(1)}s`, 18, 251)
      out.push(c.toDataURL('image/jpeg', 0.85))
    }
    URL.revokeObjectURL(url)
    setFrames(out)
    setFrameStatus(`已抽取 ${out.length} 帧`)
  }

  const exportSpectrum = () => {
    const c = sheetRef.current || document.createElement('canvas')
    c.width = 1200; c.height = 1600
    const ctx = c.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 900, 1600)
    g.addColorStop(0, grad[0]); g.addColorStop(0.52, grad[1]); g.addColorStop(1, grad[2])
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1200, 1600)
    ctx.fillStyle = 'rgba(255,255,255,0.88)'
    ctx.font = '400 22px "DM", sans-serif'
    ctx.fillText(`SOLAR SPECTRUM · ${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`, 72, 1510)
    downloadCanvasPng(c, 'yuye-spectrum.png')
    notify('已导出光谱海报 PNG')
  }

  return (
    <StudioShell
      id="format"
      fullWidth={tab === 'scale'}
      tabs={[
        { id: 'spectrum', label: '光谱' },
        { id: 'scale', label: '尺度与栅格' },
        { id: 'frames', label: '帧间抽帧' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as typeof tab)}
    >
      {tab === 'spectrum' && (
        <>
          <div className="studio-stage">
            <div style={{ width: '100%', maxWidth: 480, aspectRatio: '3/4', background: gradCss, border: '1px solid var(--rule)', position: 'relative' }}>
              <span className="num" style={{ position: 'absolute', left: 22, bottom: 20, color: '#fff', fontSize: 13, letterSpacing: '0.08em', textShadow: '0 1px 4px rgba(0,0,0,0.28)' }}>
                {String(Math.floor(hour)).padStart(2, '0')}:{String(Math.round((hour % 1) * 60)).padStart(2, '0')}
              </span>
            </div>
            <canvas ref={sheetRef} hidden />
          </div>
          <aside className="studio-rail">
            <div className="ctrl-group">
              <label className="ctrl-label">时刻 <output className="num">{String(Math.floor(hour)).padStart(2, '0')}:{String(Math.round((hour % 1) * 60)).padStart(2, '0')}</output></label>
              <input type="range" className="ctrl-range" min={0} max={23.9} step={0.1} value={hour} onChange={e => setHour(+e.target.value)} />
            </div>
            <div className="seg-row">
              {([[5.5, '破晓'], [11, '正午'], [17.5, '暮色'], [22.5, '深夜']] as const).map(([h, l]) => (
                <button key={l} type="button" className="seg-btn" onClick={() => setHour(h)}>{l}</button>
              ))}
            </div>
            <button type="button" className="lab-btn" onClick={() => { void navigator.clipboard?.writeText(`background: ${gradCss};`); notify('已复制渐变 CSS') }}>
              <Copy className="icon" style={{ width: 14, height: 14 }} />
              复制 CSS
            </button>
            <button type="button" className="lab-btn is-primary" onClick={exportSpectrum}>
              <Download className="icon" style={{ width: 14, height: 14 }} />
              导出海报 PNG
            </button>
          </aside>
        </>
      )}

      {tab === 'scale' && (
        <div style={{ padding: '28px 0', display: 'flex', flexDirection: 'column', gap: 40 }}>
          <div>
            <div className="ctrl-label" style={{ marginBottom: 16 }}>ISO 纸张等比对比</div>
            <div style={{ display: 'flex', gap: 20, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              {PAPER_FORMATS.map(p => (
                <div key={p.name} style={{ width: p.w * 0.56, height: p.h * 0.56, border: '1px solid var(--ink)', background: 'var(--paper-card)', padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <strong className="num" style={{ fontSize: 13 }}>{p.name}</strong>
                  <span className="num" style={{ fontSize: 10.5, color: 'var(--muted)' }}>{p.w}×{p.h}mm</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="ctrl-label" style={{ marginBottom: 16 }}>电影画幅比例</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              {CINEMA_RATIOS.map(c => (
                <div key={c.name} style={{ border: '1px solid var(--rule-strong)', background: 'var(--paper-card)', padding: 14 }}>
                  <div style={{ width: '100%', aspectRatio: String(c.r), border: '1px solid var(--ink)', display: 'grid', placeItems: 'center', fontSize: 12, color: 'var(--muted)' }}>
                    {c.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ border: '1px solid var(--rule)', padding: 24, background: 'var(--paper-card)' }}>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 20 }}>
              <label className="ctrl-label" style={{ gap: 12 }}>列数 <output className="num">{cols}</output>
                <input type="range" className="ctrl-range" style={{ width: 120 }} min={4} max={16} value={cols} onChange={e => setCols(+e.target.value)} />
              </label>
              <label className="ctrl-label" style={{ gap: 12 }}>间距 <output className="num">{gutter}px</output>
                <input type="range" className="ctrl-range" style={{ width: 120 }} min={0} max={40} value={gutter} onChange={e => setGutter(+e.target.value)} />
              </label>
              <button type="button" className="seg-btn" onClick={() => { void navigator.clipboard?.writeText(`display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: ${gutter}px;`); notify('已复制网格 CSS') }}>
                复制 Grid CSS
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: gutter, height: 120 }}>
              {Array.from({ length: cols }, (_, i) => (
                <div key={i} style={{ background: 'var(--brand-soft)', border: '1px solid var(--brand)' }} />
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'frames' && (
        <>
          <div className="studio-stage" style={{ alignItems: 'stretch' }}>
            {frames.length === 0 ? (
              <div style={{ border: '1px dashed var(--rule-strong)', padding: 48, textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>
                {frameStatus}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                {frames.map((src, i) => (
                  <img key={i} src={src} alt={`帧 ${i + 1}`} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', border: '1px solid var(--rule)' }} />
                ))}
              </div>
            )}
          </div>
          <aside className="studio-rail">
            <label className="file-label">
              <Upload className="icon" style={{ width: 15, height: 15 }} />
              选择本地视频
              <input type="file" accept="video/*" onChange={e => { const f = e.target.files?.[0]; if (f) void extractVideoFrames(f) }} />
            </label>
            <div style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.7 }}>
              {frameStatus}。视频完全在本地浏览器解码，不会上传服务器。
            </div>
          </aside>
        </>
      )}
    </StudioShell>
  )
}
