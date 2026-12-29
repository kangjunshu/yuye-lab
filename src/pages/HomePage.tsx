import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import gsap from 'gsap'
import { CURATION_GROUPS, EXPERIMENTS, type CurationGroupId } from '../registry'
import { useLab } from '../state/labStore'
import { readableInkOn } from '../utils/color'
import { LiveCover } from '../components/LiveCovers'

/** Airy sky-blue glow canvas echoing kangjs.cc homepage #silk atmosphere */
function HeroSilkGlow() {
  const { mode } = useLab()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef({ x: 0.65, y: 0.42, tx: 0.65, ty: 0.42 })

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    const W = 1200, H = 560
    c.width = W
    c.height = H
    let t = 0
    let raf = 0

    const onMove = (e: PointerEvent) => {
      pointerRef.current.tx = e.clientX / Math.max(1, window.innerWidth)
      pointerRef.current.ty = Math.min(1, e.clientY / 600)
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const draw = () => {
      const p = pointerRef.current
      p.x += (p.tx - p.x) * 0.04
      p.y += (p.ty - p.y) * 0.04

      ctx.clearRect(0, 0, W, H)

      const dark = mode === 'dark'
      const blobs = [
        { x: W * (0.24 + p.x * 0.14) + Math.sin(t * 0.5) * 34, y: H * 0.48 + Math.cos(t * 0.4) * 20, r: 340, color: dark ? 'rgba(33,150,243,0.14)' : 'rgba(135,202,255,0.28)' },
        { x: W * (0.68 - p.x * 0.1) + Math.cos(t * 0.42) * 40, y: H * (0.36 + p.y * 0.16), r: 380, color: dark ? 'rgba(28,208,253,0.11)' : 'rgba(165,222,255,0.26)' },
        { x: W * 0.82 + Math.sin(t * 0.36) * 28, y: H * 0.68, r: 280, color: dark ? 'rgba(120,165,255,0.09)' : 'rgba(202,216,255,0.24)' },
      ]

      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.r)
        g.addColorStop(0, b.color)
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
      }

      t += 0.014
      if (!reduce) raf = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [mode])

  return <canvas ref={canvasRef} className="home-hero-silk" aria-hidden="true" />
}

const ENGLISH_LABELS: Record<CurationGroupId, string> = {
  'color-visual': 'Color & Visual',
  'type-editorial': 'Type & Editorial',
  'image-sound': 'Image & Sound',
  'time-nature': 'Time & Nature',
  'emotion-memory': 'Emotion & Memory',
}

export function HomePage() {
  const { allPalettes, activePalette, setActivePalette, notify, navigate } = useLab()
  const [groupFilter, setGroupFilter] = useState<'all' | CurationGroupId>('all')
  const [clockText, setClockText] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    const tick = () => setClockText(`北海 · ${fmt.format(new Date())}`)
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('.hero-enter', {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  const shiftPalette = (dir: number) => {
    const idx = allPalettes.findIndex(p => p.id === activePalette.id)
    const next = allPalettes[(idx + dir + allPalettes.length) % allPalettes.length]
    setActivePalette(next)
  }

  const visibleGroups =
    groupFilter === 'all' ? CURATION_GROUPS : CURATION_GROUPS.filter(g => g.id === groupFilter)

  return (
    <div ref={rootRef}>
      {/* Hero — exact homepage light & airy blue glow */}
      <section className="home-hero">
        <HeroSilkGlow />
        <div className="home-hero-copy hero-enter">
          <h1>
            <span className="hero-en" lang="en">YUYE LAB</span>
            裕野设计实验室
          </h1>
          <time className="home-hero-time" aria-label="北海当地时间">{clockText}</time>
          <p className="home-hero-lead">
            十五件关于色彩、排版、影像、时间与记忆的小实验。<br />
            全部在浏览器本地运行，随手可调、可保存、可导出。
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
            <button type="button" className="lab-btn" onClick={() => shiftPalette(1)}>
              换一组配色
            </button>
          </div>
        </div>
      </section>

      {/* Featured Palette Strip (mirrors homepage #palette card) */}
      <section aria-labelledby="sec-palette-head">
        <h2 id="sec-palette-head" className="yuye-h2">
          <a
            href="#/chromat"
            onClick={e => {
              e.preventDefault()
              navigate('/chromat')
            }}
          >
            色谱
            <ArrowUpRight className="icon-out" />
          </a>
          <small lang="en">Palette</small>
        </h2>

        <div className="home-palette-card">
          <div className="home-palette-strip">
            {activePalette.colors.map((c, idx) => (
              <button
                key={`${c}-${idx}`}
                type="button"
                className="home-palette-swatch"
                style={{ background: c, color: readableInkOn(c) }}
                onClick={() => {
                  void navigator.clipboard?.writeText(c)
                  notify(`已复制 ${c}`)
                }}
              >
                <span>{c}</span>
              </button>
            ))}
          </div>

          <div className="home-palette-foot">
            <span className="pal-name">{activePalette.name}</span>
            <span className="pal-note">{activePalette.code} · {activePalette.note}</span>
            <button type="button" className="round-nav-btn" aria-label="上一组配色" onClick={() => shiftPalette(-1)}>
              <ChevronLeft className="icon" />
            </button>
            <button type="button" className="round-nav-btn" aria-label="下一组配色" onClick={() => shiftPalette(1)}>
              <ChevronRight className="icon" />
            </button>
          </div>
        </div>
      </section>

      {/* Homepage-style Capsule Filters */}
      <nav className="filters" aria-label="实验分类">
        <button
          type="button"
          aria-pressed={groupFilter === 'all'}
          onClick={() => setGroupFilter('all')}
        >
          全部<sup>{EXPERIMENTS.length}</sup>
        </button>
        {CURATION_GROUPS.map(g => {
          const count = EXPERIMENTS.filter(e => e.group === g.id).length
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={groupFilter === g.id}
              onClick={() => setGroupFilter(g.id)}
            >
              {g.title}<sup>{count}</sup>
            </button>
          )
        })}
      </nav>

      {/* Curated Chapters — homepage 17px rounded cards */}
      {visibleGroups.map(group => {
        const items = EXPERIMENTS.filter(e => e.group === group.id)
        const twoCol = items.length === 2 || items.length === 4
        return (
          <section key={group.id} className="curation-section" aria-labelledby={`grp-${group.id}`}>
            <h2 id={`grp-${group.id}`} className="yuye-h2">
              {group.title}
              <small lang="en">{ENGLISH_LABELS[group.id]}</small>
            </h2>

            <div className={`curation-grid${twoCol ? ' is-two' : ''}`}>
              {items.map(exp => (
                <a
                  key={exp.id}
                  href={`#/${exp.slug}`}
                  className="exhibit-card"
                  onClick={e => {
                    e.preventDefault()
                    navigate(`/${exp.slug}`)
                  }}
                >
                  <div className="exhibit-media">
                    <LiveCover id={exp.id} />
                  </div>
                  <div className="exhibit-title-row">
                    <h3>
                      <span className="exhibit-num">{exp.num}</span>
                      {exp.title}
                    </h3>
                    <ArrowUpRight className="icon-out" />
                  </div>
                  <p className="exhibit-desc">{exp.summary}</p>
                </a>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
