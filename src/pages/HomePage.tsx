import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import gsap from 'gsap'
import { CURATION_GROUPS, EXPERIMENTS, type CurationGroupId } from '../registry'
import { useLab } from '../state/labStore'
import { LiveCover } from '../components/LiveCovers'

/** Interactive Color-Field Centerpiece driven by active YUYE palette */
function HeroColorField({ onOpenChromat }: { onOpenChromat: () => void }) {
  const { activePalette } = useLab()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef({ x: 0.56, y: 0.44, tx: 0.56, ty: 0.44 })

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    const W = 880, H = 740
    c.width = W
    c.height = H
    const [bg, surface, primary, accent, ink] = activePalette.colors
    let t = 0
    let raf = 0

    const draw = () => {
      const p = pointerRef.current
      p.x += (p.tx - p.x) * 0.06
      p.y += (p.ty - p.y) * 0.06

      // Base architectural bands
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      const splitX = W * (0.28 + p.x * 0.42)
      const splitY = H * (0.24 + p.y * 0.44)

      ctx.fillStyle = surface
      ctx.fillRect(0, 0, splitX, H)

      ctx.fillStyle = primary
      const priH = H * (0.58 + Math.sin(t * 0.55) * 0.04)
      ctx.fillRect(splitX * 0.35, splitY * 0.32, W - splitX * 0.35, priH)

      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(splitX + Math.cos(t * 0.4) * 18, splitY + 90 + Math.sin(t * 0.45) * 14, 148, 0, Math.PI * 2)
      ctx.fill()

      // Clean Swiss ink column
      ctx.fillStyle = ink
      ctx.fillRect(W - 108, 0, 108, H)

      // Subtle typographic specimen overlapping the field
      ctx.fillStyle = '#FFFFFF'
      ctx.globalAlpha = 0.88
      ctx.font = '400 180px "Songti SC", "STSong", Georgia, serif'
      ctx.fillText('色', splitX * 0.42, H * 0.62)
      ctx.globalAlpha = 1

      // Palette index caption inside canvas bottom-left
      ctx.fillStyle = ink
      ctx.globalAlpha = 0.72
      ctx.font = '400 18px "DM", sans-serif'
      ctx.fillText(`${activePalette.code}  ·  ${activePalette.name}`, 36, H - 34)
      ctx.globalAlpha = 1

      t += 0.015
      if (!reduce) raf = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(raf)
  }, [activePalette])

  return (
    <div>
      <div
        className="home-hero-canvas-wrap"
        role="button"
        tabIndex={0}
        aria-label={`进入裕野色谱，当前配色：${activePalette.name}`}
        onClick={onOpenChromat}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') onOpenChromat()
        }}
        onPointerMove={e => {
          const r = e.currentTarget.getBoundingClientRect()
          pointerRef.current.tx = (e.clientX - r.left) / r.width
          pointerRef.current.ty = (e.clientY - r.top) / r.height
        }}
      >
        <canvas ref={canvasRef} />
      </div>
      <div className="home-hero-caption">
        <span>移动指针调整色域构图</span>
        <button type="button" onClick={onOpenChromat}>
          {activePalette.code} · {activePalette.name}
        </button>
      </div>
    </div>
  )
}

export function HomePage() {
  const { allPalettes, activePalette, setActivePalette, navigate } = useLab()
  const [groupFilter, setGroupFilter] = useState<'all' | CurationGroupId>('all')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('.hero-enter', {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  const cyclePalette = () => {
    const idx = allPalettes.findIndex(p => p.id === activePalette.id)
    const next = allPalettes[(idx + 1) % allPalettes.length]
    setActivePalette(next)
  }

  const visibleGroups =
    groupFilter === 'all' ? CURATION_GROUPS : CURATION_GROUPS.filter(g => g.id === groupFilter)

  return (
    <div ref={rootRef}>
      {/* Hero with interactive color-field centerpiece */}
      <section className="home-hero">
        <div className="home-hero-copy hero-enter">
          <h1>
            <span className="hero-en">YUYE LAB</span>
            裕野设计实验室
          </h1>
          <p className="home-hero-lead">
            收录十五件关于色彩、排版、影像、时间与记忆的数字实验。全部在浏览器本地运行。
          </p>
          <div className="home-hero-actions">
            <a
              href="#/chromat"
              className="lab-btn is-primary"
              onClick={e => {
                e.preventDefault()
                navigate('/chromat')
              }}
            >
              进入裕野色谱
              <ArrowUpRight className="icon" style={{ width: 16, height: 16 }} />
            </a>
            <button type="button" className="lab-btn" onClick={cyclePalette}>
              换一组配色
            </button>
          </div>
        </div>

        <div className="hero-enter">
          <HeroColorField onOpenChromat={() => navigate('/chromat')} />
        </div>
      </section>

      {/* Curated Chapter Navigation */}
      <nav className="home-jump-bar" aria-label="策展章节">
        <div className="home-jump-list">
          <button
            type="button"
            className={`jump-btn${groupFilter === 'all' ? ' is-active' : ''}`}
            onClick={() => setGroupFilter('all')}
          >
            全部章节
          </button>
          {CURATION_GROUPS.map(g => (
            <button
              key={g.id}
              type="button"
              className={`jump-btn${groupFilter === g.id ? ' is-active' : ''}`}
              onClick={() => setGroupFilter(g.id)}
            >
              {g.title}
            </button>
          ))}
        </div>
        <span className="home-jump-count">
          {groupFilter === 'all' ? `${EXPERIMENTS.length} 件作品` : `${EXPERIMENTS.filter(e => e.group === groupFilter).length} 件作品`}
        </span>
      </nav>

      {/* Open Editorial Exhibition Catalog */}
      {visibleGroups.map(group => {
        const items = EXPERIMENTS.filter(e => e.group === group.id)
        return (
          <section key={group.id} className="curation-section" aria-labelledby={`grp-${group.id}`}>
            <div className="curation-head">
              <h2 id={`grp-${group.id}`}>{group.title}</h2>
              <p>{group.note}</p>
            </div>

            <div className="curation-grid">
              {items.map(exp => {
                const spanClass =
                  groupFilter !== 'all'
                    ? 'plate-half'
                    : exp.span === 'feature'
                    ? 'plate-feature'
                    : exp.span === 'wide'
                    ? 'plate-wide'
                    : exp.span === 'narrow'
                    ? 'plate-narrow'
                    : exp.span === 'third'
                    ? 'plate-third'
                    : 'plate-half'

                return (
                  <a
                    key={exp.id}
                    href={`#/${exp.slug}`}
                    className={`exhibit-item ${spanClass}`}
                    onClick={e => {
                      e.preventDefault()
                      navigate(`/${exp.slug}`)
                    }}
                  >
                    <div className="exhibit-media">
                      <LiveCover id={exp.id} />
                    </div>
                    <div className="exhibit-body">
                      <div className="exhibit-title-row">
                        <span className="exhibit-num">{exp.num}</span>
                        <h3>{exp.title}</h3>
                        <ArrowUpRight className="icon arrow" />
                      </div>
                      <p className="exhibit-desc">{exp.summary}</p>
                    </div>
                  </a>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
