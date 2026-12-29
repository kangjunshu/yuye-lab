import React from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { EXPERIMENTS } from '../registry'
import { useLab } from '../state/labStore'

interface StudioShellProps {
  id: string
  tabs?: { id: string; label: string }[]
  activeTab?: string
  onTabChange?: (tab: string) => void
  fullWidth?: boolean
  children: React.ReactNode
}

export function StudioShell({ id, tabs, activeTab, onTabChange, fullWidth, children }: StudioShellProps) {
  const { navigate } = useLab()
  const idx = EXPERIMENTS.findIndex(e => e.id === id)
  const exp = EXPERIMENTS[idx] || EXPERIMENTS[0]
  const prev = idx > 0 ? EXPERIMENTS[idx - 1] : null
  const next = idx < EXPERIMENTS.length - 1 ? EXPERIMENTS[idx + 1] : null

  return (
    <div style={{ ['--exp-accent' as string]: exp.accent }}>
      <div className="studio-head">
        <div className="studio-title-block">
          <a
            href="#/"
            className="back-link"
            onClick={e => {
              e.preventDefault()
              navigate('/')
            }}
          >
            <ArrowLeft className="icon" style={{ width: 14, height: 14 }} />
            返回目录
          </a>
          <h1>
            <span className="num">{exp.num}</span>
            <span>{exp.title}</span>
          </h1>
          <p>{exp.summary}</p>
        </div>

        {tabs && tabs.length > 0 && onTabChange && (
          <div className="studio-tabs" role="tablist">
            {tabs.map(t => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={`studio-tab${activeTab === t.id ? ' is-active' : ''}`}
                onClick={() => onTabChange(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={fullWidth ? undefined : 'studio-body'}>{children}</div>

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
              <ArrowLeft className="icon" style={{ width: 12, height: 12, display: 'inline', verticalAlign: '-2px' }} />{' '}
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
              {next.num}{' '}
              <ArrowRight className="icon" style={{ width: 12, height: 12, display: 'inline', verticalAlign: '-2px' }} />
            </small>
            <strong>{next.title}</strong>
          </a>
        ) : (
          <span />
        )}
      </nav>
    </div>
  )
}

export function PaletteSyncBar({ onApply }: { onApply?: () => void }) {
  const { activePalette, navigate } = useLab()
  return (
    <div className="palette-sync-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <span className="dots">
          {activePalette.colors.map(c => (
            <i key={c} style={{ background: c }} />
          ))}
        </span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {activePalette.name}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, flex: 'none' }}>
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
