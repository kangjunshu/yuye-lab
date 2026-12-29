import { useMemo, useRef, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { useLab } from '../state/labStore'
import { downloadSvgString, exportElementPng } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'

function mulberry32(a: number) {
  return () => {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function PatternLab() {
  const { activePalette, notify } = useLab()
  const [tab, setTab] = useState<'weave' | 'bauhaus' | 'seal'>('weave')
  const [weave, setWeave] = useState<'seigaiha' | 'ice' | 'hemp' | 'fret'>('seigaiha')
  const [scale, setScale] = useState(48)
  const [strokeW, setStrokeW] = useState(1.2)
  const [seed, setSeed] = useState(2026)
  const [sealText, setSealText] = useState('裕野')
  const [sealStyle, setSealStyle] = useState<'zhu' | 'bai'>('zhu')
  const [sealShape, setSealShape] = useState<'square' | 'round'>('square')
  const [colors, setColors] = useState<[string, string, string, string, string]>([...activePalette.colors])
  const svgWrapRef = useRef<HTMLDivElement>(null)

  const bauhausShapes = useMemo(() => {
    const rand = mulberry32(seed)
    const cols = [colors[1], colors[2], colors[3], colors[4]]
    return Array.from({ length: 14 }, (_, i) => ({
      id: i,
      kind: rand() > 0.55 ? 'circle' : rand() > 0.3 ? 'rect' : 'arc',
      x: Math.floor(rand() * 5) * 100,
      y: Math.floor(rand() * 7) * 100,
      w: (Math.floor(rand() * 2) + 1) * 100,
      h: (Math.floor(rand() * 2) + 1) * 100,
      color: cols[Math.floor(rand() * cols.length)],
      opacity: 0.72 + rand() * 0.28,
    }))
  }, [seed, colors])

  const getSvgString = () => {
    const svg = svgWrapRef.current?.querySelector('svg')
    if (!svg) return ''
    return new XMLSerializer().serializeToString(svg)
  }

  const exportSvg = () => {
    const s = getSvgString()
    if (s) {
      downloadSvgString(s, `yuye-${tab}.svg`)
      notify('已导出矢量 SVG')
    }
  }

  return (
    <StudioShell
      id="pattern"
      variant="atelier"
      controlsTitle="构成参数"
      tabs={[
        { id: 'weave', label: '东方织纹' },
        { id: 'bauhaus', label: '包豪斯构成' },
        { id: 'seal', label: '极简印记' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as typeof tab)}
      mobilePrimaryAction={
        <button type="button" className="lab-btn" onClick={exportSvg}>
          <Download className="icon" style={{ width: 16, height: 16 }} />
          导出 SVG
        </button>
      }
      controls={
        <>
          <PaletteSyncBar onApply={() => { setColors([...activePalette.colors]); notify('已同步当前配色') }} />

          {tab === 'weave' && (
            <>
              <div className="seg-row">
                {([['seigaiha', '青海波'], ['ice', '冰裂'], ['hemp', '麻叶'], ['fret', '回纹']] as const).map(([k, l]) => (
                  <button key={k} type="button" className={`seg-btn${weave === k ? ' is-active' : ''}`} onClick={() => setWeave(k)}>
                    {l}
                  </button>
                ))}
              </div>
              <Slider label="单元尺度" value={scale} min={24} max={96} formatValue={v => `${v}px`} onChange={setScale} />
              <Slider label="线宽" value={strokeW} min={0.6} max={3} step={0.2} formatValue={v => v.toFixed(1)} onChange={setStrokeW} />
            </>
          )}

          {tab === 'bauhaus' && (
            <button type="button" className="lab-btn" onClick={() => setSeed(Math.floor(Math.random() * 99999))}>
              <RefreshCw className="icon" style={{ width: 16, height: 16 }} />
              随机种子 #{seed}
            </button>
          )}

          {tab === 'seal' && (
            <>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="seal-txt">印文（1–4 字）</label>
                <input id="seal-txt" className="ctrl-input" maxLength={4} value={sealText} onChange={e => setSealText(e.target.value)} />
              </div>
              <div className="seg-row">
                <button type="button" className={`seg-btn${sealStyle === 'zhu' ? ' is-active' : ''}`} onClick={() => setSealStyle('zhu')}>朱文</button>
                <button type="button" className={`seg-btn${sealStyle === 'bai' ? ' is-active' : ''}`} onClick={() => setSealStyle('bai')}>白文</button>
                <button type="button" className={`seg-btn${sealShape === 'square' ? ' is-active' : ''}`} onClick={() => setSealShape('square')}>方印</button>
                <button type="button" className={`seg-btn${sealShape === 'round' ? ' is-active' : ''}`} onClick={() => setSealShape('round')}>圆印</button>
              </div>
            </>
          )}

          <div className="btn-row">
            <button type="button" className="lab-btn is-primary" onClick={exportSvg}>
              <Download className="icon" style={{ width: 16, height: 16 }} />
              导出 SVG
            </button>
            <button
              type="button"
              className="lab-btn"
              onClick={async () => {
                if (svgWrapRef.current) {
                  await exportElementPng(svgWrapRef.current, `yuye-${tab}.png`, 3)
                  notify('已导出 PNG')
                }
              }}
            >
              导出 PNG
            </button>
          </div>
        </>
      }
      guide={<p>生成纯矢量 SVG 纹样、几何海报或极简藏书章，导出后可在 Figma、Illustrator 或印刷流程中无损缩放使用。</p>}
    >
      <div className="studio-stage is-neutral">
        <div
          ref={svgWrapRef}
          style={{
            width: '100%',
            maxWidth: tab === 'seal' ? 320 : tab === 'bauhaus' ? 440 : 680,
            background: tab === 'seal' ? 'transparent' : colors[0],
            padding: tab === 'seal' ? 48 : 0,
            display: 'grid',
            placeItems: 'center',
            boxShadow: tab === 'seal' ? 'none' : 'var(--shadow-soft)',
          }}
        >
          {tab === 'weave' && (
            <svg viewBox="0 0 600 400" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 'auto' }}>
              <defs>
                {weave === 'seigaiha' && (
                  <pattern id="pat" width={scale} height={scale / 2} patternUnits="userSpaceOnUse">
                    <rect width={scale} height={scale / 2} fill={colors[0]} />
                    <circle cx={scale / 2} cy={scale / 2} r={scale * 0.45} fill="none" stroke={colors[2]} strokeWidth={strokeW} />
                    <circle cx={scale / 2} cy={scale / 2} r={scale * 0.3} fill="none" stroke={colors[2]} strokeWidth={strokeW} opacity="0.7" />
                    <circle cx={0} cy={0} r={scale * 0.45} fill="none" stroke={colors[3]} strokeWidth={strokeW} opacity="0.65" />
                    <circle cx={scale} cy={0} r={scale * 0.45} fill="none" stroke={colors[3]} strokeWidth={strokeW} opacity="0.65" />
                  </pattern>
                )}
                {weave === 'ice' && (
                  <pattern id="pat" width={scale} height={scale} patternUnits="userSpaceOnUse">
                    <rect width={scale} height={scale} fill={colors[0]} />
                    <path d={`M0 0 L${scale * 0.6} ${scale * 0.35} L${scale} 0 M${scale * 0.6} ${scale * 0.35} L${scale * 0.3} ${scale} M0 ${scale * 0.55} L${scale * 0.6} ${scale * 0.35} L${scale} ${scale * 0.85}`} fill="none" stroke={colors[2]} strokeWidth={strokeW} />
                  </pattern>
                )}
                {weave === 'hemp' && (
                  <pattern id="pat" width={scale} height={scale} patternUnits="userSpaceOnUse">
                    <rect width={scale} height={scale} fill={colors[0]} />
                    <polygon points={`${scale / 2},0 ${scale},${scale / 2} ${scale / 2},${scale} 0,${scale / 2}`} fill="none" stroke={colors[2]} strokeWidth={strokeW} />
                    <line x1={0} y1={0} x2={scale} y2={scale} stroke={colors[3]} strokeWidth={strokeW * 0.7} />
                    <line x1={scale} y1={0} x2={0} y2={scale} stroke={colors[3]} strokeWidth={strokeW * 0.7} />
                  </pattern>
                )}
                {weave === 'fret' && (
                  <pattern id="pat" width={scale} height={scale} patternUnits="userSpaceOnUse">
                    <rect width={scale} height={scale} fill={colors[0]} />
                    <path d={`M0 ${scale * 0.2} H${scale * 0.8} V${scale * 0.8} H${scale * 0.2} V${scale * 0.45} H${scale * 0.55} V${scale * 0.6}`} fill="none" stroke={colors[2]} strokeWidth={strokeW} />
                  </pattern>
                )}
              </defs>
              <rect width="600" height="400" fill="url(#pat)" />
            </svg>
          )}

          {tab === 'bauhaus' && (
            <svg viewBox="0 0 500 700" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 'auto' }}>
              <rect width="500" height="700" fill={colors[0]} />
              {bauhausShapes.map(s =>
                s.kind === 'circle' ? (
                  <circle key={s.id} cx={s.x + s.w / 2} cy={s.y + s.w / 2} r={Math.min(s.w, 180) / 2} fill={s.color} opacity={s.opacity} />
                ) : (
                  <rect key={s.id} x={s.x} y={s.y} width={s.w} height={s.h} fill={s.color} opacity={s.opacity} />
                )
              )}
              <text x="36" y="652" fill={colors[4]} fontSize="20" fontFamily="DM, sans-serif">
                YUYE LAB · BAUHAUS #{seed}
              </text>
            </svg>
          )}

          {tab === 'seal' && (
            <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" style={{ width: 220, height: 220 }}>
              {sealShape === 'square' ? (
                <rect x="14" y="14" width="172" height="172" rx="8" fill={sealStyle === 'bai' ? '#A63A32' : 'none'} stroke="#A63A32" strokeWidth={sealStyle === 'zhu' ? 8 : 0} />
              ) : (
                <circle cx="100" cy="100" r="84" fill={sealStyle === 'bai' ? '#A63A32' : 'none'} stroke="#A63A32" strokeWidth={sealStyle === 'zhu' ? 8 : 0} />
              )}
              <text
                x="100"
                y="118"
                textAnchor="middle"
                fill={sealStyle === 'bai' ? '#F7F6F2' : '#A63A32'}
                fontFamily="Songti SC, STSong, serif"
                fontWeight="600"
                fontSize={sealText.length <= 2 ? 64 : 44}
                letterSpacing="4"
              >
                {sealText}
              </text>
            </svg>
          )}
        </div>
      </div>
    </StudioShell>
  )
}
