import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CURATION_GROUPS, EXPERIMENTS, type CurationGroupId } from '../registry'
import { useLab } from '../state/labStore'
import { readableInkOn } from '../utils/color'
import { LiveCover } from '../components/LiveCovers'
import ShinyText from '../components/reactbits/ui/ShinyText/ShinyText'
import Magnet from '../components/reactbits/ui/Magnet/Magnet'
import StarBorder from '../components/reactbits/ui/StarBorder/StarBorder'
import BorderGlow from '../components/reactbits/ui/BorderGlow/BorderGlow'
import SpotlightCard from '../components/reactbits/ui/SpotlightCard/SpotlightCard'

gsap.registerPlugin(ScrollTrigger)

const ENGLISH_LABELS: Record<CurationGroupId, string> = {
  'color-visual': 'Color & Visual',
  'type-editorial': 'Type & Editorial',
  'image-sound': 'Image & Sound',
  'time-nature': 'Time & Nature',
  'emotion-memory': 'Emotion & Memory',
}

function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace('#', '')
  const n = parseInt(clean.padEnd(6, '0').slice(0, 6), 16)
  if (Number.isNaN(n)) return `rgba(56, 165, 255, ${alpha})`
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export function HomePage() {
  const { allPalettes, activePalette, setActivePalette, notify, navigate, mode } = useLab()
  const [groupFilter, setGroupFilter] = useState<'all' | CurationGroupId>('all')
  const [clockText, setClockText] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const isDark = mode === 'dark'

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
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
      gsap.utils.toArray<HTMLElement>('.curation-section').forEach(sec => {
        const cards = sec.querySelectorAll('.exhibit-slot')
        if (!cards.length) return
        gsap.from(cards, {
          y: 22,
          duration: 0.56,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: sec,
            start: 'top 92%',
            once: true,
          },
        })
      })
    }, rootRef)
    return () => ctx.revert()
  }, [groupFilter])

  const shiftPalette = (dir: number) => {
    const idx = allPalettes.findIndex(p => p.id === activePalette.id)
    const next = allPalettes[(idx + dir + allPalettes.length) % allPalettes.length]
    setActivePalette(next)
  }

  const visibleGroups =
    groupFilter === 'all' ? CURATION_GROUPS : CURATION_GROUPS.filter(g => g.id === groupFilter)

  return (
    <div ref={rootRef}>
      {/* Unseen-inspired Cinematic Obsidian Hero */}
      <section className="home-hero is-obsidian">
        <div className="home-hero-copy">
          <div className="hero-badge hero-enter">
            <Sparkles className="icon" style={{ width: 14, height: 14, color: 'var(--blue)' }} />
            <ShinyText
              text="REACT BITS × GSAP × WEBGL2"
              color={isDark ? '#A9B4C4' : '#3E4856'}
              shineColor={isDark ? '#FFFFFF' : '#1F95F2'}
              speed={2.8}
            />
          </div>

          <h1 className="hero-enter">
            <span className="hero-en" lang="en">YUYE LAB</span>
            <span className="hero-cn">裕野设计实验室</span>
          </h1>

          <div className="home-hero-meta hero-enter">
            <time className="home-hero-time" aria-label="北海当地时间">{clockText}</time>
            <span className="meta-sep" aria-hidden="true">/</span>
            <span className="home-hero-count num">15 SHADERS · LOCAL STUDIO</span>
          </div>

          <p className="home-hero-lead hero-enter">
            十五座彼此独立的暗房与着色器实验空间。<br />
            点进任意一项，都会展开专属的实时 WebGL2 交互世界。
          </p>

          <div className="home-hero-actions hero-enter">
            <Magnet padding={36} magnetStrength={2.2} maxOffset={12}>
              <StarBorder
                as="a"
                href="#/chromat"
                color="#4FB6FF"
                duration={4.2}
                radius={999}
                glow={0.9}
                sparkle
                theme={isDark ? 'dark' : 'light'}
                className="hero-star-cta"
                onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault()
                  navigate('/chromat')
                }}
              >
                <span>进入裕野色谱</span>
                <ArrowUpRight className="icon" style={{ width: 16, height: 16 }} />
              </StarBorder>
            </Magnet>

            <Magnet padding={28} magnetStrength={2.8} maxOffset={10}>
              <button type="button" className="lab-btn is-glass" onClick={() => shiftPalette(1)}>
                换一组配色
              </button>
            </Magnet>
          </div>
        </div>
      </section>

      {/* Featured Palette Strip wrapped in React Bits BorderGlow */}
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
          <small lang="en">Iridescence · Palette</small>
        </h2>

        <BorderGlow
          className="palette-border-glow"
          borderRadius={22}
          glowRadius={42}
          glowIntensity={isDark ? 1.15 : 0.72}
          edgeSensitivity={28}
          backgroundColor={isDark ? 'rgba(13, 16, 24, 0.72)' : 'rgba(255, 255, 255, 0.78)'}
          colors={['#38A5FF', '#7B61FF', '#4DE0FF']}
        >
          <div className="home-palette-card is-embedded">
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
        </BorderGlow>
      </section>

      {/* Capsule Filter Bar */}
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

      {/* Curated Chapters — Every card wrapped in React Bits SpotlightCard */}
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
                <div key={exp.id} className="exhibit-slot">
                  <SpotlightCard
                    className="exhibit-spotlight"
                    spotlightColor={hexToRgba(exp.accent, isDark ? 0.28 : 0.16)}
                    intensity={isDark ? 0.95 : 0.65}
                    borderGlow={0.85}
                    theme={isDark ? 'dark' : 'light'}
                  >
                    <a
                      href={`#/${exp.slug}`}
                      className="exhibit-card is-inside-spotlight"
                      onClick={e => {
                        e.preventDefault()
                        navigate(`/${exp.slug}`)
                      }}
                    >
                      <div className="exhibit-media">
                        <LiveCover id={exp.id} />
                        <span className="shader-pill" style={{ ['--pill-accent' as string]: exp.accent }}>
                          <i />
                          {exp.shaderLabel}
                        </span>
                      </div>
                      <div className="exhibit-title-row">
                        <h3>
                          <span className="exhibit-num">{exp.num}</span>
                          {exp.title}
                        </h3>
                        <ArrowUpRight className="icon-out" style={{ color: exp.accent }} />
                      </div>
                      <p className="exhibit-desc">{exp.summary}</p>
                    </a>
                  </SpotlightCard>
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
