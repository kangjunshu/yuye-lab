import { useEffect, useRef, useState } from 'react'
import { Download, Pause, Play, RotateCcw, Trash2, Video } from 'lucide-react'
import { createNoise2D } from 'simplex-noise'
import { useLab } from '../state/labStore'
import { downloadCanvasPng, recordCanvasClip, supportsCanvasVideoRecording } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'

interface Vortex {
  x: number
  y: number
  spin: number
}

export function WindLab() {
  const { activePalette, notify } = useLab()
  const [speed, setSpeed] = useState(2.2)
  const [angle, setAngle] = useState(24)
  const [turbulence, setTurbulence] = useState(0.55)
  const [density, setDensity] = useState(240)
  const [paused, setPaused] = useState(false)
  const [recording, setRecording] = useState(false)
  const [vortices, setVortices] = useState<Vortex[]>([])
  const [colors, setColors] = useState<[string, string, string]>([
    activePalette.colors[0],
    activePalette.colors[2],
    activePalette.colors[3],
  ])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false })
  const clearFlagRef = useRef(true)
  const vorticesRef = useRef<Vortex[]>([])

  useEffect(() => {
    vorticesRef.current = vortices
  }, [vortices])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    const W = 1200, H = 800
    c.width = W; c.height = H
    const noise2D = createNoise2D()
    const particles = Array.from({ length: density }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      life: Math.random() * 140 + 40,
    }))
    let t = 0
    let raf = 0

    const resetBg = () => {
      ctx.fillStyle = colors[0]
      ctx.fillRect(0, 0, W, H)
    }
    resetBg()

    const step = () => {
      if (clearFlagRef.current) {
        resetBg()
        clearFlagRef.current = false
      }
      if (!paused) {
        ctx.fillStyle = `${colors[0]}09`
        ctx.fillRect(0, 0, W, H)
        const baseRad = (angle * Math.PI) / 180
        const vs = vorticesRef.current
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i]
          const n = noise2D(p.x * 0.0028, p.y * 0.0028 + t)
          let a = baseRad + n * Math.PI * turbulence
          if (pointerRef.current.active) {
            const dx = p.x - pointerRef.current.x
            const dy = p.y - pointerRef.current.y
            const dist = Math.hypot(dx, dy)
            if (dist < 160 && dist > 1) {
              a += Math.atan2(dy, dx) * (1 - dist / 160) * 0.35
            }
          }
          for (const v of vs) {
            const dx = p.x - v.x
            const dy = p.y - v.y
            const dist = Math.hypot(dx, dy)
            if (dist < 220 && dist > 4) {
              const swirl = Math.atan2(dy, dx) + (Math.PI / 2) * v.spin
              const weight = Math.pow(1 - dist / 220, 1.4) * 0.85
              a = a * (1 - weight) + swirl * weight
            }
          }
          const nx = p.x + Math.cos(a) * speed
          const ny = p.y + Math.sin(a) * speed
          ctx.strokeStyle = i % 9 === 0 ? colors[2] : colors[1]
          ctx.globalAlpha = i % 9 === 0 ? 0.62 : 0.36
          ctx.lineWidth = i % 9 === 0 ? 1.65 : 1
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(nx, ny)
          ctx.stroke()

          p.x = nx; p.y = ny; p.life--
          if (p.x < 0 || p.x > W || p.y < 0 || p.y > H || p.life <= 0) {
            p.x = Math.random() * W
            p.y = Math.random() * H
            p.life = Math.random() * 140 + 40
          }
        }
        // Subtle vortex rings
        ctx.globalAlpha = 0.55
        ctx.strokeStyle = colors[2]
        ctx.lineWidth = 1.5
        for (const v of vs) {
          ctx.beginPath()
          ctx.arc(v.x, v.y, 12, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.globalAlpha = 1
        t += 0.0024
      }
      if (!reduce) raf = requestAnimationFrame(step)
    }
    if (reduce) {
      for (let k = 0; k < 48; k++) step()
    } else {
      raf = requestAnimationFrame(step)
    }
    return () => cancelAnimationFrame(raf)
  }, [speed, angle, turbulence, density, paused, colors])

  const preset = (k: 'south' | 'typhoon' | 'autumn' | 'calm') => {
    if (k === 'south') { setSpeed(2.4); setAngle(-35); setTurbulence(0.45); setDensity(260) }
    if (k === 'typhoon') { setSpeed(5.2); setAngle(140); setTurbulence(1.15); setDensity(360) }
    if (k === 'autumn') { setSpeed(1.7); setAngle(20); setTurbulence(0.62); setDensity(200) }
    if (k === 'calm') { setSpeed(0.6); setAngle(0); setTurbulence(0.2); setDensity(120) }
    clearFlagRef.current = true
  }

  const exportWind = () => {
    if (canvasRef.current) {
      downloadCanvasPng(canvasRef.current, 'yuye-wind-field.png')
      notify('已导出风场海报 PNG')
    }
  }

  const recordWind = async () => {
    if (!canvasRef.current || !supportsCanvasVideoRecording()) {
      notify('当前浏览器不支持 WebM 录制')
      return
    }
    setRecording(true)
    try {
      await recordCanvasClip(canvasRef.current, 4000, 'yuye-wind-4s.webm')
      notify('已导出 4s 风场视频 WebM')
    } catch {
      notify('录制失败')
    } finally {
      setRecording(false)
    }
  }

  const dropVortex = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 1200
    const y = ((e.clientY - r.top) / r.height) * 800
    setVortices(prev => {
      const next = [...prev, { x, y, spin: prev.length % 2 === 0 ? 1 : -1 }].slice(-6)
      return next
    })
    notify(`已放置风眼漩涡（${Math.min(6, vortices.length + 1)}/6）`)
  }

  return (
    <StudioShell
      id="wind"
      variant="canvas-first"
      controlsTitle="风场与漩涡"
      mobilePrimaryAction={
        <button type="button" className="lab-btn" onClick={() => setPaused(p => !p)}>
          {paused ? <Play className="icon" style={{ width: 16, height: 16 }} /> : <Pause className="icon" style={{ width: 16, height: 16 }} />}
          {paused ? '继续' : '暂停'}
        </button>
      }
      controls={
        <>
          <PaletteSyncBar onApply={() => { setColors([activePalette.colors[0], activePalette.colors[2], activePalette.colors[3]]); clearFlagRef.current = true; notify('已同步当前配色') }} />
          <div className="seg-row">
            <button type="button" className="seg-btn" onClick={() => preset('south')}>北部湾南风</button>
            <button type="button" className="seg-btn" onClick={() => preset('typhoon')}>台风前夕</button>
            <button type="button" className="seg-btn" onClick={() => preset('autumn')}>秋日微岚</button>
            <button type="button" className="seg-btn" onClick={() => preset('calm')}>无风静止</button>
          </div>
          <Slider label="风速" value={speed} min={0.4} max={7} step={0.2} formatValue={v => v.toFixed(1)} onChange={setSpeed} />
          <Slider label="风向" value={angle} min={-180} max={180} formatValue={v => `${v}°`} onChange={setAngle} />
          <Slider label="湍流" value={turbulence} min={0.1} max={1.5} step={0.05} formatValue={v => v.toFixed(2)} onChange={setTurbulence} />
          <Slider label="流线密度" value={density} min={80} max={420} step={20} onChange={setDensity} />
          <div className="btn-row">
            <button type="button" className="lab-btn" onClick={() => setPaused(p => !p)}>
              {paused ? <Play className="icon" style={{ width: 16, height: 16 }} /> : <Pause className="icon" style={{ width: 16, height: 16 }} />}
              {paused ? '继续' : '暂停'}
            </button>
            <button type="button" className="lab-btn" onClick={() => { clearFlagRef.current = true }}>
              <RotateCcw className="icon" style={{ width: 16, height: 16 }} />
              重绘
            </button>
            {vortices.length > 0 && (
              <button type="button" className="lab-btn" onClick={() => { setVortices([]); clearFlagRef.current = true }}>
                <Trash2 className="icon" style={{ width: 16, height: 16 }} />
                清除漩涡 ({vortices.length})
              </button>
            )}
            <button type="button" className="lab-btn is-primary" onClick={exportWind}>
              <Download className="icon" style={{ width: 16, height: 16 }} />
              导出 PNG
            </button>
            <button type="button" className="lab-btn" disabled={recording} onClick={() => void recordWind()}>
              <Video className="icon" style={{ width: 16, height: 16 }} />
              {recording ? '录制中…' : '录制 4s'}
            </button>
          </div>
        </>
      }
      guide={<p>移动指针会局部偏转气流；<strong>点击画布任意位置</strong>可放置最多 6 个顺/逆时针风眼漩涡，形成真实的气旋流线图。支持一键录制 4s WebM 动态壁纸。</p>}
    >
      <div className="studio-stage is-stretch">
        <div className="canvas-frame" style={{ boxShadow: 'var(--shadow-soft)', cursor: 'crosshair' }}>
          <canvas
            ref={canvasRef}
            onClick={dropVortex}
            onPointerMove={e => {
              const r = e.currentTarget.getBoundingClientRect()
              pointerRef.current = {
                x: ((e.clientX - r.left) / r.width) * 1200,
                y: ((e.clientY - r.top) / r.height) * 800,
                active: true,
              }
            }}
            onPointerLeave={() => { pointerRef.current.active = false }}
          />
        </div>
      </div>
    </StudioShell>
  )
}
