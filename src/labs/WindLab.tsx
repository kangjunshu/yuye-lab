import { useEffect, useRef, useState } from 'react'
import { Download, Pause, Play, RotateCcw } from 'lucide-react'
import { createNoise2D } from 'simplex-noise'
import { useLab } from '../state/labStore'
import { downloadCanvasPng } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'

export function WindLab() {
  const { activePalette, notify } = useLab()
  const [speed, setSpeed] = useState(2.2)
  const [angle, setAngle] = useState(24)
  const [turbulence, setTurbulence] = useState(0.55)
  const [density, setDensity] = useState(240)
  const [paused, setPaused] = useState(false)
  const [colors, setColors] = useState<[string, string, string]>([
    activePalette.colors[0],
    activePalette.colors[2],
    activePalette.colors[3],
  ])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false })
  const clearFlagRef = useRef(true)

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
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
          const nx = p.x + Math.cos(a) * speed
          const ny = p.y + Math.sin(a) * speed
          ctx.strokeStyle = i % 9 === 0 ? colors[2] : colors[1]
          ctx.globalAlpha = i % 9 === 0 ? 0.58 : 0.34
          ctx.lineWidth = i % 9 === 0 ? 1.6 : 1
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
        ctx.globalAlpha = 1
        t += 0.0024
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [speed, angle, turbulence, density, paused, colors])

  const preset = (k: 'south' | 'typhoon' | 'autumn' | 'calm') => {
    if (k === 'south') { setSpeed(2.4); setAngle(-35); setTurbulence(0.45); setDensity(260) }
    if (k === 'typhoon') { setSpeed(5.2); setAngle(140); setTurbulence(1.15); setDensity(360) }
    if (k === 'autumn') { setSpeed(1.7); setAngle(20); setTurbulence(0.62); setDensity(200) }
    if (k === 'calm') { setSpeed(0.6); setAngle(0); setTurbulence(0.2); setDensity(120) }
    clearFlagRef.current = true
  }

  return (
    <StudioShell id="wind">
      <div className="studio-stage">
        <div className="canvas-frame">
          <canvas
            ref={canvasRef}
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

      <aside className="studio-rail">
        <PaletteSyncBar onApply={() => { setColors([activePalette.colors[0], activePalette.colors[2], activePalette.colors[3]]); clearFlagRef.current = true; notify('已同步当前配色') }} />
        <div className="seg-row">
          <button type="button" className="seg-btn" onClick={() => preset('south')}>北部湾南风</button>
          <button type="button" className="seg-btn" onClick={() => preset('typhoon')}>台风前夕</button>
          <button type="button" className="seg-btn" onClick={() => preset('autumn')}>秋日微岚</button>
          <button type="button" className="seg-btn" onClick={() => preset('calm')}>无风静止</button>
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">风速 <output className="mono">{speed.toFixed(1)}</output></label>
          <input type="range" className="ctrl-range" min={0.4} max={7} step={0.2} value={speed} onChange={e => setSpeed(+e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">风向 <output className="mono">{angle}°</output></label>
          <input type="range" className="ctrl-range" min={-180} max={180} value={angle} onChange={e => setAngle(+e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">湍流 <output className="mono">{turbulence.toFixed(2)}</output></label>
          <input type="range" className="ctrl-range" min={0.1} max={1.5} step={0.05} value={turbulence} onChange={e => setTurbulence(+e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">密度 <output className="mono">{density}</output></label>
          <input type="range" className="ctrl-range" min={80} max={420} step={20} value={density} onChange={e => setDensity(+e.target.value)} />
        </div>
        <div className="btn-row">
          <button type="button" className="lab-btn" onClick={() => setPaused(p => !p)}>
            {paused ? <Play className="icon" style={{ width: 14, height: 14 }} /> : <Pause className="icon" style={{ width: 14, height: 14 }} />}
            {paused ? '继续' : '暂停'}
          </button>
          <button type="button" className="lab-btn" onClick={() => { clearFlagRef.current = true }}>
            <RotateCcw className="icon" style={{ width: 14, height: 14 }} />
            重绘
          </button>
        </div>
        <button
          type="button"
          className="lab-btn is-primary"
          onClick={() => {
            if (canvasRef.current) {
              downloadCanvasPng(canvasRef.current, 'yuye-wind-field.png')
              notify('已导出风场海报 PNG')
            }
          }}
        >
          <Download className="icon" style={{ width: 15, height: 15 }} />
          导出 PNG
        </button>
      </aside>
    </StudioShell>
  )
}
