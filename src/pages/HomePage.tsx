import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import gsap from 'gsap'
import { EXPERIMENTS, LAB_CATEGORIES, type LabCategory } from '../registry'
import { useLab } from '../state/labStore'
import { readableInkOn } from '../utils/color'
import { LiveCover } from '../components/LiveCovers'

export function HomePage() {
  const { activePalette, navigate } = useLab()
  const [cat, setCat] = useState<LabCategory>('全部')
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
    const tick = () => setClockText(`北海  ${fmt.format(new Date())}`)
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('.mast-anim', {
        y: 18,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      })
      gsap.from('.exp-card', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: { amount: 0.42 },
        ease: 'power2.out',
        clearProps: 'transform',
      })
    }, rootRef)
    return () => ctx.revert()
  }, [cat])

  const featured = EXPERIMENTS[0]
  const others = EXPERIMENTS.slice(1).filter(e => cat === '全部' || e.category === cat)
  const showFeatured = cat === '全部' || cat === featured.category

  return (
    <div ref={rootRef}>
      <section className="catalog-mast">
        <div className="mast-anim">
          <h1>
            <span className="en">YUYE LAB</span>
            裕野设计实验室
          </h1>
        </div>

        <div className="mast-meta mast-anim">
          <div className="mast-clock">{clockText}</div>
          <a
            href="#/chromat"
            className="mast-palette"
            onClick={e => {
              e.preventDefault()
              navigate('/chromat')
            }}
          >
            <span className="strip">
              {activePalette.colors.map(c => (
                <i key={c} style={{ background: c }} />
              ))}
            </span>
            <span>{activePalette.code} · {activePalette.name}</span>
          </a>
        </div>
      </section>

      <div className="catalog-filters" role="tablist" aria-label="实验分类">
        <div className="filter-group">
          {LAB_CATEGORIES.map(c => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cat === c}
              className={`filter-btn${cat === c ? ' is-active' : ''}`}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <span className="filter-count">
          {String((showFeatured ? 1 : 0) + others.length).padStart(2, '0')} / {EXPERIMENTS.length}
        </span>
      </div>

      {showFeatured && (
        <section className="featured-plate mast-anim">
          <div
            className="featured-swatch-stage"
            role="button"
            tabIndex={0}
            aria-label="打开 01 裕野色谱"
            onClick={() => navigate('/chromat')}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') navigate('/chromat')
            }}
          >
            {activePalette.colors.map(c => (
              <div key={c} className="featured-swatch-bar" style={{ background: c, color: readableInkOn(c) }}>
                <span>{c}</span>
              </div>
            ))}
          </div>

          <div className="featured-info">
            <div>
              <div className="plate-num">01 / FEATURED · {activePalette.code}</div>
              <h2>{featured.title}</h2>
              <p>{activePalette.note}</p>
            </div>
            <a
              href="#/chromat"
              className="plate-cta"
              onClick={e => {
                e.preventDefault()
                navigate('/chromat')
              }}
            >
              进入色谱实验室
              <ArrowUpRight className="icon" style={{ width: 15, height: 15 }} />
            </a>
          </div>
        </section>
      )}

      <section className="exhibition-grid" aria-label="实验目录">
        {others.map(exp => (
          <a
            key={exp.id}
            href={`#/${exp.slug}`}
            className={`exp-card${exp.wide && cat === '全部' ? ' is-wide' : ''}`}
            style={{ ['--exp-accent' as string]: exp.accent }}
            onClick={e => {
              e.preventDefault()
              navigate(`/${exp.slug}`)
            }}
          >
            <div className="exp-card-top">
              <span className="exp-card-num">{exp.num}</span>
              <span className="exp-card-dot" aria-hidden="true" />
            </div>
            <div className="exp-cover">
              <LiveCover id={exp.id} />
            </div>
            <div className="exp-card-foot">
              <h3>{exp.title}</h3>
              <ArrowUpRight className="icon arrow" />
            </div>
            <p className="exp-card-desc">{exp.summary}</p>
          </a>
        ))}
      </section>
    </div>
  )
}
