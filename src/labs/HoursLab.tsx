import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { useLab } from '../state/labStore'
import { exportElementPng } from '../utils/export'
import { StudioShell } from '../components/StudioShell'

export function HoursLab() {
  const { notify } = useLab()
  const [now, setNow] = useState(() => new Date())
  const [mode, setMode] = useState<'dots' | 'rulers' | 'type'>('dots')
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 200)
    return () => window.clearInterval(id)
  }, [])

  const y = now.getFullYear()
  const yStart = new Date(y, 0, 1).getTime()
  const yEnd = new Date(y + 1, 0, 1).getTime()
  const yearPct = ((now.getTime() - yStart) / (yEnd - yStart)) * 100

  const mStart = new Date(y, now.getMonth(), 1).getTime()
  const mEnd = new Date(y, now.getMonth() + 1, 1).getTime()
  const monthPct = ((now.getTime() - mStart) / (mEnd - mStart)) * 100

  const dStart = new Date(y, now.getMonth(), now.getDate()).getTime()
  const dayPct = ((now.getTime() - dStart) / 86400000) * 100

  const dayOfYear = Math.floor((now.getTime() - yStart) / 86400000) + 1
  const totalDays = Math.round((yEnd - yStart) / 86400000)
  const timeFmt = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now)

  return (
    <StudioShell
      id="hours"
      fullWidth
      tabs={[
        { id: 'dots', label: '年历点阵' },
        { id: 'rulers', label: '刻度标尺' },
        { id: 'type', label: '巨幅数字' },
      ]}
      activeTab={mode}
      onTabChange={t => setMode(t as typeof mode)}
    >
      <div
        ref={stageRef}
        style={{
          border: '1px solid var(--rule)',
          background: 'var(--paper-card)',
          padding: 'clamp(28px, 5vw, 64px)',
          marginTop: 24,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 36 }}>
          <span className="num" style={{ fontSize: 13, color: 'var(--muted)', letterSpacing: '0.1em' }}>
            {y} · 第 {dayOfYear} / {totalDays} 天
          </span>
          <span className="num" style={{ fontSize: 14, color: 'var(--ink)' }}>
            北海 {timeFmt}
          </span>
        </div>

        {mode === 'dots' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(11px, 1fr))', gap: 6 }}>
            {Array.from({ length: totalDays }, (_, i) => {
              const past = i < dayOfYear - 1
              const today = i === dayOfYear - 1
              return (
                <span
                  key={i}
                  style={{
                    aspectRatio: '1',
                    borderRadius: '50%',
                    background: today ? 'var(--dot)' : past ? 'var(--ink)' : 'var(--rule)',
                    boxShadow: today ? '0 0 8px var(--dot-glow)' : undefined,
                  }}
                />
              )
            })}
          </div>
        )}

        {mode === 'rulers' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
            {[
              ['年度', yearPct],
              ['月度', monthPct],
              ['今日', dayPct],
            ].map(([label, pct]) => (
              <div key={label as string}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 14 }}>{label as string}</span>
                  <span className="num" style={{ fontSize: 14 }}>{(pct as number).toFixed(4)}%</span>
                </div>
                <div style={{ height: 14, background: 'var(--paper-tint)', border: '1px solid var(--rule)', position: 'relative' }}>
                  <div style={{ height: '100%', width: `${pct as number}%`, background: 'var(--ink)' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {mode === 'type' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="num" style={{ fontSize: 'clamp(52px, 11vw, 148px)', lineHeight: 0.94, letterSpacing: '-0.03em' }}>
              {yearPct.toFixed(4)}%
            </div>
            <div style={{ display: 'flex', gap: 36, flexWrap: 'wrap', color: 'var(--muted)', fontSize: 14 }}>
              <span>本月已过 <strong className="num" style={{ color: 'var(--ink)' }}>{monthPct.toFixed(3)}%</strong></span>
              <span>今日已过 <strong className="num" style={{ color: 'var(--ink)' }}>{dayPct.toFixed(3)}%</strong></span>
              <span>今年剩余 <strong className="num" style={{ color: 'var(--ink)' }}>{totalDays - dayOfYear}</strong> 天</span>
            </div>
          </div>
        )}
      </div>

      <div style={{ paddingTop: 20 }}>
        <button
          type="button"
          className="lab-btn is-primary"
          onClick={async () => {
            if (stageRef.current) {
              await exportElementPng(stageRef.current, `yuye-hours-${y}-${dayOfYear}.png`, 2)
              notify('已导出时间快照 PNG')
            }
          }}
        >
          <Download className="icon" style={{ width: 15, height: 15 }} />
          保存此刻快照 PNG
        </button>
      </div>
    </StudioShell>
  )
}
