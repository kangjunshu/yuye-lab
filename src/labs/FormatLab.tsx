import { useMemo, useRef, useState } from 'react'
import { Copy, Download, Upload } from 'lucide-react'
import { useLab } from '../state/labStore'
import { downloadCanvasPng } from '../utils/export'
import { StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'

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
  const hourStr = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`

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
      ctx.fillRect(10, 230, 82, 30)
      ctx.fillStyle = '#fff'
      ctx.font = '15px monospace'
      ctx.fillText(`${t.toFixed(1)}s`, 18, 250)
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
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = '400 26px "DM", sans-serif'
    ctx.fillText(`SOLAR SPECTRUM · ${hourStr}`, 72, 1510)
    downloadCanvasPng(c, 'yuye-spectrum.png')
    notify('已导出光谱海报 PNG')
  }

  return (
    <StudioShell
      id="format"
      variant={tab === 'scale' ? 'wide' : 'atelier'}
      controlsTitle={tab === 'spectrum' ? '昼夜时刻' : '视频抽帧'}
      tabs={[
        { id: 'spectrum', label: '昼夜光谱' },
        { id: 'scale', label: '尺度与栅格' },
        { id: 'frames', label: '帧间抽帧' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as typeof tab)}
      controls={
        tab === 'spectrum' ? (
          <>
            <Slider label="时刻" value={hour} min={0} max={23.9} step={0.1} formatValue={() => hourStr} onChange={setHour} />
            <div className="seg-row">
              {([[5.5, '破晓'], [11, '正午'], [17.5, '暮色'], [22.5, '深夜']] as const).map(([h, l]) => (
                <button key={l} type="button" className="seg-btn" onClick={() => setHour(h)}>{l}</button>
              ))}
            </div>
            <button type="button" className="lab-btn" onClick={() => { void navigator.clipboard?.writeText(`background: ${gradCss};`); notify('已复制渐变 CSS') }}>
              <Copy className="icon" style={{ width: 16, height: 16 }} />
              复制 CSS
            </button>
            <button type="button" className="lab-btn is-primary" onClick={exportSpectrum}>
              <Download className="icon" style={{ width: 16, height: 16 }} />
              导出海报 PNG
            </button>
          </>
        ) : tab === 'frames' ? (
          <>
            <label className="file-label">
              <Upload className="icon" style={{ width: 16, height: 16 }} />
              选择本地视频
              <input type="file" accept="video/*" onChange={e => { const f = e.target.files?.[0]; if (f) void extractVideoFrames(f) }} />
            </label>
            <p style={{ fontSize: 15, color: 'var(--ink-secondary)', lineHeight: 1.75 }}>
              {frameStatus}。视频完全在本地浏览器解码，不会上传至任何服务器。
            </p>
          </>
        ) : undefined
      }
      guide={<p>「昼夜光谱」根据 24 小时天色变化生成渐变海报并复制 CSS；「尺度与栅格」直观对比 ISO 纸张与电影画幅；「帧间抽帧」可从本地视频均匀截取 6 张分镜画面。</p>}
    >
      {tab === 'spectrum' && (
        <div className="studio-stage is-neutral">
          <div style={{ width: '100%', maxWidth: 480, aspectRatio: '3/4', background: gradCss, position: 'relative', boxShadow: 'var(--shadow-soft)' }}>
            <span className="num" style={{ position: 'absolute', left: 26, bottom: 24, color: '#fff', fontSize: 16, textShadow: '0 1px 6px rgba(0,0,0,0.32)' }}>
              {hourStr}
            </span>
          </div>
          <canvas ref={sheetRef} hidden />
        </div>
      )}

      {tab === 'scale' && (
        <div style={{ padding: '32px 0', display: 'flex', flexDirection: 'column', gap: 56 }}>
          <div>
            <h2 style={{ fontSize: 'var(--text-module)', fontWeight: 500, marginBottom: 24 }}>ISO 纸张等比对比</h2>
            <div style={{ display: 'flex', gap: 24, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              {PAPER_FORMATS.map(p => (
                <div key={p.name} style={{ width: p.w * 0.62, height: p.h * 0.62, background: 'var(--surface)', border: '1px solid var(--ink)', padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <strong className="num" style={{ fontSize: 16 }}>{p.name}</strong>
                  <span className="num" style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{p.w}×{p.h}mm</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 style={{ fontSize: 'var(--text-module)', fontWeight: 500, marginBottom: 24 }}>电影画幅比例</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
              {CINEMA_RATIOS.map(c => (
                <div key={c.name} style={{ width: '100%', aspectRatio: String(c.r), border: '1.5px solid var(--ink)', background: 'var(--surface)', display: 'grid', placeItems: 'center', fontSize: 15, color: 'var(--ink-secondary)' }}>
                  {c.name}
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: 32 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24, alignItems: 'end', marginBottom: 28 }}>
              <Slider label="列数" value={cols} min={4} max={16} onChange={setCols} />
              <Slider label="列间距" value={gutter} min={0} max={40} formatValue={v => `${v}px`} onChange={setGutter} />
              <button type="button" className="lab-btn" style={{ width: 'fit-content' }} onClick={() => { void navigator.clipboard?.writeText(`display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: ${gutter}px;`); notify('已复制网格 CSS') }}>
                <Copy className="icon" style={{ width: 16, height: 16 }} />
                复制 Grid CSS
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: gutter, height: 128 }}>
              {Array.from({ length: cols }, (_, i) => (
                <div key={i} style={{ background: 'var(--brand-soft)', border: '1px solid var(--brand)' }} />
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'frames' && (
        <div className="studio-stage is-stretch">
          {frames.length === 0 ? (
            <div style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '64px 24px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 16 }}>
              {frameStatus}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              {frames.map((src, i) => (
                <img key={i} src={src} alt={`帧 ${i + 1}`} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />
              ))}
            </div>
          )}
        </div>
      )}
    </StudioShell>
  )
}
