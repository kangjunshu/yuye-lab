import { useEffect, useRef, useState } from 'react'
import { useLab } from '../state/labStore'
import { readableInkOn } from '../utils/color'

function MiniWindCanvas({ bg, stroke, accent }: { bg: string; stroke: string; accent: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    let raf = 0
    const pts = Array.from({ length: 46 }, (_, i) => ({
      x: ((i * 73) % 100) / 100 * 480,
      y: ((i * 41) % 100) / 100 * 300,
    }))
    let t = 0
    const draw = () => {
      ctx.fillStyle = `${bg}14`
      ctx.fillRect(0, 0, 480, 300)
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const a = Math.sin(p.x * 0.01 + t) * 0.8 + Math.cos(p.y * 0.014 - t * 0.7) * 0.55
        const nx = p.x + Math.cos(a) * 2.8
        const ny = p.y + Math.sin(a) * 2.8
        ctx.strokeStyle = i % 7 === 0 ? accent : stroke
        ctx.lineWidth = i % 7 === 0 ? 1.5 : 1.1
        ctx.globalAlpha = 0.62
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(nx, ny)
        ctx.stroke()
        p.x = nx > 480 ? 0 : nx < 0 ? 480 : nx
        p.y = ny > 300 ? 0 : ny < 0 ? 300 : ny
      }
      ctx.globalAlpha = 1
      t += 0.016
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 480, 300)
    for (let k = 0; k < (reduce ? 36 : 8); k++) draw()
    return () => cancelAnimationFrame(raf)
  }, [bg, stroke, accent])
  return <canvas ref={ref} width={480} height={300} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
}

function LiveClockCover() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const start = new Date(now.getFullYear(), 0, 1).getTime()
  const end = new Date(now.getFullYear() + 1, 0, 1).getTime()
  const pct = (((now.getTime() - start) / (end - start)) * 100).toFixed(3)
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 26, background: 'var(--surface)' }}>
      <div className="num" style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
        {now.getFullYear()}
      </div>
      <div className="num" style={{ fontSize: 'clamp(34px, 3.6vw, 52px)', letterSpacing: '-0.025em', lineHeight: 1, color: 'var(--ink)' }}>
        {pct}%
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(26, 1fr)', gap: 3 }}>
        {Array.from({ length: 52 }, (_, i) => {
          const filled = i < Math.floor((parseFloat(pct) / 100) * 52)
          return (
            <span
              key={i}
              style={{
                height: 6,
                background: filled ? 'var(--ink)' : 'var(--border)',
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
    case 'chromat':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.35fr 1.05fr 1.15fr 0.95fr 0.9fr' }}>
          {activePalette.colors.map((c, idx) => (
            <div
              key={`${c}-${idx}`}
              style={{
                background: c,
                color: readableInkOn(c),
                display: 'flex',
                alignItems: 'flex-end',
                padding: 18,
              }}
            >
              <span className="mono" style={{ fontSize: 13, opacity: 0.88 }}>{c}</span>
            </div>
          ))}
        </div>
      )

    case 'kerning':
      return (
        <div style={{ position: 'absolute', inset: 0, background: bg, color: ink, display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', padding: '28px 34px', overflow: 'hidden' }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(88px, 10vw, 152px)', lineHeight: 1 }}>
            間
          </div>
          <div style={{ borderLeft: `1px solid ${ink}26`, paddingLeft: 26, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <span style={{ fontSize: 20, letterSpacing: '0.28em', color: primary }}>字距秩序</span>
            <span style={{ fontSize: 14.5, letterSpacing: '0.08em', color: ink, opacity: 0.72 }}>白纸之上，留白发声。</span>
          </div>
        </div>
      )

    case 'darkroom':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.25fr 0.75fr' }}>
          <img src="./samples/1.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.06) sepia(0.1)' }} />
          <div
            style={{
              backgroundColor: surface,
              backgroundImage: `radial-gradient(${ink} 1.6px, transparent 1.6px)`,
              backgroundSize: '8px 8px',
            }}
          />
        </div>
      )

    case 'hours':
      return <LiveClockCover />

    case 'preface':
      return (
        <div style={{ position: 'absolute', inset: 0, background: surface, display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ width: '48%', aspectRatio: '3/4', background: bg, padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '16px 18px 36px rgba(0,0,0,0.12)' }}>
            <span style={{ width: 28, height: 3, background: accent, display: 'block' }} />
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 22, writingMode: 'vertical-rl', letterSpacing: '0.16em', color: ink, alignSelf: 'flex-end' }}>
              潮汐备忘录
            </span>
            <span style={{ fontSize: 13, color: primary }}>裕野</span>
          </div>
        </div>
      )

    case 'frames':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.35fr 0.65fr', gap: 3, background: 'var(--bg)' }}>
          <img src="./samples/11.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ display: 'grid', gridTemplateRows: '1fr 1fr', gap: 3 }}>
            <img src="./samples/4.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <img src="./samples/13.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </div>
      )

    case 'ambient':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#171B20', display: 'grid', placeItems: 'center', padding: 28 }}>
          <svg viewBox="0 0 280 90" style={{ width: '88%', height: 'auto' }}>
            {[0, 1, 2].map(row => (
              <path
                key={row}
                d={`M0 ${45 + (row - 1) * 16} Q 35 ${16 + row * 12} 70 45 T 140 45 T 210 45 T 280 45`}
                fill="none"
                stroke="#EAE7DF"
                strokeOpacity={row === 1 ? 0.92 : 0.28}
                strokeWidth={row === 1 ? 1.8 : 1.1}
              />
            ))}
          </svg>
        </div>
      )

    case 'credits':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#0E1013', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 12, padding: 24 }}>
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(17px, 1.8vw, 22px)', letterSpacing: '0.14em', color: '#F4F2EE', textAlign: 'center' }}>
            散场之后，灯会再亮一次。
          </span>
          <span style={{ fontSize: 13, letterSpacing: '0.06em', color: '#C7BEA8' }}>2.39 : 1</span>
        </div>
      )

    case 'soundform':
      return (
        <div style={{ position: 'absolute', inset: 0, background: bg, display: 'grid', placeItems: 'center' }}>
          <svg viewBox="0 0 200 140" style={{ width: '82%', height: 'auto' }}>
            {[18, 30, 42, 54, 64].map((r, i) => (
              <circle
                key={r}
                cx="100"
                cy="70"
                r={r}
                fill="none"
                stroke={i % 2 === 0 ? primary : accent}
                strokeWidth={i === 2 ? 2.2 : 1.1}
                strokeDasharray={i === 3 ? '7 6' : undefined}
                opacity={0.9 - i * 0.1}
              />
            ))}
          </svg>
        </div>
      )

    case 'wind':
      return <MiniWindCanvas bg={bg} stroke={primary} accent={accent} />

    case 'pattern':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 0.72fr', background: bg }}>
          <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
            {[0, 30, 60, 90, 120].map(y =>
              [0, 30, 60, 90, 120].map(x => (
                <circle key={`${x}-${y}`} cx={x + (y % 60 === 0 ? 0 : 15)} cy={y} r="15" fill="none" stroke={primary} strokeWidth="1" opacity="0.6" />
              ))
            )}
          </svg>
          <div style={{ position: 'relative', overflow: 'hidden', background: surface }}>
            <div style={{ position: 'absolute', width: 72, height: 72, borderRadius: '50%', background: primary, top: 22, left: 24 }} />
            <div style={{ position: 'absolute', width: 46, height: 100, background: accent, bottom: 0, right: 20, opacity: 0.92 }} />
          </div>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <div style={{ width: 64, height: 64, border: '3px solid #A63A32', color: '#A63A32', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 600, letterSpacing: 2 }}>
              裕野
            </div>
          </div>
        </div>
      )

    case 'format':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(130deg, #1E2E47 0%, #5B7999 44%, #D49E72 78%, #EFE6D5 100%)', display: 'grid', placeItems: 'center', padding: 28 }}>
          <div style={{ width: '74%', height: '64%', border: '1.5px solid rgba(255,255,255,0.72)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', padding: 14 }}>
            <span className="num" style={{ fontSize: 13, color: '#FFFFFF' }}>2.39 : 1 / A4</span>
          </div>
        </div>
      )

    case 'weather':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#EAEFF2', color: '#1A2D3C', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 32px', overflow: 'hidden' }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(24px, 2.6vw, 34px)', letterSpacing: '0.12em', transform: 'skewX(-6deg)' }}>
            风经过铁轨
          </div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(22px, 2.2vw, 30px)', letterSpacing: '0.18em', transform: 'translateX(20px)', filter: 'blur(0.6px)', opacity: 0.65, marginTop: 10 }}>
            雨落进字里
          </div>
        </div>
      )

    case 'emotion':
      return (
        <div style={{ position: 'absolute', inset: 0, background: bg, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
          <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <ellipse
                key={i}
                cx={152 + i * 4}
                cy={102 - i * 2}
                rx={22 + i * 19}
                ry={12 + i * 12}
                fill="none"
                stroke={i === 4 ? '#9E4438' : primary}
                strokeWidth={i === 4 ? 1.8 : 1.05}
                opacity={0.88 - i * 0.08}
                transform={`rotate(${-14 + i * 2} 152 102)`}
              />
            ))}
          </svg>
        </div>
      )

    case 'lost':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#F3EFE6', padding: 20, display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 18, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', paddingBlock: 6 }}>
            <span className="num" style={{ fontSize: 13, color: '#4A5859' }}>LF-2026</span>
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 500, color: '#202020', lineHeight: 1.4 }}>五点二十的<br />防波堤海风</strong>
          </div>
          <img src="./samples/0.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(0.86)' }} />
        </div>
      )

    default:
      return null
  }
}
