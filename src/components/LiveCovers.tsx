import { useEffect, useRef, useState } from 'react'

function MiniWindCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const bg = '#070D17'
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    let raf = 0
    const pts = Array.from({ length: 56 }, (_, i) => ({
      x: (((i * 73) % 100) / 100) * 480,
      y: (((i * 41) % 100) / 100) * 316,
      hue: i % 3 === 0 ? '#7CE0FF' : '#38A5FF',
    }))
    let t = 0
    const draw = () => {
      ctx.fillStyle = 'rgba(7,13,23,0.08)'
      ctx.fillRect(0, 0, 480, 316)
      ctx.lineWidth = 1.2
      ctx.globalAlpha = 0.72
      for (const p of pts) {
        ctx.strokeStyle = p.hue
        const a = Math.sin(p.x * 0.011 + t) * 0.85 + Math.cos(p.y * 0.014 - t * 0.72) * 0.55
        const nx = p.x + Math.cos(a) * 3.1
        const ny = p.y + Math.sin(a) * 3.1
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(nx, ny)
        ctx.stroke()
        p.x = nx > 480 ? 0 : nx < 0 ? 480 : nx
        p.y = ny > 316 ? 0 : ny < 0 ? 316 : ny
      }
      ctx.globalAlpha = 1
      t += 0.018
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 480, 316)
    for (let k = 0; k < (reduce ? 36 : 10); k++) draw()
    return () => cancelAnimationFrame(raf)
  }, [])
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
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 22, background: 'radial-gradient(circle at 80% 18%, rgba(88,120,255,0.28), transparent 55%), linear-gradient(145deg, #0A0E18 0%, #06080E 100%)' }}>
      <div className="num" style={{ fontSize: 13, color: '#94A6C4' }}>
        {now.getFullYear()}
      </div>
      <div className="num" style={{ fontSize: 'clamp(30px, 3.2vw, 44px)', letterSpacing: '-0.025em', lineHeight: 1, color: '#F2F6FF', textShadow: '0 0 24px rgba(108,162,255,0.35)' }}>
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
                background: filled ? '#6B9BFF' : 'rgba(255,255,255,0.1)',
                boxShadow: filled ? '0 0 8px rgba(107,155,255,0.45)' : 'none',
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

export function LiveCover({ id }: { id: string }) {
  switch (id) {
    case 'chromat':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 20% 25%, #38A5FF55, transparent 52%), radial-gradient(circle at 80% 70%, #8A5CFF55, transparent 56%), #080B12', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 2, padding: 14 }}>
          {['#E9ECF2', '#7BAED4', '#245A8E', '#E08A64', '#161F2B'].map((c, idx) => (
            <div key={idx} style={{ background: c, borderRadius: 6, boxShadow: '0 10px 24px rgba(0,0,0,0.35)' }} />
          ))}
        </div>
      )

    case 'kerning':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(rgba(107,168,255,0.22) 1px, transparent 1px), linear-gradient(145deg, #0B101A 0%, #06080D 100%)', backgroundSize: '18px 18px, 100% 100%', color: '#F2F5FA', display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', padding: 24 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(68px, 7vw, 96px)', lineHeight: 1, textShadow: '0 0 28px rgba(107,168,255,0.28)' }}>間</div>
          <div style={{ borderLeft: '1px solid rgba(255,255,255,0.16)', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 16, letterSpacing: '0.2em', color: '#6BA8FF', fontWeight: 500 }}>字距秩序</span>
            <span style={{ fontSize: 13, color: '#94A3B8' }}>暗场之上，留白发声。</span>
          </div>
        </div>
      )

    case 'darkroom':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.2fr 0.8fr' }}>
          <img src="./samples/1.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.06) brightness(0.9)' }} />
          <div
            style={{
              backgroundColor: '#120D0A',
              backgroundImage: 'radial-gradient(#E09A6A 1.5px, transparent 1.5px)',
              backgroundSize: '7px 7px',
            }}
          />
        </div>
      )

    case 'hours':
      return <LiveClockCover />

    case 'preface':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 25% 20%, rgba(224,132,108,0.24), transparent 55%), linear-gradient(145deg, #10141E 0%, #07090F 100%)', display: 'grid', placeItems: 'center', padding: 18 }}>
          <div style={{ width: '48%', aspectRatio: '3/4', background: '#161B26', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 5, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 18px 36px rgba(0,0,0,0.55)' }}>
            <span style={{ width: 22, height: 3, borderRadius: 2, background: '#E0846C', display: 'block', boxShadow: '0 0 10px rgba(224,132,108,0.55)' }} />
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: 18, writingMode: 'vertical-rl', letterSpacing: '0.16em', color: '#F2F5FA', alignSelf: 'flex-end' }}>
              潮汐备忘录
            </span>
            <span style={{ fontSize: 12.5, color: '#94A3B8' }}>裕野</span>
          </div>
        </div>
      )

    case 'frames':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1.35fr 0.65fr', gap: 3, background: '#07090E' }}>
          <img src="./samples/11.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.92)' }} />
          <div style={{ display: 'grid', gridTemplateRows: '1fr 1fr', gap: 3 }}>
            <img src="./samples/4.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.9)' }} />
            <img src="./samples/13.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.9)' }} />
          </div>
        </div>
      )

    case 'ambient':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 0%, rgba(89,199,185,0.28), transparent 62%), linear-gradient(145deg, #091518 0%, #05080B 100%)', display: 'grid', placeItems: 'center', padding: 24 }}>
          <svg viewBox="0 0 280 90" style={{ width: '88%', height: 'auto' }}>
            {[0, 1, 2].map(row => (
              <path
                key={row}
                d={`M0 ${45 + (row - 1) * 16} Q 35 ${16 + row * 12} 70 45 T 140 45 T 210 45 T 280 45`}
                fill="none"
                stroke={row === 1 ? '#59C7B9' : '#FFFFFF'}
                strokeOpacity={row === 1 ? 0.96 : 0.24}
                strokeWidth={row === 1 ? 2.1 : 1.1}
              />
            ))}
          </svg>
        </div>
      )

    case 'credits':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(225deg, rgba(122,158,255,0.28) 0%, rgba(7,9,14,0.95) 55%)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20 }}>
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: 17, letterSpacing: '0.12em', color: '#F4F6F9', textAlign: 'center', textShadow: '0 0 20px rgba(122,158,255,0.35)' }}>
            散场之后，灯会再亮一次。
          </span>
          <span className="num" style={{ fontSize: 12.5, color: '#9EB0CC' }}>2.39 : 1</span>
        </div>
      )

    case 'soundform':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at center, rgba(72,209,255,0.24), transparent 64%), #060B12', display: 'grid', placeItems: 'center' }}>
          <svg viewBox="0 0 200 140" style={{ width: '80%', height: 'auto' }}>
            {[16, 28, 40, 52, 62].map((r, i) => (
              <circle
                key={r}
                cx="100"
                cy="70"
                r={r}
                fill="none"
                stroke={i === 2 ? '#48D1FF' : '#E2ECFF'}
                strokeWidth={i === 2 ? 2.3 : 1.1}
                strokeDasharray={i === 3 ? '7 6' : undefined}
                opacity={i === 2 ? 0.98 : 0.24 + i * 0.08}
              />
            ))}
          </svg>
        </div>
      )

    case 'wind':
      return <MiniWindCanvas />

    case 'pattern':
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 0.72fr', background: '#0B0D14' }}>
          <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
            {[0, 30, 60, 90, 120].map(y =>
              [0, 30, 60, 90, 120].map(x => (
                <circle key={`${x}-${y}`} cx={x + (y % 60 === 0 ? 0 : 15)} cy={y} r="15" fill="none" stroke="#F06A5E" strokeWidth="1" opacity="0.58" />
              ))
            )}
          </svg>
          <div style={{ position: 'relative', overflow: 'hidden', background: '#141722' }}>
            <div style={{ position: 'absolute', width: 58, height: 58, borderRadius: '50%', background: '#F06A5E', top: 20, left: 20, boxShadow: '0 0 24px rgba(240,106,94,0.45)' }} />
            <div style={{ position: 'absolute', width: 38, height: 84, background: '#E9EEF6', bottom: 0, right: 16, opacity: 0.85 }} />
          </div>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <div style={{ width: 52, height: 52, border: '2px solid #F06A5E', borderRadius: 6, color: '#F06A5E', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 600 }}>
              裕野
            </div>
          </div>
        </div>
      )

    case 'format':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #0D1B32 0%, #3E6BA3 42%, #F2B166 100%)', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ width: '74%', height: '64%', borderRadius: 5, border: '1.5px solid rgba(255,255,255,0.84)', background: 'rgba(5,8,14,0.22)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', padding: 12 }}>
            <span className="num" style={{ fontSize: 12.5, color: '#FFFFFF' }}>2.39 : 1 / A4</span>
          </div>
        </div>
      )

    case 'weather':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 75% 25%, rgba(126,200,255,0.26), transparent 52%), radial-gradient(#FFFFFF 0.8px, transparent 0.8px), #050812', backgroundSize: '100% 100%, 26px 26px, 100% 100%', color: '#EEF5FF', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '20px 26px' }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22, letterSpacing: '0.12em', transform: 'skewX(-6deg)' }}>
            风经过铁轨
          </div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 20, letterSpacing: '0.16em', transform: 'translateX(18px)', filter: 'blur(0.5px)', opacity: 0.72, marginTop: 8, color: '#9BD2FF' }}>
            雨落进字里
          </div>
        </div>
      )

    case 'emotion':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 50%, rgba(255,112,102,0.28), transparent 62%), #0B0709', display: 'grid', placeItems: 'center' }}>
          <svg viewBox="0 0 320 200" style={{ width: '100%', height: '100%' }}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <ellipse
                key={i}
                cx={152 + i * 4}
                cy={102 - i * 2}
                rx={22 + i * 19}
                ry={12 + i * 12}
                fill="none"
                stroke={i === 4 ? '#FF7066' : '#F4E4E2'}
                strokeWidth={i === 4 ? 2.1 : 0.95}
                opacity={i === 4 ? 0.98 : 0.2 + (8 - i) * 0.05}
                transform={`rotate(${-14 + i * 2} 152 102)`}
              />
            ))}
          </svg>
        </div>
      )

    case 'lost':
      return (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 18% 20%, rgba(143,155,255,0.25), transparent 58%), #0A0B14', padding: 16, display: 'grid', gridTemplateColumns: '0.92fr 1.08fr', gap: 14, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', paddingBlock: 4 }}>
            <span className="num" style={{ fontSize: 12.5, color: '#8F9BFF' }}>LF-2026</span>
            <strong style={{ fontSize: 16, fontWeight: 500, color: '#F2F5FA', lineHeight: 1.4 }}>防波堤海风</strong>
          </div>
          <img src="./samples/0.webp" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8, filter: 'brightness(0.92)' }} />
        </div>
      )

    default:
      return null
  }
}
