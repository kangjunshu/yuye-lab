import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import gsap from 'gsap'
import { EXPERIMENTS } from '../registry'
import { useLab } from '../state/labStore'
import { Tabs } from './ui/Tabs'
import { Collapsible } from './ui/Collapsible'
import { MobileControlDrawer } from './ui/MobileControlDrawer'
import ShinyText from './reactbits/ui/ShinyText/ShinyText'

export type StudioVariant = 'atelier' | 'canvas-first' | 'wide' | 'cinema'

interface StudioShellProps {
  id: string
  variant?: StudioVariant
  tabs?: { id: string; label: string }[]
  activeTab?: string
  onTabChange?: (tab: string) => void
  controls?: React.ReactNode
  controlsTitle?: string
  mobilePrimaryAction?: React.ReactNode
  guide?: React.ReactNode
  hideHeaderSummary?: boolean
  children: React.ReactNode
}

export function StudioShell({
  id,
  variant = 'atelier',
  tabs,
  activeTab,
  onTabChange,
  controls,
  controlsTitle = '参数与操作',
  mobilePrimaryAction,
  guide,
  hideHeaderSummary = false,
  children,
}: StudioShellProps) {
  const { navigate, mode } = useLab()
  const [zen, setZen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const isDark = mode === 'dark'

  const ordered = [...EXPERIMENTS].sort((a, b) => a.num.localeCompare(b.num))
  const idx = ordered.findIndex(e => e.id === id)
  const exp = ordered[idx] || ordered[0]
  const prev = idx > 0 ? ordered[idx - 1] : null
  const next = idx < ordered.length - 1 ? ordered[idx + 1] : null

  useEffect(() => {
    setZen(false)
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('.studio-header > *', {
        y: 16,
        opacity: 0,
        duration: 0.54,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
      gsap.from('.studio-layout > *', {
        y: 22,
        opacity: 0,
        duration: 0.62,
        delay: 0.08,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
    }, wrapRef)
    return () => ctx.revert()
  }, [id])

  const hasControls = Boolean(controls)
  const layoutClass =
    variant === 'wide'
      ? 'studio-layout is-wide'
      : variant === 'canvas-first'
      ? 'studio-layout is-canvas-first'
      : variant === 'cinema'
      ? 'studio-layout is-cinema'
      : 'studio-layout'

  return (
    <div
      ref={wrapRef}
      className={`studio-wrap${zen ? ' is-zen' : ''}`}
      style={{ ['--exp-accent' as string]: exp.accent }}
    >
      <header className="studio-header">
        <div>
          <div className="studio-top-row">
            <a
              href="#/"
              className="studio-back"
              onClick={e => {
                e.preventDefault()
                navigate('/')
              }}
            >
              <ArrowLeft className="icon" style={{ width: 16, height: 16 }} />
              返回目录
            </a>

            <button
              type="button"
              className={`zen-toggle-btn${zen ? ' is-active' : ''}`}
              onClick={() => setZen(v => !v)}
              aria-pressed={zen}
              title={zen ? '返回实验面板' : '纯享动态背景'}
            >
              {zen ? (
                <EyeOff className="icon" style={{ width: 15, height: 15 }} />
              ) : (
                <Eye className="icon" style={{ width: 15, height: 15 }} />
              )}
              <span>{zen ? '返回面板' : '纯享背景'}</span>
            </button>
          </div>

          <h1 className="studio-heading">
            <span className="num" style={{ color: exp.accent }}>{exp.num}</span>
            <span>{exp.title}</span>
            <span className="studio-shader-chip" style={{ ['--chip-accent' as string]: exp.accent }}>
              <i />
              <ShinyText
                text={exp.shaderLabel}
                color={isDark ? '#C5D0E0' : '#3E4856'}
                shineColor={isDark ? '#FFFFFF' : exp.accent}
                speed={3}
              />
            </span>
          </h1>
          {!hideHeaderSummary && <p className="studio-summary">{exp.summary}</p>}
        </div>

        {tabs && tabs.length > 0 && activeTab && onTabChange && (
          <div className="studio-header-right">
            <Tabs items={tabs} value={activeTab} onValueChange={onTabChange} />
          </div>
        )}
      </header>

      <div className="studio-zen-layer">
        {hasControls ? (
          <div className={layoutClass}>
            {children}
            <aside className="studio-controls-desktop is-drawer-on-mobile" aria-label={controlsTitle}>
              {controls}
            </aside>
            <MobileControlDrawer title={controlsTitle} primaryAction={mobilePrimaryAction}>
              {controls}
            </MobileControlDrawer>
          </div>
        ) : (
          <div className={variant === 'wide' ? undefined : 'studio-layout is-wide'}>{children}</div>
        )}

        {guide && (
          <div className="studio-guide">
            <Collapsible title="使用说明">
              <div className="guide-content">{guide}</div>
            </Collapsible>
          </div>
        )}

        <nav className="studio-pager" aria-label="相邻实验">
          {prev ? (
            <a
              href={`#/${prev.slug}`}
              className="pager-link"
              onClick={e => {
                e.preventDefault()
                navigate(`/${prev.slug}`)
              }}
            >
              <small>
                <ArrowLeft className="icon" style={{ width: 14, height: 14 }} />
                {prev.num}
              </small>
              <strong>{prev.title}</strong>
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a
              href={`#/${next.slug}`}
              className="pager-link is-next"
              onClick={e => {
                e.preventDefault()
                navigate(`/${next.slug}`)
              }}
            >
              <small>
                {next.num}
                <ArrowRight className="icon" style={{ width: 14, height: 14 }} />
              </small>
              <strong>{next.title}</strong>
            </a>
          ) : (
            <span />
          )}
        </nav>
      </div>
    </div>
  )
}

export function PaletteSyncBar({ onApply }: { onApply?: () => void }) {
  const { activePalette, navigate } = useLab()
  return (
    <div className="palette-sync-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <span className="dots">
          {activePalette.colors.map((c, i) => (
            <i key={`${c}-${i}`} style={{ background: c }} />
          ))}
        </span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--ink)' }}>
          {activePalette.name}
        </span>
      </div>
      <div className="palette-sync-actions">
        {onApply && (
          <button type="button" className="seg-btn" onClick={onApply}>
            应用
          </button>
        )}
        <button type="button" className="seg-btn" onClick={() => navigate('/chromat')}>
          换色
        </button>
      </div>
    </div>
  )
}
