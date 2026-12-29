import { useEffect, useRef, useState } from 'react'
import { useLab } from '../state/labStore'

function MiniWindCanvas({ stroke }: { stroke: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    let raf = 0
    const pts = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 73) % 100) / 100 * 320,
      y: ((i * 41) % 100) / 100 * 170,
    }))
    let t = 0
    const draw = () => {
      ctx.fillStyle = 'rgba(247,245,240,0.08)'
      ctx.fillRect(0, 0, 320, 170)
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1
      ctx.globalAlpha = 0.55
      for (const p of pts) {
        const a = Math.sin(p.x * 0.015 + t) * 0.8 + Math.cos(p.y * 0.02 - t * 0.7) * 0.5
        const nx = p.x + Math.cos(a) * 2.2
        const ny = p.y + Math.sin(a) * 2.2
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(nx, ny)
        ctx.stroke()
        p.x = nx > 320 ? 0 : nx < 0 ? 320 : nx
        p.y = ny > 170 ? 0 : ny < 0 ? 170 : ny
      }
      t += 0.018
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    ctx.fillStyle = '#F7F5F0'
    ctx.fillRect(0, 0, 320, 170)
    for (let k = 0; k < (reduce ? 24 : 4); k++) draw()
    return () => cancelAnimationFrame(raf)
  }, [stroke])
  return <canvas ref={ref} width={320} height={170} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
}

function LiveClockCover() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const start = new Date(now.getFullYear(), 0, 1).getTime()
  const end = new Date(now.getFullYear() + 1, 0, 1).getTime()
  const pct = (((now.getTime() - start) / (end - start)) * 100).toFixed(4)
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 18, background: 'var(--paper-card)' }}>
      <div className="num" style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: '0.1em' }}>
        {now.getFullYear()} · YEAR PROGRESS
      </div>
      <div className="num" style={{ fontSize: 'clamp(28px, 3vw, 40px)', letterSpacing: '-0.02em', lineHeight: 1 }}>
        {pct}%
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(26, 1fr)', gap: 2 }}>
        {Array.from({ length: 52 }, (_, i) => {
          const filled = i < Math.floor((parseFloat(pct) / 100) * 52)
          return (
            <span
              key={i}
              style={{
                height: 6,
                background: filled ? 'var(--ink)' : 'var(--rule)',
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

export function LiveCover({ id }: { id: string }) {
  const { activePalette } = useLab()
  const [bg, surface, primary, accent, ink] = activePalette.colors

  switch (id) {
    case 'kerning':
      return (
        <div style={{ position: 'absolute', inset: 0, background: bg, color: ink, display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', padding: 22, overflow: 'hidden' }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(76px, 8vw, 120px)', lineHeight: 1, letterSpacing: '0.02em' }}>
            間
          </div>
          <div style={{ borderLeft: `1px solid ${primary}33`, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 13, letterSpacing: '0.36em', color: primary }}>字距秩序</span>
            <span style={{ fontSize: 12, letterSpacing: '0.16em', color: ink, opacity: 0.72 }}>白纸之上，留白发声。</span>
            <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
              {[1, 2, 3, 4].map(i => (
                <i key={i} style={{ height: 2, flex: 1, background: i === 2 ? accent : `${ink}22` }} />
              ))}
            </div>
          </div>
        </div>
      )

    case 'darkroom':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.15fr 0.85fr' }}>
          <img src="./samples/1.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) sepia(0.14)' }} />
          <div
            style={{
              backgroundColor: surface,
              backgroundImage: `radial-gradient(${ink} 1.35px, transparent 1.35px)`,
              backgroundSize: '7px 7px',
              opacity: 0.9,
              display: 'flex',
              alignItems: 'flex-end',
              padding: 12,
            }}
          >
            <span className="mono" style={{ fontSize: 10, background: bg, color: ink, padding: '2px 5px' }}>HALFTONE 45°</span>
          </div>
        </div>
      )

    case 'hours':
      return <LiveClockCover />

    case 'preface':
      return (
        <div style={{ position: 'absolute', inset: 0, background: surface, display: 'grid', placeItems: 'center', padding: 18 }}>
          <div style={{ width: '48%', aspectRatio: '3/4', background: bg, border: `1px solid ${ink}22`, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '12px 14px 28px rgba(0,0,0,0.1)' }}>
            <span style={{ fontSize: 9, letterSpacing: '0.18em', color: accent }}>海岸文库</span>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 17, writingMode: 'vertical-rl', letterSpacing: '0.14em', color: ink, alignSelf: 'flex-end' }}>
              潮汐备忘录
            </span>
            <span style={{ fontSize: 10, color: primary }}>裕野</span>
          </div>
        </div>
      )

    case 'frames':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'var(--paper-card)', padding: 14, display: 'grid', gridTemplateRows: '1fr auto', gap: 8 }}>
          <img src="./samples/11.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--muted)' }}>
            <span className="num">2026.10.22</span>
            <span>北艺 · 东楼窗边</span>
          </div>
        </div>
      )

    case 'ambient':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#1A2026', display: 'grid', placeItems: 'center', padding: 20 }}>
          <svg viewBox="0 0 240 80" style={{ width: '90%', height: 'auto' }}>
            {[0, 1, 2].map(row => (
              <path
                key={row}
                d={`M0 ${40 + (row - 1) * 14} Q 30 ${16 + row * 12} 60 40 T 120 40 T 180 40 T 240 40`}
                fill="none"
                stroke="#EAE7DF"
                strokeOpacity={row === 1 ? 0.9 : 0.28}
                strokeWidth={row === 1 ? 1.4 : 0.9}
              />
            ))}
          </svg>
        </div>
      )

    case 'credits':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#0E1013', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 18 }}>
          <span style={{ fontSize: 10, letterSpacing: '0.28em', color: '#8E959F' }}>2.39 : 1</span>
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, letterSpacing: '0.16em', color: '#F4F2EE' }}>
            散场之后，灯会再亮一次。
          </span>
          <span style={{ fontSize: 10, letterSpacing: '0.08em', color: '#D1C7B2' }}>After the screen fades, lights return.</span>
        </div>
      )

    case 'soundform':
      return (
        <div style={{ position: 'absolute', inset: 0, background: bg, display: 'grid', placeItems: 'center' }}>
          <svg viewBox="0 0 180 120" style={{ width: '82%', height: 'auto' }}>
            {[16, 26, 36, 46, 54].map((r, i) => (
              <circle
                key={r}
                cx="90"
                cy="60"
                r={r}
                fill="none"
                stroke={i % 2 === 0 ? primary : accent}
                strokeWidth={i === 2 ? 1.8 : 0.9}
                strokeDasharray={i === 3 ? '6 5' : undefined}
                opacity={0.85 - i * 0.1}
              />
            ))}
          </svg>
        </div>
      )

    case 'wind':
      return <MiniWindCanvas stroke={primary} />

    case 'pattern':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 0.72fr', background: bg }}>
          <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%', borderRight: `1px solid ${ink}18` }}>
            {[0, 30, 60, 90, 120].map(y =>
              [0, 30, 60, 90, 120].map(x => (
                <circle key={`${x}-${y}`} cx={x + (y % 60 === 0 ? 0 : 15)} cy={y} r="15" fill="none" stroke={primary} strokeWidth="0.9" opacity="0.55" />
              ))
            )}
          </svg>
          <div style={{ position: 'relative', overflow: 'hidden', borderRight: `1px solid ${ink}18`, background: surface }}>
            <div style={{ position: 'absolute', width: 66, height: 66, borderRadius: '50%', background: primary, top: 18, left: 20 }} />
            <div style={{ position: 'absolute', width: 42, height: 92, background: accent, bottom: 0, right: 20, opacity: 0.9 }} />
          </div>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <div style={{ width: 52, height: 52, border: `2.5px solid #B63E32`, color: '#B63E32', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 600, letterSpacing: 2 }}>
              裕野
            </div>
          </div>
        </div>
      )

    case 'format':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(125deg, #1E2E47 0%, #5B7999 42%, #D49E72 78%, #EFE6D5 100%)', display: 'grid', placeItems: 'center', padding: 20 }}>
          <div style={{ position: 'relative', width: '78%', height: '66%', border: '1px solid rgba(255,255,255,0.65)' }}>
            <div style={{ position: 'absolute', inset: '14% 0', borderBlock: '1px solid rgba(255,255,255,0.45)' }} />
            <span className="num" style={{ position: 'absolute', right: 8, bottom: 6, fontSize: 10, color: '#fff' }}>2.39:1 / A4</span>
          </div>
        </div>
      )

    case 'weather':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#EDF1F3', color: '#1A2D3C', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '18px 26px', overflow: 'hidden' }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(22px, 2.5vw, 32px)', letterSpacing: '0.16em', transform: 'skewX(-7deg)', opacity: 0.92 }}>
            风经过铁轨
          </div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(19px, 2vw, 26px)', letterSpacing: '0.24em', transform: 'translateX(26px)', filter: 'blur(0.7px)', opacity: 0.65, marginTop: 8 }}>
            雨落进字里
          </div>
          <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(104deg, transparent 0 38px, rgba(45,86,112,0.08) 38px 39px)' }} />
        </div>
      )

    case 'emotion':
      return (
        <div style={{ position: 'absolute', inset: 0, background: bg, display: 'grid', gridTemplateColumns: '1fr 0.45fr', overflow: 'hidden' }}>
          <svg viewBox="0 0 240 160" style={{ width: '100%', height: '100%' }}>
            {[1, 2, 3, 4, 5, 6, 7].map(i => (
              <ellipse
                key={i}
                cx={110 + i * 3}
                cy={82 - i * 2}
                rx={16 + i * 16}
                ry={10 + i * 10}
                fill="none"
                stroke={i === 3 ? '#9E4438' : primary}
                strokeWidth={i === 3 ? 1.5 : 0.9}
                opacity={0.85 - i * 0.08}
                transform={`rotate(${-14 + i * 2} 110 82)`}
              />
            ))}
          </svg>
          <div style={{ borderLeft: `1px solid ${ink}18`, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <span className="num" style={{ fontSize: 10, color: 'var(--muted)' }}>EP-2026</span>
            <span style={{ fontSize: 12, color: ink, writingMode: 'vertical-rl', letterSpacing: '0.2em' }}>等高线</span>
            <span className="num" style={{ fontSize: 9, color: '#9E4438' }}>06 PARAMS</span>
          </div>
        </div>
      )

    case 'lost':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#F4F1E8', padding: 18, display: 'grid', gridTemplateColumns: '0.95fr 1.05fr', gap: 16, alignItems: 'center' }}>
          <div style={{ border: '1px solid rgba(22,25,30,0.18)', background: '#FCFBF8', padding: 12, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <span className="num" style={{ fontSize: 10, color: '#4A5859', letterSpacing: '0.08em' }}>LF-2026-001</span>
            <strong style={{ fontSize: 15, fontWeight: 500, color: '#16191E', lineHeight: 1.4 }}>五点二十的<br />防波堤海风</strong>
            <span className="num" style={{ fontSize: 10, color: '#646B74' }}>2025.10.14</span>
          </div>
          <img src="./samples/0.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(0.84) contrast(0.96)' }} />
        </div>
      )

    default:
      return null
  }
}
