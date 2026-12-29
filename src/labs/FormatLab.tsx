import { useMemo, useRef, useState } from 'react'
import { Copy, Download, Upload } from 'lucide-react'
import { useLab } from '../state/labStore'
import { interpolateOklchColors } from '../utils/color'
import { downloadCanvasPng, downloadSvgString } from '../utils/export'
import { StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'

const PAPER_FORMATS = [
  { name: 'A3', w: 297, h: 420 },
  { name: 'A4', w: 210, h: 297 },
  { name: 'A5', w: 148, h: 210 },
  { name: 'A6', w: 105, h: 148 },
]

const SENSORS = [
  { name: 'Full Frame · S5M2', w: 36, h: 24, crop: '1.0×', color: '#38A5FF' },
  { name: 'APS-C', w: 23.5, h: 15.6, crop: '1.5×', color: '#63D6AD' },
  { name: 'Micro 4/3', w: 17.3, h: 13.0, crop: '2.0×', color: '#F2B166' },
  { name: '1-inch', w: 13.2, h: 8.8, crop: '2.7×', color: '#E0846C' },
  { name: '1/1.3"', w: 9.6, h: 7.2, crop: '3.7×', color: '#A78BFA' },
]

const CINEMA_RATIOS = [
  { name: '2.39:1 宽银幕', r: 2.39 },
  { name: '1.85:1 院线', r: 1.85 },
  { name: '16:9 电视', r: 16 / 9 },
  { name: '4:3 胶片', r: 4 / 3 },
]

const KEYFRAMES: { h: number; c: [string, string, string] }[] = [
  { h: 0, c: ['#070D1A', '#13223D', '#223557'] },
  { h: 5.5, c: ['#2C3F66', '#9D88A3', '#F2B491'] },
  { h: 9.5, c: ['#3B7AB8', '#98C4E6', '#F4F1E8'] },
  { h: 13.5, c: ['#2E6EA8', '#7FB3DC', '#EAF2F8'] },
  { h: 17.8, c: ['#1D3E6A', '#C87858', '#F8D4A6'] },
  { h: 21, c: ['#0D182F', '#1F3052', '#3F4B6E'] },
  { h: 24, c: ['#070D1A', '#13223D', '#223557'] },
]

function solarGradientOklch(hour: number): [string, string, string] {
  const h = Math.max(0, Math.min(24, hour))
  let a = KEYFRAMES[0], b = KEYFRAMES[1]
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].h && h <= KEYFRAMES[i + 1].h) {
      a = KEYFRAMES[i]; b = KEYFRAMES[i + 1]; break
    }
  }
  const t = (h - a.h) / Math.max(0.01, b.h - a.h)
  return [
    interpolateOklchColors([a.c[0], b.c[0]], t),
    interpolateOklchColors([a.c[1], b.c[1]], t),
    interpolateOklchColors([a.c[2], b.c[2]], t),
  ]
}

export function FormatLab() {
  const { notify } = useLab()
  const [tab, setTab] = useState<'spectrum' | 'scale' | 'frames'>('spectrum')
  const [hour, setHour] = useState(17.5)
  const [angle, setAngle] = useState(158)
  const [cols, setCols] = useState(12)
  const [gutter, setGutter] = useState(20)
  // DPI calculator
  const [mmW, setMmW] = useState(210)
  const [mmH, setMmH] = useState(297)
  const [dpi, setDpi] = useState(300)
  // Video frame extractor
  const [frameCount, setFrameCount] = useState(6)
  const [frames, setFrames] = useState<{ src: string; ts: string }[]>([])
  const [videoMeta, setVideoMeta] = useState('')
  const [frameStatus, setFrameStatus] = useState('上传本地视频可自动抽取分镜并拼接联系表')
  const sheetRef = useRef<HTMLCanvasElement>(null)

  const grad = useMemo(() => solarGradientOklch(hour), [hour])
  const gradCss = `linear-gradient(${angle}deg, ${grad[0]} 0%, ${grad[1]} 52%, ${grad[2]} 100%)`
  const hourStr = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`
  const pxW = Math.round((mmW / 25.4) * dpi)
  const pxH = Math.round((mmH / 25.4) * dpi)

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
    setVideoMeta(`${video.videoWidth}×${video.videoHeight} · ${video.duration.toFixed(1)}s`)
    const out: { src: string; ts: string }[] = []
    const c = document.createElement('canvas')
    c.width = 640; c.height = 360
    const ctx = c.getContext('2d')!
    for (let i = 0; i < frameCount; i++) {
      const t = (video.duration * (i + 0.5)) / frameCount
      video.currentTime = t
      await new Promise<void>(res => { video.onseeked = () => res() })
      ctx.drawImage(video, 0, 0, c.width, c.height)
      const ts = `${t.toFixed(1)}s`
      out.push({ src: c.toDataURL('image/jpeg', 0.88), ts })
    }
    URL.revokeObjectURL(url)
    setFrames(out)
    setFrameStatus(`已抽取 ${out.length} 帧`)
  }

  const exportContactSheet = async () => {
    if (!frames.length) return
    const colsN = frames.length <= 4 ? 2 : 3
    const rowsN = Math.ceil(frames.length / colsN)
    const fw = 640, fh = 360, gap = 18, pad = 36, head = 76
    const c = document.createElement('canvas')
    c.width = pad * 2 + colsN * fw + (colsN - 1) * gap
    c.height = pad * 2 + head + rowsN * fh + (rowsN - 1) * gap
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#090C12'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = '#F2F5FA'
    ctx.font = '500 28px "IBM Plex Sans", "Yuye Text SC", sans-serif'
    ctx.fillText(`YUYE LAB · 分镜联系表`, pad, pad + 32)
    ctx.fillStyle = '#8490A4'
    ctx.font = '400 18px "DM", monospace'
    ctx.fillText(videoMeta || `${frames.length} FRAMES`, pad, pad + 58)

    for (let i = 0; i < frames.length; i++) {
      const col = i % colsN, row = Math.floor(i / colsN)
      const x = pad + col * (fw + gap)
      const y = pad + head + row * (fh + gap)
      const im = new Image()
      im.src = frames[i].src
      await im.decode()
      ctx.drawImage(im, x, y, fw, fh)
      ctx.fillStyle = 'rgba(0,0,0,0.65)'
      ctx.fillRect(x + 12, y + fh - 40, 82, 28)
      ctx.fillStyle = '#fff'
      ctx.font = '15px monospace'
      ctx.fillText(frames[i].ts, x + 22, y + fh - 21)
    }
    downloadCanvasPng(c, 'yuye-storyboard-sheet.png')
    notify('已导出分镜联系表 PNG')
  }

  const exportSpectrum = () => {
    const c = sheetRef.current || document.createElement('canvas')
    c.width = 1200; c.height = 1600
    const ctx = c.getContext('2d')!
    const rad = (angle * Math.PI) / 180
    const dx = Math.sin(rad) * 600, dy = -Math.cos(rad) * 800
    const g = ctx.createLinearGradient(600 - dx, 800 - dy, 600 + dx, 800 + dy)
    g.addColorStop(0, grad[0]); g.addColorStop(0.52, grad[1]); g.addColorStop(1, grad[2])
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1200, 1600)
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = '400 26px "DM", sans-serif'
    ctx.fillText(`OKLCH SOLAR SPECTRUM · ${hourStr} · ${angle}°`, 72, 1510)
    downloadCanvasPng(c, 'yuye-spectrum.png')
    notify('已导出光谱海报 PNG')
  }

  const exportSpectrumSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600"><defs><linearGradient id="g" gradientTransform="rotate(${angle})"><stop offset="0%" stop-color="${grad[0]}"/><stop offset="52%" stop-color="${grad[1]}"/><stop offset="100%" stop-color="${grad[2]}"/></linearGradient></defs><rect width="1200" height="1600" fill="url(#g)"/></svg>`
    downloadSvgString(svg, 'yuye-spectrum.svg')
    notify('已导出渐变 SVG')
  }

  return (
    <StudioShell
      id="format"
      variant={tab === 'scale' ? 'wide' : 'atelier'}
      controlsTitle={tab === 'spectrum' ? 'OKLCH 昼夜光谱' : '视频抽帧'}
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
            <Slider label="渐变角度" value={angle} min={0} max={360} formatValue={v => `${v}°`} onChange={setAngle} />
            <div className="seg-row">
              {([[5.5, '破晓'], [11, '正午'], [17.8, '暮色'], [22.5, '深夜']] as const).map(([h, l]) => (
                <button key={l} type="button" className="seg-btn" onClick={() => setHour(h)}>{l}</button>
              ))}
            </div>
            <div className="btn-row">
              <button type="button" className="lab-btn" onClick={() => { void navigator.clipboard?.writeText(`background: ${gradCss};`); notify('已复制渐变 CSS') }}>
                <Copy className="icon" style={{ width: 16, height: 16 }} />
                复制 CSS
              </button>
              <button type="button" className="lab-btn" onClick={() => { void navigator.clipboard?.writeText(`bg-[${gradCss.replace(/\s+/g, '_')}]`); notify('已复制 Tailwind 类名') }}>
                Tailwind
              </button>
            </div>
            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={exportSpectrum}>
                <Download className="icon" style={{ width: 16, height: 16 }} />
                导出 PNG
              </button>
              <button type="button" className="lab-btn" onClick={exportSpectrumSvg}>
                导出 SVG
              </button>
            </div>
          </>
        ) : tab === 'frames' ? (
          <>
            <div className="ctrl-group">
              <span className="ctrl-label">抽取帧数</span>
              <div className="seg-row">
                {[4, 6, 9, 12].map(n => (
                  <button key={n} type="button" className={`seg-btn num${frameCount === n ? ' is-active' : ''}`} onClick={() => setFrameCount(n)}>
                    {n} 帧
                  </button>
                ))}
              </div>
            </div>
            <label className="file-label">
              <Upload className="icon" style={{ width: 16, height: 16 }} />
              选择本地视频
              <input type="file" accept="video/*" onChange={e => { const f = e.target.files?.[0]; if (f) void extractVideoFrames(f) }} />
            </label>
            {frames.length > 0 && (
              <button type="button" className="lab-btn is-primary" onClick={() => void exportContactSheet()}>
                <Download className="icon" style={{ width: 16, height: 16 }} />
                导出分镜联系表 PNG
              </button>
            )}
            <p style={{ fontSize: 14.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
              {frameStatus}{videoMeta ? `（${videoMeta}）` : ''}。视频仅在本地浏览器解码。
            </p>
          </>
        ) : undefined
      }
      guide={<p>「昼夜光谱」采用 <strong>culori</strong> OKLCH 感知均匀插值；「尺度与栅格」内置真实相机传感器画幅对比（Full Frame / APS-C / M4/3 / 1&quot;）与印刷 DPI 换算；「帧间抽帧」可一键生成暗场带时间码的分镜联系表 PNG。</p>}
    >
      {tab === 'spectrum' && (
        <div className="studio-stage is-neutral">
          <div style={{ width: '100%', maxWidth: 480, aspectRatio: '3/4', borderRadius: 12, background: gradCss, position: 'relative', boxShadow: 'var(--shadow-soft)' }}>
            <span className="num" style={{ position: 'absolute', left: 26, bottom: 24, color: '#fff', fontSize: 16, textShadow: '0 1px 6px rgba(0,0,0,0.32)' }}>
              {hourStr} · {angle}°
            </span>
          </div>
          <canvas ref={sheetRef} hidden />
        </div>
      )}

      {tab === 'scale' && (
        <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 48 }}>
          {/* Camera Sensor Comparator */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: 28 }}>
            <h2 style={{ fontSize: 'var(--text-module)', fontWeight: 500, marginBottom: 22 }}>相机传感器尺寸等比对比（S5M2 全画幅基准）</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: 28, alignItems: 'center' }}>
              <div style={{ position: 'relative', aspectRatio: '3 / 2', width: '100%', maxWidth: 480 }}>
                {SENSORS.map(s => (
                  <div
                    key={s.name}
                    style={{
                      position: 'absolute',
                      left: 0,
                      bottom: 0,
                      width: `${(s.w / 36) * 100}%`,
                      height: `${(s.h / 24) * 100}%`,
                      border: `2px solid ${s.color}`,
                      background: `${s.color}18`,
                      borderRadius: 4,
                      padding: 8,
                    }}
                  >
                    <span className="mono" style={{ position: 'absolute', top: 6, right: 8, fontSize: 12, color: s.color, fontWeight: 500 }}>{s.crop}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {SENSORS.map(s => (
                  <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                      <i style={{ width: 10, height: 10, borderRadius: 2, background: s.color, display: 'inline-block' }} />
                      {s.name}
                    </span>
                    <span className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>{s.w}×{s.h}mm · {s.crop}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Print DPI Calculator */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: 28 }}>
            <h2 style={{ fontSize: 'var(--text-module)', fontWeight: 500, marginBottom: 20 }}>印刷尺寸 mm ↔ px 像素换算器</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 18, alignItems: 'end' }}>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="mm-w">宽度 (mm)</label>
                <input id="mm-w" type="number" className="ctrl-input num" value={mmW} onChange={e => setMmW(Math.max(1, Number(e.target.value)))} />
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="mm-h">高度 (mm)</label>
                <input id="mm-h" type="number" className="ctrl-input num" value={mmH} onChange={e => setMmH(Math.max(1, Number(e.target.value)))} />
              </div>
              <div className="ctrl-group">
                <span className="ctrl-label">分辨率 DPI</span>
                <div className="seg-row">
                  {[72, 150, 300].map(v => (
                    <button key={v} type="button" className={`seg-btn num${dpi === v ? ' is-active' : ''}`} onClick={() => setDpi(v)}>{v}</button>
                  ))}
                </div>
              </div>
              <div style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--soft)', border: '1px solid var(--line)' }}>
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>所需画布像素</div>
                <strong className="mono" style={{ fontSize: 22, color: 'var(--blue)' }}>{pxW} × {pxH} px</strong>
              </div>
            </div>
          </div>

          <div>
            <h2 style={{ fontSize: 'var(--text-module)', fontWeight: 500, marginBottom: 24 }}>ISO 纸张等比对比</h2>
            <div style={{ display: 'flex', gap: 24, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              {PAPER_FORMATS.map(p => (
                <button key={p.name} type="button" onClick={() => { setMmW(p.w); setMmH(p.h); notify(`已填入 ${p.name} (${p.w}×${p.h}mm)`) }} style={{ width: p.w * 0.62, height: p.h * 0.62, background: 'var(--surface)', border: '1px solid var(--border-strong)', borderRadius: 8, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', textAlign: 'left' }}>
                  <strong className="num" style={{ fontSize: 16 }}>{p.name}</strong>
                  <span className="num" style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{p.w}×{p.h}mm</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 style={{ fontSize: 'var(--text-module)', fontWeight: 500, marginBottom: 24 }}>电影画幅比例</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
              {CINEMA_RATIOS.map(c => (
                <div key={c.name} style={{ width: '100%', aspectRatio: String(c.r), border: '1.5px solid var(--border-strong)', borderRadius: 8, background: 'var(--surface)', display: 'grid', placeItems: 'center', fontSize: 15, color: 'var(--ink-secondary)' }}>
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
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: gutter, height: 120 }}>
              {Array.from({ length: cols }, (_, i) => (
                <div key={i} style={{ background: 'var(--brand-soft)', border: '1px solid var(--brand)', borderRadius: 6 }} />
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
              {frames.map((f, i) => (
                <div key={i} style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--line)' }}>
                  <img src={f.src} alt={`帧 ${i + 1}`} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />
                  <span className="mono" style={{ position: 'absolute', left: 10, bottom: 10, background: 'rgba(0,0,0,0.68)', color: '#fff', padding: '2px 8px', borderRadius: 6, fontSize: 12 }}>
                    {f.ts}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </StudioShell>
  )
}
