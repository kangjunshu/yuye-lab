import { useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Download, Redo2, RefreshCw, Trash2, Undo2 } from 'lucide-react'
import { contours as d3Contours } from 'd3-contour'
import { createNoise2D } from 'simplex-noise'
import { labDb, type EmotionPrintRecord } from '../db/labDb'
import { useLab } from '../state/labStore'
import { hexToRgb, rgbToHex } from '../utils/color'
import { downloadSvgString, exportElementPng } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'
import { Collapsible } from '../components/ui/Collapsible'

type PrintMode = 'contour' | 'fluid' | 'halftone' | 'wave' | 'geometry' | 'strokes' | 'ink' | 'type'

const MODES: { id: PrintMode; label: string }[] = [
  { id: 'contour', label: '等高线' },
  { id: 'fluid', label: '流体' },
  { id: 'halftone', label: '网点' },
  { id: 'wave', label: '波形' },
  { id: 'geometry', label: '几何构成' },
  { id: 'strokes', label: '抽象笔触' },
  { id: 'ink', label: '墨迹扩散' },
  { id: 'type', label: '实验字体' },
]

interface EmotionState {
  mode: PrintMode
  seed: string
  title: string
  intensity: number
  order: number
  warmth: number
  distance: number
  flow: number
  time: number
}

function hashSeed(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: number) {
  let s = seed || 1
  return () => {
    s = Math.imul(s ^ (s >>> 15), s | 1)
    s ^= s + Math.imul(s ^ (s >>> 7), s | 61)
    return ((s ^ (s >>> 14)) >>> 0) / 4294967296
  }
}

function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a), cb = hexToRgb(b)
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  })
}

function geoPathToSvgD(rings: number[][][], sx: number, sy: number, ox: number, oy: number): string {
  let d = ''
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      const [px, py] = ring[i]
      d += `${i === 0 ? 'M' : 'L'}${(ox + px * sx).toFixed(1)},${(oy + py * sy).toFixed(1)}`
    }
    d += 'Z'
  }
  return d
}

export function EmotionPressLab() {
  const { activePalette, notify } = useLab()
  const [tab, setTab] = useState<'studio' | 'saved'>('studio')
  const [colors, setColors] = useState<[string, string, string, string, string]>([...activePalette.colors])
  const [state, setState] = useState<EmotionState>({
    mode: 'contour',
    seed: 'BEIBU-2026',
    title: '未命名情绪',
    intensity: 0.62,
    order: 0.54,
    warmth: 0.42,
    distance: 0.48,
    flow: 0.66,
    time: 0.35,
  })
  const [history, setHistory] = useState<EmotionState[]>([])
  const [future, setFuture] = useState<EmotionState[]>([])
  const [saved, setSaved] = useState<EmotionPrintRecord[]>([])
  const posterRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    labDb.emotionPrints.orderBy('createdAt').reverse().toArray().then(setSaved).catch(() => {})
  }, [])

  const commit = (patch: Partial<EmotionState>) => {
    setHistory(h => [...h.slice(-24), state])
    setFuture([])
    setState(prev => ({ ...prev, ...patch }))
  }

  const undo = () => {
    if (!history.length) return
    const prev = history[history.length - 1]
    setHistory(h => h.slice(0, -1))
    setFuture(f => [state, ...f])
    setState(prev)
  }

  const redo = () => {
    if (!future.length) return
    const next = future[0]
    setFuture(f => f.slice(1))
    setHistory(h => [...h, state])
    setState(next)
  }

  const randomize = () => {
    const words = ['潮汐', '暮色', '余温', '失焦', '回声', '迟疑', '初雪', '静默']
    commit({
      seed: `${words[Math.floor(Math.random() * words.length)]}-${Math.floor(Math.random() * 9000 + 1000)}`,
      intensity: +(0.25 + Math.random() * 0.7).toFixed(2),
      order: +(0.15 + Math.random() * 0.8).toFixed(2),
      warmth: +(0.1 + Math.random() * 0.85).toFixed(2),
      distance: +(0.2 + Math.random() * 0.7).toFixed(2),
      flow: +(0.15 + Math.random() * 0.8).toFixed(2),
      time: +(0.1 + Math.random() * 0.8).toFixed(2),
    })
  }

  const artwork = useMemo(() => {
    const W = 600, H = 760
    const pad = Math.round(36 + state.distance * 74)
    const iw = W - pad * 2
    const ih = H - pad * 2 - 100
    const ox = pad, oy = pad
    const rand = rng(hashSeed(state.seed))
    const noise2D = createNoise2D(rand)

    const primary = mixHex(colors[2], colors[3], state.warmth * 0.65)
    const secondary = mixHex(colors[3], colors[2], (1 - state.warmth) * 0.45)
    const ink = colors[4]
    const bg = mixHex(colors[0], '#EFE6D5', state.time * 0.45)
    const strokeW = 0.7 + state.intensity * 1.9
    const elements: React.ReactNode[] = []

    if (state.mode === 'contour') {
      const gw = 38, gh = 44
      const values = new Array<number>(gw * gh)
      const freq = 0.045 + (1 - state.order) * 0.065 + state.flow * 0.04
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          const n = noise2D(x * freq, y * freq)
          const cx = (x - gw / 2) / gw
          const cy = (y - gh / 2) / gh
          const dome = 1 - Math.hypot(cx, cy) * (1.2 + state.distance * 0.7)
          values[y * gw + x] = dome * state.order + n * (0.45 + state.intensity * 0.55)
        }
      }
      const levels = Math.round(6 + state.intensity * 10)
      const thresh = Array.from({ length: levels }, (_, i) => -0.6 + (i / levels) * 1.65)
      const polys = d3Contours().size([gw, gh]).thresholds(thresh)(values)
      polys.forEach((p, idx) => {
        p.coordinates.forEach((poly, pi) => {
          const d = geoPathToSvgD(poly, iw / (gw - 1), ih / (gh - 1), ox, oy)
          const isAccent = idx === Math.floor(levels * 0.58)
          elements.push(
            <path
              key={`c-${idx}-${pi}`}
              d={d}
              fill="none"
              stroke={isAccent ? secondary : idx % 2 === 0 ? primary : ink}
              strokeWidth={isAccent ? strokeW * 1.35 : strokeW * 0.72}
              opacity={0.35 + (idx / levels) * 0.55}
            />
          )
        })
      })
    } else if (state.mode === 'fluid') {
      const lines = Math.round(14 + state.intensity * 26)
      for (let i = 0; i < lines; i++) {
        let x = ox + (i / lines) * iw
        let y = oy + rand() * ih * 0.25
        let d = `M${x.toFixed(1)},${y.toFixed(1)}`
        for (let s = 0; s < 55; s++) {
          const a = noise2D(x * 0.004 * (0.6 + state.flow), y * 0.004) * Math.PI * (0.8 + (1 - state.order) * 1.6) + Math.PI * 0.45
          x += Math.cos(a) * 10
          y += Math.sin(a) * 10
          if (x < ox || x > ox + iw || y < oy || y > oy + ih) break
          d += ` L${x.toFixed(1)},${y.toFixed(1)}`
        }
        elements.push(
          <path key={`f-${i}`} d={d} fill="none" stroke={i % 5 === 0 ? secondary : primary} strokeWidth={strokeW} opacity={0.45 + rand() * 0.4} />
        )
      }
    } else if (state.mode === 'halftone') {
      const cols = Math.round(10 + state.order * 12)
      const rows = Math.round(cols * (ih / iw))
      const cw = iw / cols, ch = ih / rows
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const n = noise2D(c * 0.22, r * 0.22) * 0.5 + 0.5
          const rad = Math.max(1, n * Math.min(cw, ch) * (0.28 + state.intensity * 0.26))
          elements.push(
            <circle
              key={`h-${r}-${c}`}
              cx={ox + c * cw + cw / 2 + (rand() - 0.5) * (1 - state.order) * 10}
              cy={oy + r * ch + ch / 2 + (rand() - 0.5) * (1 - state.order) * 10}
              r={rad}
              fill={n > 0.65 ? secondary : n > 0.35 ? primary : ink}
              opacity={0.78}
            />
          )
        }
      }
    } else if (state.mode === 'wave') {
      const bands = Math.round(10 + state.intensity * 18)
      for (let i = 0; i < bands; i++) {
        const by = oy + (i / (bands - 1)) * ih
        let d = `M${ox},${by}`
        for (let x = 0; x <= iw; x += 12) {
          const amp = (14 + state.flow * 58) * (0.4 + noise2D(x * 0.008, i * 0.4) * 0.6)
          const y = by + Math.sin(x * 0.015 + i * 0.55) * amp
          d += ` L${ox + x},${y.toFixed(1)}`
        }
        elements.push(
          <path key={`w-${i}`} d={d} fill="none" stroke={i === Math.floor(bands / 2) ? secondary : primary} strokeWidth={strokeW} opacity={0.45 + (i / bands) * 0.45} />
        )
      }
    } else if (state.mode === 'geometry') {
      const count = Math.round(5 + state.intensity * 10)
      for (let i = 0; i < count; i++) {
        const w = (0.14 + rand() * 0.44) * iw
        const h = (0.1 + rand() * 0.42) * ih
        const snap = state.order > 0.5 ? 24 : 1
        const x = ox + Math.round(((rand() * (iw - w)) / snap)) * snap
        const y = oy + Math.round(((rand() * (ih - h)) / snap)) * snap
        const col = [primary, secondary, colors[1], ink][Math.floor(rand() * 4)]
        if (rand() > 0.5) {
          elements.push(<rect key={`g-${i}`} x={x} y={y} width={w} height={h} fill={col} opacity={0.42 + rand() * 0.48} />)
        } else {
          elements.push(<circle key={`g-${i}`} cx={x + w / 2} cy={y + w / 2} r={Math.min(w, h) / 2} fill={col} opacity={0.42 + rand() * 0.48} />)
        }
      }
    } else if (state.mode === 'strokes') {
      const n = Math.round(7 + state.intensity * 16)
      for (let i = 0; i < n; i++) {
        const x1 = ox + rand() * iw
        const y1 = oy + rand() * ih
        const len = 80 + state.flow * 220
        const ang = state.order > 0.65 ? (Math.round(rand() * 3) * Math.PI) / 4 : rand() * Math.PI * 2
        const x2 = x1 + Math.cos(ang) * len
        const y2 = y1 + Math.sin(ang) * len
        elements.push(
          <line key={`s-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 4 === 0 ? secondary : i % 2 === 0 ? primary : ink} strokeWidth={4 + rand() * 18 * state.intensity} strokeLinecap="round" opacity={0.62} />
        )
      }
    } else if (state.mode === 'ink') {
      const drops = Math.round(3 + state.intensity * 5)
      for (let i = 0; i < drops; i++) {
        const cx = ox + iw * (0.2 + rand() * 0.6)
        const cy = oy + ih * (0.2 + rand() * 0.6)
        for (let ring = 0; ring < 5; ring++) {
          const baseR = (28 + ring * 22) * (0.7 + state.flow * 0.6)
          let d = ''
          for (let a = 0; a <= 48; a++) {
            const ang = (a / 48) * Math.PI * 2
            const r = baseR + noise2D(Math.cos(ang) * 1.6 + i * 4, Math.sin(ang) * 1.6 + ring) * 28 * (1 - state.order * 0.6)
            const px = cx + Math.cos(ang) * r
            const py = cy + Math.sin(ang) * r
            d += `${a === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`
          }
          d += 'Z'
          elements.push(
            <path key={`ik-${i}-${ring}`} d={d} fill={i % 2 === 0 ? primary : secondary} opacity={0.09 + (4 - ring) * 0.04} />
          )
        }
      }
    } else {
      const chars = [...(state.title || '情绪')]
      chars.forEach((ch, idx) => {
        const x = ox + iw * (0.2 + rand() * 0.6)
        const y = oy + ih * (0.24 + (idx / Math.max(1, chars.length)) * 0.56)
        const size = 90 + state.intensity * 130
        const rot = (rand() - 0.5) * (1 - state.order) * 70
        elements.push(
          <text
            key={`tp-${idx}`}
            x={x}
            y={y}
            fill={idx % 2 === 0 ? primary : secondary}
            fontSize={size}
            fontFamily="Songti SC, STSong, serif"
            opacity={0.78}
            transform={`rotate(${rot.toFixed(1)} ${x} ${y})`}
            textAnchor="middle"
          >
            {ch}
          </text>
        )
      })
    }

    return { W, H, bg, ink, pad, elements }
  }, [state, colors])

  const saveToCollection = async () => {
    const rec: EmotionPrintRecord = {
      id: `ep-${Date.now()}`,
      code: `EP-2026-${String(saved.length + 1).padStart(3, '0')}`,
      mode: state.mode,
      seed: state.seed,
      title: state.title,
      params: {
        intensity: state.intensity,
        order: state.order,
        warmth: state.warmth,
        distance: state.distance,
        flow: state.flow,
        time: state.time,
      },
      paletteColors: [...colors],
      thumbnail: '',
      createdAt: Date.now(),
    }
    try {
      await labDb.emotionPrints.put(rec)
    } catch {}
    setSaved(prev => [rec, ...prev])
    notify(`已印制收藏 ${rec.code}`)
  }

  const exportPng = async () => {
    if (posterRef.current) {
      await exportElementPng(posterRef.current, `yuye-emotion-${state.seed}.png`, 3)
      notify('已导出高清海报 PNG')
    }
  }

  return (
    <StudioShell
      id="emotion"
      variant={tab === 'saved' ? 'wide' : 'atelier'}
      controlsTitle="印制参数"
      tabs={[
        { id: 'studio', label: '印制台' },
        { id: 'saved', label: `收藏夹 · ${saved.length}` },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as 'studio' | 'saved')}
      mobilePrimaryAction={
        tab === 'studio' ? (
          <button type="button" className="lab-btn" onClick={randomize}>
            <RefreshCw className="icon" style={{ width: 16, height: 16 }} />
            随机印制
          </button>
        ) : undefined
      }
      controls={
        tab === 'studio' ? (
          <>
            <PaletteSyncBar onApply={() => { setColors([...activePalette.colors]); notify('已同步当前配色') }} />

            <div className="ctrl-group">
              <span className="ctrl-label">印制形式</span>
              <div className="seg-row">
                {MODES.map(m => (
                  <button key={m.id} type="button" className={`seg-btn${state.mode === m.id ? ' is-active' : ''}`} onClick={() => commit({ mode: m.id })}>
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <Slider label="情绪强度" value={Math.round(state.intensity * 100)} min={0} max={100} step={2} onChange={v => commit({ intensity: v / 100 })} />
            <Slider label="秩序程度" value={Math.round(state.order * 100)} min={0} max={100} step={2} onChange={v => commit({ order: v / 100 })} />
            <Slider label="冷暖倾向" value={Math.round(state.warmth * 100)} min={0} max={100} step={2} onChange={v => commit({ warmth: v / 100 })} />

            <Collapsible title="疏离、流动、时间与种子">
              <Slider label="疏离程度" value={Math.round(state.distance * 100)} min={0} max={100} step={2} onChange={v => commit({ distance: v / 100 })} />
              <Slider label="流动程度" value={Math.round(state.flow * 100)} min={0} max={100} step={2} onChange={v => commit({ flow: v / 100 })} />
              <Slider label="时间感" value={Math.round(state.time * 100)} min={0} max={100} step={2} onChange={v => commit({ time: v / 100 })} />
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="ep-title">作品标题</label>
                <input id="ep-title" className="ctrl-input" value={state.title} onChange={e => setState(prev => ({ ...prev, title: e.target.value }))} />
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="ep-seed">随机种子</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input id="ep-seed" className="ctrl-input mono" value={state.seed} onChange={e => setState(prev => ({ ...prev, seed: e.target.value }))} />
                  <button type="button" className="icon-btn is-bordered" aria-label="随机生成" onClick={randomize}>
                    <RefreshCw className="icon" style={{ width: 16, height: 16 }} />
                  </button>
                </div>
              </div>
            </Collapsible>

            <div className="btn-row">
              <button type="button" className="lab-btn" disabled={!history.length} onClick={undo} aria-label="撤销">
                <Undo2 className="icon" style={{ width: 16, height: 16 }} />
              </button>
              <button type="button" className="lab-btn" disabled={!future.length} onClick={redo} aria-label="重做">
                <Redo2 className="icon" style={{ width: 16, height: 16 }} />
              </button>
              <button type="button" className="lab-btn" onClick={() => void saveToCollection()}>
                <Bookmark className="icon" style={{ width: 16, height: 16 }} />
                收藏
              </button>
            </div>

            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={() => void exportPng()}>
                <Download className="icon" style={{ width: 16, height: 16 }} />
                导出 PNG
              </button>
              <button
                type="button"
                className="lab-btn"
                onClick={() => {
                  const svg = posterRef.current?.querySelector('svg')
                  if (svg) {
                    downloadSvgString(new XMLSerializer().serializeToString(svg), `yuye-emotion-${state.seed}.svg`)
                    notify('已导出矢量 SVG')
                  }
                }}
              >
                导出 SVG
              </button>
            </div>
          </>
        ) : undefined
      }
      guide={<p>以「d3-contour」等高线与「simplex-noise」程序化算法生成具有印刷价值的海报作品，支持六维情绪参数实时联动、撤销重做、种子复现、本地收藏以及高清 PNG 与矢量 SVG 双格式导出。</p>}
    >
      {tab === 'studio' ? (
        <div className="studio-stage is-neutral">
          <div ref={posterRef} style={{ width: '100%', maxWidth: 480, background: artwork.bg, borderRadius: 12, overflow: 'hidden', boxShadow: 'var(--shadow-soft)' }}>
            <svg viewBox={`0 0 ${artwork.W} ${artwork.H}`} xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 'auto' }}>
              <rect width={artwork.W} height={artwork.H} fill={artwork.bg} />
              {artwork.elements}
              <line x1={artwork.pad} y1={artwork.H - 96} x2={artwork.W - artwork.pad} y2={artwork.H - 96} stroke={`${artwork.ink}28`} strokeWidth="1" />
              <text x={artwork.pad} y={artwork.H - 58} fill={artwork.ink} fontSize="24" fontWeight="500" fontFamily="IBM Plex Sans, Yuye Text SC, sans-serif">
                {state.title}
              </text>
              <text x={artwork.W - artwork.pad} y={artwork.H - 58} fill={`${artwork.ink}99`} fontSize="15" fontFamily="DM, sans-serif" textAnchor="end">
                {state.seed} · {MODES.find(m => m.id === state.mode)?.label}
              </text>
              <text x={artwork.pad} y={artwork.H - 28} fill={`${artwork.ink}88`} fontSize="14" fontFamily="DM, sans-serif">
                YUYE LAB · {Math.round(state.intensity * 100)}/{Math.round(state.order * 100)}/{Math.round(state.warmth * 100)}
              </text>
            </svg>
          </div>
        </div>
      ) : (
        <div style={{ padding: '28px 0' }}>
          {saved.length === 0 ? (
            <div style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '56px 24px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 16 }}>
              还没有收藏印张。在印制台调整参数后点击「收藏」。
            </div>
          ) : (
            <div className="palette-archive-grid">
              {saved.map(rec => (
                <div key={rec.id} className="palette-specimen" style={{ cursor: 'default' }}>
                  <div className="palette-specimen-bar" style={{ height: 56 }}>
                    {rec.paletteColors.map((c, i) => <i key={i} style={{ background: c }} />)}
                  </div>
                  <div className="palette-specimen-foot">
                    <strong>{rec.title}</strong>
                    <span>{rec.code}</span>
                  </div>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="seg-btn"
                      onClick={() => {
                        setState({ mode: rec.mode as PrintMode, seed: rec.seed, title: rec.title, ...rec.params })
                        setColors([...rec.paletteColors])
                        setTab('studio')
                      }}
                    >
                      载入
                    </button>
                    <button
                      type="button"
                      className="seg-btn"
                      aria-label="删除印张"
                      onClick={async () => {
                        await labDb.emotionPrints.delete(rec.id)
                        setSaved(prev => prev.filter(s => s.id !== rec.id))
                      }}
                    >
                      <Trash2 className="icon" style={{ width: 15, height: 15 }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </StudioShell>
  )
}
