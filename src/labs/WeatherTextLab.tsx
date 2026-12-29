import { useEffect, useRef, useState } from 'react'
import { Download, Maximize2, Minimize2, Video } from 'lucide-react'
import { createNoise2D } from 'simplex-noise'
import { useLab } from '../state/labStore'
import { downloadCanvasPng, recordCanvasClip, supportsCanvasVideoRecording } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'

type WeatherKind = 'wind' | 'rain' | 'snow' | 'fog' | 'sun' | 'wave' | 'night'

const WEATHER_OPTIONS: { id: WeatherKind; label: string }[] = [
  { id: 'wind', label: '风' },
  { id: 'rain', label: '雨' },
  { id: 'snow', label: '雪' },
  { id: 'fog', label: '雾' },
  { id: 'sun', label: '晴日' },
  { id: 'wave', label: '海浪' },
  { id: 'night', label: '夜晚' },
]

const POEMS = [
  { label: '铁轨与风', text: '放学以后\n风从铁轨边经过\n天边留下一层淡蓝\n我们走得很慢' },
  { label: '雨落', text: '檐下有人在等车\n雨水打湿了旧信封\n街灯在水洼里轻轻晃动' },
  { label: '夜航', text: '传奇太遥远\n良夜已来临\n桌灯只照亮这一页纸' },
]

export function WeatherTextLab() {
  const { activePalette, notify } = useLab()
  const [weather, setWeather] = useState<WeatherKind>('wind')
  const [text, setText] = useState(POEMS[0].text)
  const [intensity, setIntensity] = useState(0.65)
  const [speed, setSpeed] = useState(1.0)
  const [font, setFont] = useState<'serif' | 'sans' | 'mono'>('serif')
  const [fontSize, setFontSize] = useState(44)
  const [layout, setLayout] = useState<'center' | 'horizontal' | 'vertical'>('center')
  const [paperGrain, setPaperGrain] = useState(true)
  const [sunAngle, setSunAngle] = useState(0.35)
  const [fullscreen, setFullscreen] = useState(false)
  const [recording, setRecording] = useState(false)
  const [paletteColors, setPaletteColors] = useState<[string, string, string]>([
    activePalette.colors[0],
    activePalette.colors[4],
    activePalette.colors[2],
  ])

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageWrapRef = useRef<HTMLDivElement>(null)
  const pointerRef = useRef({ x: 0.5, y: 0.5 })
  const snowAccumRef = useRef(0)

  useEffect(() => {
    snowAccumRef.current = 0
  }, [weather, text])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    const W = 1280, H = 820
    c.width = W; c.height = H
    const noise2D = createNoise2D()

    const drops = Array.from({ length: 120 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      len: 14 + Math.random() * 26,
      spd: 6 + Math.random() * 8,
    }))
    const flakes = Array.from({ length: 95 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.2 + Math.random() * 2.8,
      spd: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }))
    const ripples = Array.from({ length: 8 }, (_, i) => ({
      x: (i + 0.5) * (W / 8),
      y: Math.random() * H,
      r: Math.random() * 80,
    }))

    let t = 0
    let raf = 0

    const family =
      font === 'serif'
        ? '"Songti SC", "STSong", Georgia, serif'
        : font === 'mono'
        ? 'ui-monospace, Menlo, monospace'
        : '"IBM Plex Sans", "Yuye Text SC", sans-serif'

    const draw = () => {
      const isNight = weather === 'night'
      const bg = isNight
        ? '#0E1217'
        : weather === 'sun'
        ? '#F9F4E8'
        : weather === 'fog'
        ? '#E9ECEC'
        : weather === 'rain'
        ? '#E7ECF0'
        : weather === 'snow'
        ? '#EFF2F4'
        : paletteColors[0]
      const ink = isNight ? '#ECE7DA' : paletteColors[1]
      const accent = isNight ? '#9CC0E0' : paletteColors[2]

      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Atmospheric background cues (minimal, editorial)
      if (weather === 'sun') {
        const angleX = (sunAngle - 0.5) * W * 0.9
        const g = ctx.createLinearGradient(angleX, 0, angleX + 520, H)
        g.addColorStop(0, `rgba(255, 224, 166, ${0.26 * intensity})`)
        g.addColorStop(0.5, `rgba(255, 236, 198, ${0.1 * intensity})`)
        g.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
        // Window mullion light band
        ctx.save()
        ctx.fillStyle = `rgba(255, 245, 222, ${0.28 * intensity})`
        ctx.transform(1, 0, -0.35 + sunAngle * 0.7, 1, 0, 0)
        ctx.fillRect(280 + sunAngle * 420, 0, 260, H)
        ctx.fillRect(580 + sunAngle * 420, 0, 180, H)
        ctx.restore()
      }

      if (weather === 'wave') {
        ctx.strokeStyle = `${accent}26`
        ctx.lineWidth = 1.2
        for (let row = 0; row < 5; row++) {
          ctx.beginPath()
          const by = 180 + row * 125
          for (let x = 0; x <= W; x += 24) {
            const y = by + Math.sin(x * 0.008 + t * 1.4 + row) * 18 * intensity
            if (x === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.stroke()
        }
      }

      // Compute glyph positions
      const lines = text.split('\n')
      const fs = fontSize * 1.28
      const lh = fs * 1.9
      ctx.font = `400 ${fs}px ${family}`
      ctx.textBaseline = 'middle'

      const glyphs: { ch: string; x: number; y: number; idx: number; lineIdx: number }[] = []
      if (layout === 'vertical') {
        const totalW = (lines.length - 1) * lh
        const startX = W / 2 + totalW / 2
        lines.forEach((line, li) => {
          const chars = [...line]
          const colH = chars.length * (fs * 1.18)
          const startY = H / 2 - colH / 2 + fs * 0.5
          chars.forEach((ch, ci) => {
            glyphs.push({ ch, x: startX - li * lh, y: startY + ci * fs * 1.18, idx: li * 40 + ci, lineIdx: li })
          })
        })
      } else {
        const totalH = (lines.length - 1) * lh
        const startY = H / 2 - totalH / 2
        lines.forEach((line, li) => {
          const chars = [...line]
          const baseSpacing = fs * 0.14
          const widths = chars.map(ch => ctx.measureText(ch).width + baseSpacing)
          const lineW = widths.reduce((a, b) => a + b, 0)
          let x = layout === 'center' ? W / 2 - lineW / 2 : 160
          chars.forEach((ch, ci) => {
            glyphs.push({ ch, x: x + widths[ci] * 0.35, y: startY + li * lh, idx: li * 40 + ci, lineIdx: li })
            x += widths[ci]
          })
        })
      }

      if (weather === 'snow') {
        snowAccumRef.current = Math.min(1, snowAccumRef.current + 0.0022 * speed * intensity)
      }

      // Draw each glyph physically reacting to weather
      for (const g of glyphs) {
        let gx = g.x
        let gy = g.y
        let skew = 0
        let alpha = 1
        let blurPx = 0

        if (weather === 'wind') {
          const gust = noise2D(g.x * 0.003 + t * 0.55, g.y * 0.003) * 0.5 + 0.5
          const sway = noise2D(g.idx * 0.25, t * 0.9) * 18 * intensity
          gx += gust * 34 * intensity + sway
          gy += Math.sin(t * 1.4 + g.idx * 0.5) * 6 * intensity
          skew = -0.22 * gust * intensity
          alpha = 0.78 + 0.22 * (1 - gust * 0.45)
        } else if (weather === 'rain') {
          const wet = noise2D(g.idx * 0.6, t * 0.4) * 0.5 + 0.5
          gx += Math.sin(t * 3 + g.y * 0.05) * 1.8 * intensity
          gy += wet * 4 * intensity
          // Wet ink bleed halo
          ctx.save()
          ctx.globalAlpha = 0.14 * intensity
          ctx.filter = `blur(${2.5 + wet * 4 * intensity}px)`
          ctx.fillStyle = accent
          ctx.fillText(g.ch, gx, gy + 3 * intensity)
          ctx.restore()
        } else if (weather === 'fog') {
          const f = noise2D(g.x * 0.0022 + t * 0.22, g.y * 0.0022 - t * 0.12)
          const mist = Math.max(0, Math.min(1, (f + 0.18) * 1.15 * intensity))
          alpha = 1 - mist * 0.78
          blurPx = mist * 9
          gy += Math.sin(t * 0.4 + g.idx) * 2
        } else if (weather === 'wave') {
          const phase = g.x * 0.012 - t * 1.8 + g.lineIdx * 0.7
          gy += Math.sin(phase) * 24 * intensity
          gx += Math.cos(phase * 0.6) * 8 * intensity
          skew = Math.cos(phase) * 0.14 * intensity
        } else if (weather === 'sun') {
          const sx = (sunAngle - 0.5) * 58 * intensity
          const sy = 22 * intensity + Math.abs(sunAngle - 0.5) * 20
          ctx.save()
          ctx.fillStyle = `rgba(31, 52, 74, ${0.18 * intensity})`
          ctx.filter = 'blur(2px)'
          ctx.fillText(g.ch, gx + sx, gy + sy)
          ctx.restore()
        } else if (weather === 'night') {
          const lx = pointerRef.current.x * W
          const ly = pointerRef.current.y * H
          const dist = Math.hypot(gx - lx, gy - ly)
          const radius = 260 + intensity * 160
          const glow = Math.max(0, 1 - dist / radius)
          alpha = 0.2 + glow * 0.8
        }

        ctx.save()
        ctx.translate(gx, gy)
        if (skew !== 0) ctx.transform(1, 0, skew, 1, 0, 0)
        ctx.globalAlpha = alpha
        if (blurPx > 0.3) ctx.filter = `blur(${blurPx.toFixed(1)}px)`
        ctx.fillStyle = ink
        ctx.textAlign = 'center'
        ctx.fillText(g.ch, 0, 0)

        // Snow frost cap settling onto upper edge of each character
        if (weather === 'snow' && snowAccumRef.current > 0.05) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.88 * snowAccumRef.current})`
          const w = ctx.measureText(g.ch).width * 0.78
          const h = 2 + snowAccumRef.current * 5.5
          ctx.beginPath()
          ctx.ellipse(0, -fs * 0.41, w / 2, h, 0, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      // Secondary subtle atmospheric layers
      if (weather === 'rain') {
        ctx.strokeStyle = `${accent}42`
        ctx.lineWidth = 1
        for (const d of drops) {
          ctx.beginPath()
          ctx.moveTo(d.x, d.y)
          ctx.lineTo(d.x - 3 * intensity, d.y + d.len * intensity)
          ctx.stroke()
          d.y += d.spd * speed * (0.6 + intensity)
          d.x -= 1.2 * speed * intensity
          if (d.y > H) { d.y = -30; d.x = Math.random() * W }
        }
        ctx.strokeStyle = `${accent}24`
        for (const rp of ripples) {
          ctx.beginPath()
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.25, 0, 0, Math.PI * 2)
          ctx.stroke()
          rp.r += 0.9 * speed
          if (rp.r > 95) { rp.r = 4; rp.x = Math.random() * W; rp.y = Math.random() * H }
        }
      }

      if (weather === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)'
        for (const fl of flakes) {
          ctx.beginPath()
          ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2)
          ctx.fill()
          fl.y += fl.spd * speed * (0.6 + intensity * 0.8)
          fl.x += Math.sin(t + fl.phase) * 0.5
          if (fl.y > H) { fl.y = -10; fl.x = Math.random() * W }
        }
      }

      if (weather === 'night') {
        const lx = pointerRef.current.x * W
        const ly = pointerRef.current.y * H
        const lamp = ctx.createRadialGradient(lx, ly, 10, lx, ly, 360 + intensity * 120)
        lamp.addColorStop(0, 'rgba(246, 224, 178, 0.14)')
        lamp.addColorStop(1, 'rgba(14, 18, 23, 0)')
        ctx.fillStyle = lamp
        ctx.fillRect(0, 0, W, H)
      }

      // Subtle paper grain dots
      if (paperGrain) {
        ctx.fillStyle = isNight ? 'rgba(255,255,255,0.03)' : 'rgba(22,25,30,0.03)'
        for (let i = 0; i < 160; i++) {
          ctx.fillRect((i * 197 + t * 5) % W, (i * 131) % H, 1.5, 1.5)
        }
      }

      // Colophon
      ctx.fillStyle = isNight ? 'rgba(236,231,218,0.38)' : `${ink}55`
      ctx.font = '400 15px "DM", sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(`YUYE LAB · 13 文字的天气   ${WEATHER_OPTIONS.find(o => o.id === weather)?.label}`, 48, H - 36)

      t += 0.016 * speed
      if (!reduce) raf = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(raf)
  }, [weather, text, intensity, speed, font, fontSize, layout, paperGrain, sunAngle, paletteColors])

  const handleRecord = () => {
    if (!canvasRef.current || recording) return
    if (!supportsCanvasVideoRecording()) {
      notify('当前浏览器不支持 Canvas 录制，已改为 PNG 导出')
      downloadCanvasPng(canvasRef.current, `yuye-weather-${weather}.png`)
      return
    }
    setRecording(true)
    notify('正在录制 4 秒动态视频…')
    recordCanvasClip(canvasRef.current, 4000, `yuye-weather-${weather}.webm`, ok => {
      setRecording(false)
      notify(ok ? '已导出 WebM 动态视频' : '录制失败')
    })
  }

  const toggleFullscreen = async () => {
    const el = stageWrapRef.current
    if (!el) return
    if (!document.fullscreenElement) {
      try {
        await el.requestFullscreen()
        setFullscreen(true)
      } catch {
        notify('当前环境不支持全屏')
      }
    } else {
      await document.exitFullscreen()
      setFullscreen(false)
    }
  }

  return (
    <StudioShell id="weather">
      <div className="studio-stage">
        <div
          ref={stageWrapRef}
          className="canvas-frame"
          style={{ position: 'relative', background: weather === 'night' ? '#0E1217' : paletteColors[0] }}
        >
          <canvas
            ref={canvasRef}
            onPointerMove={e => {
              const r = e.currentTarget.getBoundingClientRect()
              pointerRef.current = {
                x: (e.clientX - r.left) / r.width,
                y: (e.clientY - r.top) / r.height,
              }
            }}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="全屏阅读"
            style={{ position: 'absolute', top: 12, right: 12, width: 34, height: 34 }}
            onClick={() => void toggleFullscreen()}
          >
            {fullscreen ? <Minimize2 className="icon" style={{ width: 15, height: 15 }} /> : <Maximize2 className="icon" style={{ width: 15, height: 15 }} />}
          </button>
        </div>
      </div>

      <aside className="studio-rail">
        <PaletteSyncBar onApply={() => { setPaletteColors([activePalette.colors[0], activePalette.colors[4], activePalette.colors[2]]); notify('已同步当前配色') }} />

        <div className="ctrl-group">
          <label className="ctrl-label">气象环境</label>
          <div className="seg-row">
            {WEATHER_OPTIONS.map(w => (
              <button
                key={w.id}
                type="button"
                className={`seg-btn${weather === w.id ? ' is-active' : ''}`}
                onClick={() => setWeather(w.id)}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ctrl-group">
          <label className="ctrl-label">
            <span>文字内容</span>
            <span style={{ display: 'flex', gap: 6 }}>
              {POEMS.map(p => (
                <button key={p.label} type="button" style={{ fontSize: 11, color: 'var(--brand)' }} onClick={() => setText(p.text)}>
                  {p.label}
                </button>
              ))}
            </span>
          </label>
          <textarea className="ctrl-textarea" value={text} onChange={e => setText(e.target.value)} />
        </div>

        <div className="ctrl-group">
          <label className="ctrl-label">排版与字体</label>
          <div className="seg-row">
            {([['center', '居中'], ['horizontal', '横排'], ['vertical', '竖排']] as const).map(([k, l]) => (
              <button key={k} type="button" className={`seg-btn${layout === k ? ' is-active' : ''}`} onClick={() => setLayout(k)}>{l}</button>
            ))}
            {([['serif', '宋体'], ['sans', '黑体'], ['mono', '等宽']] as const).map(([k, l]) => (
              <button key={k} type="button" className={`seg-btn${font === k ? ' is-active' : ''}`} onClick={() => setFont(k)}>{l}</button>
            ))}
          </div>
        </div>

        <div className="ctrl-group">
          <label className="ctrl-label">天气强度 <output className="mono">{Math.round(intensity * 100)}%</output></label>
          <input type="range" className="ctrl-range" min={0.15} max={1} step={0.05} value={intensity} onChange={e => setIntensity(+e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">动画速度 <output className="mono">{speed.toFixed(1)}×</output></label>
          <input type="range" className="ctrl-range" min={0.2} max={2.4} step={0.1} value={speed} onChange={e => setSpeed(+e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">字号 <output className="mono">{fontSize}px</output></label>
          <input type="range" className="ctrl-range" min={24} max={68} value={fontSize} onChange={e => setFontSize(+e.target.value)} />
        </div>
        {weather === 'sun' && (
          <div className="ctrl-group">
            <label className="ctrl-label">日照角度 <output className="mono">{Math.round(sunAngle * 100)}%</output></label>
            <input type="range" className="ctrl-range" min={0} max={1} step={0.02} value={sunAngle} onChange={e => setSunAngle(+e.target.value)} />
          </div>
        )}
        <button type="button" className={`lab-btn${paperGrain ? ' is-active' : ''}`} onClick={() => setPaperGrain(v => !v)}>
          {paperGrain ? '已开启纸张颗粒' : '开启纸张颗粒'}
        </button>

        <div className="btn-row">
          <button
            type="button"
            className="lab-btn is-primary"
            onClick={() => {
              if (canvasRef.current) {
                downloadCanvasPng(canvasRef.current, `yuye-weather-${weather}.png`)
                notify('已导出此刻 PNG')
              }
            }}
          >
            <Download className="icon" style={{ width: 15, height: 15 }} />
            导出 PNG
          </button>
          <button type="button" className="lab-btn" disabled={recording} onClick={handleRecord}>
            <Video className="icon" style={{ width: 15, height: 15 }} />
            {recording ? '录制中…' : '录制 4s 视频'}
          </button>
        </div>
      </aside>
    </StudioShell>
  )
}
