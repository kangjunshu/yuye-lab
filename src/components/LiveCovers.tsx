import { useEffect, useRef, useState } from 'react'
import { useLab } from '../state/labStore'

function MiniWindCanvas() {
  const { mode } = useLab()
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const dark = mode === 'dark'
    const bg = dark ? '#181C22' : '#F3F7FB'
    const stroke = dark ? '#6CB6F5' : '#1F8CEB'
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    let raf = 0
    const pts = Array.from({ length: 42 }, (_, i) => ({
      x: (((i * 73) % 100) / 100) * 480,
      y: (((i * 41) % 100) / 100) * 316,
    }))
    let t = 0
    const draw = () => {
      ctx.fillStyle = dark ? 'rgba(24,28,34,0.08)' : 'rgba(243,247,251,0.09)'
      ctx.fillRect(0, 0, 480, 316)
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1.15
      ctx.globalAlpha = 0.56
      for (const p of pts) {
        const a = Math.sin(p.x * 0.011 + t) * 0.8 + Math.cos(p.y * 0.014 - t * 0.7) * 0.55
        const nx = p.x + Math.cos(a) * 2.8
        const ny = p.y + Math.sin(a) * 2.8
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(nx, ny)
        ctx.stroke()
        p.x = nx > 480 ? 0 : nx < 0 ? 480 : nx
        p.y = ny > 316 ? 0 : ny < 0 ? 316 : ny
      }
      ctx.globalAlpha = 1
      t += 0.016
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 480, 316)
    for (let k = 0; k < (reduce ? 36 : 8); k++) draw()
    return () => cancelAnimationFrame(raf)
  }, [mode])
  return <canvas ref={ref} width={480} height={316} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 22, background: 'linear-gradient(135deg, #EEF5FC 0%, #F7FAFD 60%, #E6F0FA 100%)' }}>
      <div className="num" style={{ fontSize: 13, color: '#50647A' }}>
        {now.getFullYear()}
      </div>
      <div className="num" style={{ fontSize: 'clamp(30px, 3.2vw, 44px)', letterSpacing: '-0.025em', lineHeight: 1, color: '#11161D' }}>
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
                borderRadius: 2,
                background: filled ? '#1F95F2' : 'rgba(17,22,29,0.09)',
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

  switch (id) {
    case 'chromat':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {activePalette.colors.map((c, idx) => (
            <div key={`${c}-${idx}`} style={{ background: c }} />
          ))}
        </div>
      )

    case 'kerning':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #F3F7FB 0%, #FFFFFF 100%)', color: '#11161D', display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', padding: 24 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(68px, 7vw, 96px)', lineHeight: 1 }}>間</div>
          <div style={{ borderLeft: '1px solid rgba(17,22,29,0.12)', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 16, letterSpacing: '0.2em', color: '#1F95F2', fontWeight: 500 }}>字距秩序</span>
            <span style={{ fontSize: 13, color: '#636C78' }}>白纸之上，留白发声。</span>
          </div>
        </div>
      )

    case 'darkroom':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.2fr 0.8fr' }}>
          <img src="./samples/1.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div
            style={{
              backgroundColor: '#EDF3F9',
              backgroundImage: 'radial-gradient(#1F4A73 1.5px, transparent 1.5px)',
              backgroundSize: '8px 8px',
            }}
          />
        </div>
      )

    case 'hours':
      return <LiveClockCover />

    case 'preface':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #EBF2F9 0%, #F6F8FB 100%)', display: 'grid', placeItems: 'center', padding: 18 }}>
          <div style={{ width: '48%', aspectRatio: '3/4', background: '#FFFFFF', borderRadius: 4, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 14px 28px rgba(17,22,29,0.1)' }}>
            <span style={{ width: 22, height: 3, borderRadius: 2, background: '#1F95F2', display: 'block' }} />
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 18, writingMode: 'vertical-rl', letterSpacing: '0.16em', color: '#11161D', alignSelf: 'flex-end' }}>
              潮汐备忘录
            </span>
            <span style={{ fontSize: 12.5, color: '#636C78' }}>裕野</span>
          </div>
        </div>
      )

    case 'frames':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.35fr 0.65fr', gap: 3, background: '#FFFFFF' }}>
          <img src="./samples/11.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ display: 'grid', gridTemplateRows: '1fr 1fr', gap: 3 }}>
            <img src="./samples/4.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <img src="./samples/13.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </div>
      )

    case 'ambient':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #162230 0%, #0F151D 100%)', display: 'grid', placeItems: 'center', padding: 24 }}>
          <svg viewBox="0 0 280 90" style={{ width: '88%', height: 'auto' }}>
            {[0, 1, 2].map(row => (
              <path
                key={row}
                d={`M0 ${45 + (row - 1) * 16} Q 35 ${16 + row * 12} 70 45 T 140 45 T 210 45 T 280 45`}
                fill="none"
                stroke={row === 1 ? '#6CB6F5' : '#FFFFFF'}
                strokeOpacity={row === 1 ? 0.92 : 0.25}
                strokeWidth={row === 1 ? 1.9 : 1.1}
              />
            ))}
          </svg>
        </div>
      )

    case 'credits':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#0F1115', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20 }}>
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: 17, letterSpacing: '0.12em', color: '#F4F6F9', textAlign: 'center' }}>
            散场之后，灯会再亮一次。
          </span>
          <span className="num" style={{ fontSize: 12.5, color: '#9BA3AD' }}>2.39 : 1</span>
        </div>
      )

    case 'soundform':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #EDF4FB 0%, #F7FAFD 100%)', display: 'grid', placeItems: 'center' }}>
          <svg viewBox="0 0 200 140" style={{ width: '80%', height: 'auto' }}>
            {[16, 28, 40, 52, 62].map((r, i) => (
              <circle
                key={r}
                cx="100"
                cy="70"
                r={r}
                fill="none"
                stroke={i === 2 ? '#1F95F2' : '#11161D'}
                strokeWidth={i === 2 ? 2.2 : 1.1}
                strokeDasharray={i === 3 ? '7 6' : undefined}
                opacity={i === 2 ? 0.95 : 0.28 + i * 0.08}
              />
            ))}
          </svg>
        </div>
      )

    case 'wind':
      return <MiniWindCanvas />

    case 'pattern':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 0.72fr', background: '#F4F7FB' }}>
          <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
            {[0, 30, 60, 90, 120].map(y =>
              [0, 30, 60, 90, 120].map(x => (
                <circle key={`${x}-${y}`} cx={x + (y % 60 === 0 ? 0 : 15)} cy={y} r="15" fill="none" stroke="#1F95F2" strokeWidth="1" opacity="0.55" />
              ))
            )}
          </svg>
          <div style={{ position: 'relative', overflow: 'hidden', background: '#E5EFFA' }}>
            <div style={{ position: 'absolute', width: 58, height: 58, borderRadius: '50%', background: '#1F95F2', top: 20, left: 20 }} />
            <div style={{ position: 'absolute', width: 38, height: 84, background: '#11161D', bottom: 0, right: 16, opacity: 0.85 }} />
          </div>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <div style={{ width: 52, height: 52, border: '2.5px solid #B63E32', borderRadius: 6, color: '#B63E32', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 600 }}>
              裕野
            </div>
          </div>
        </div>
      )

    case 'format':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(130deg, #1E3654 0%, #4C87BF 48%, #9DC5E8 80%, #EDF5FC 100%)', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ width: '74%', height: '64%', borderRadius: 4, border: '1.5px solid rgba(255,255,255,0.78)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', padding: 12 }}>
            <span className="num" style={{ fontSize: 12.5, color: '#FFFFFF' }}>2.39 : 1 / A4</span>
          </div>
        </div>
      )

    case 'weather':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #EAF2FA 0%, #F4F8FC 100%)', color: '#14283E', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '20px 26px' }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22, letterSpacing: '0.12em', transform: 'skewX(-6deg)' }}>
            风经过铁轨
          </div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 20, letterSpacing: '0.16em', transform: 'translateX(18px)', filter: 'blur(0.6px)', opacity: 0.62, marginTop: 8 }}>
            雨落进字里
          </div>
        </div>
      )

    case 'emotion':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #F5F7FA 0%, #EBF1F8 100%)', display: 'grid', placeItems: 'center' }}>
          <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <ellipse
                key={i}
                cx={152 + i * 4}
                cy={102 - i * 2}
                rx={22 + i * 19}
                ry={12 + i * 12}
                fill="none"
                stroke={i === 4 ? '#1F95F2' : '#11161D'}
                strokeWidth={i === 4 ? 1.9 : 0.95}
                opacity={i === 4 ? 0.95 : 0.28 + (8 - i) * 0.05}
                transform={`rotate(${-14 + i * 2} 152 102)`}
              />
            ))}
          </svg>
        </div>
      )

    case 'lost':
      return (
        <div style={{ position: 'absolute', inset: 0, background: '#F3F6FA', padding: 16, display: 'grid', gridTemplateColumns: '0.92fr 1.08fr', gap: 14, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', paddingBlock: 4 }}>
            <span className="num" style={{ fontSize: 12.5, color: '#1F95F2' }}>LF-2026</span>
            <strong style={{ fontSize: 16, fontWeight: 500, color: '#11161D', lineHeight: 1.4 }}>防波堤海风</strong>
          </div>
          <img src="./samples/0.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} />
        </div>
      )

    default:
      return null
  }
}
