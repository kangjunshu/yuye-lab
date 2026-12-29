import { useEffect, useRef, useState } from 'react'
import { Copy, Download, Heart, Lock, RefreshCw, Trash2, Unlock, Upload } from 'lucide-react'
import { Vibrant } from 'node-vibrant/browser'
import { COLOR_ROLES, type LabPalette } from '../data/palettes'
import { SAMPLE_PHOTOS } from '../registry'
import { useLab } from '../state/labStore'
import {
  contrastRatio,
  exportPaletteTokens,
  extractColorsFromImageData,
  generateHarmonyPalette,
  generateOklchScale,
  hexToOklch,
  hexToOklchString,
  oklchToHex,
  readableInkOn,
  simulateColorBlindness,
  type CvdMode,
} from '../utils/color'
import { downloadCanvasPng, loadImage, readFileAsDataUrl } from '../utils/export'
import { StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'
import { ColorPickerPopover } from '../components/ui/ColorPickerPopover'

type Tab = 'archive' | 'generate' | 'extract' | 'preview' | 'poster'

interface SemanticSwatch {
  role: string
  hex: string
}

export function ChromatLab() {
  const {
    activePalette,
    allPalettes,
    favorites,
    customPalettes,
    setActivePalette,
    toggleFavorite,
    saveCustomPalette,
    deleteCustomPalette,
    notify,
    navigate,
  } = useLab()

  const [tab, setTab] = useState<Tab>('archive')
  const [filterFav, setFilterFav] = useState(false)
  const [editColors, setEditColors] = useState<string[]>([...activePalette.colors])
  const [locked, setLocked] = useState<boolean[]>([false, false, false, false, false])
  const [customName, setCustomName] = useState('无名海岸')
  const [customNote, setCustomNote] = useState('由 OKLCH 调色盘生成的原创组合。')
  const [selectedIdx, setSelectedIdx] = useState(2)
  const [posterLayout, setPosterLayout] = useState<'swiss' | 'specimen' | 'horizon'>('swiss')
  const [extractSrc, setExtractSrc] = useState(SAMPLE_PHOTOS[0].src)
  const [extracted, setExtracted] = useState<string[]>([...activePalette.colors])
  const [vibrantSwatches, setVibrantSwatches] = useState<SemanticSwatch[]>([])
  const [cvd, setCvd] = useState<CvdMode>('none')
  const posterRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    setEditColors([...activePalette.colors])
  }, [activePalette])

  const copyText = (text: string, label?: string) => {
    void navigator.clipboard?.writeText(text)
    notify(label || `已复制 ${text}`)
  }

  const doRandom = () => {
    const next = generateHarmonyPalette(editColors.map((c, i) => (locked[i] ? c : null)))
    setEditColors(next)
  }

  useEffect(() => {
    if (tab !== 'generate') return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault()
        doRandom()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const runExtract = async (src: string) => {
    setExtractSrc(src)
    try {
      const img = await loadImage(src)
      const c = document.createElement('canvas')
      c.width = 160
      c.height = 160
      const ctx = c.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, 160, 160)
      const data = ctx.getImageData(0, 0, 160, 160).data
      setExtracted(extractColorsFromImageData(data, 5))
    } catch {
      notify('图片读取失败')
    }

    try {
      const pal = await Vibrant.from(src).getPalette()
      const semanticOrder: [string, keyof typeof pal][] = [
        ['Vibrant', 'Vibrant'],
        ['LightVibrant', 'LightVibrant'],
        ['DarkVibrant', 'DarkVibrant'],
        ['Muted', 'Muted'],
        ['LightMuted', 'LightMuted'],
        ['DarkMuted', 'DarkMuted'],
      ]
      const list: SemanticSwatch[] = []
      for (const [role, k] of semanticOrder) {
        const sw = pal[k]
        if (sw?.hex) list.push({ role, hex: sw.hex.toUpperCase() })
      }
      setVibrantSwatches(list)
    } catch {
      setVibrantSwatches([])
    }
  }

  useEffect(() => {
    if (tab === 'extract') void runExtract(extractSrc)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const savePalette = (colors: string[], name: string, note: string) => {
    const p: LabPalette = {
      id: `custom-${Date.now()}`,
      code: `UC-${String(customPalettes.length + 1).padStart(2, '0')}`,
      name: name.trim() || '未命名配色',
      note: note.trim() || '个人保存配色',
      category: '海雾',
      colors: colors.slice(0, 5) as [string, string, string, string, string],
    }
    saveCustomPalette(p)
    notify(`已收藏「${p.name}」`)
  }

  const adoptVibrantPalette = () => {
    if (vibrantSwatches.length === 0) return
    const pick = (role: string, fallback: string) => vibrantSwatches.find(s => s.role === role)?.hex || fallback
    const combo = [
      pick('LightMuted', extracted[0] || '#F4F2EE'),
      pick('Muted', extracted[1] || '#CFD9E0'),
      pick('Vibrant', extracted[2] || '#244A6E'),
      pick('LightVibrant', extracted[3] || '#D18C6D'),
      pick('DarkMuted', extracted[4] || '#18212B'),
    ]
    savePalette(combo, customName || '语义取色', '由 node-vibrant 语义聚类提取。')
  }

  useEffect(() => {
    if (tab !== 'poster') return
    const c = posterRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const W = 1200, H = 1600
    c.width = W
    c.height = H
    const [bg, surface, primary, accent, ink] = activePalette.colors

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    if (posterLayout === 'swiss') {
      ctx.fillStyle = surface
      ctx.fillRect(72, 72, W - 144, 620)
      ctx.fillStyle = primary
      ctx.fillRect(72, 72, (W - 144) * 0.56, 620)
      ctx.fillStyle = accent
      ctx.fillRect(72 + (W - 144) * 0.56, 72, (W - 144) * 0.24, 620)
      ctx.fillStyle = ink
      ctx.fillRect(72 + (W - 144) * 0.8, 72, (W - 144) * 0.2, 620)
      ctx.fillStyle = ink
      ctx.font = '500 24px "DM", sans-serif'
      ctx.fillText(`YUYE LAB · ${activePalette.code}`, 72, 790)
      ctx.font = '500 92px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(activePalette.name, 72, 920)
      ctx.fillStyle = `${ink}BB`
      ctx.font = '400 30px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(activePalette.note, 72, 992)
    } else if (posterLayout === 'specimen') {
      const gap = 18
      const barH = 196
      activePalette.colors.forEach((col, i) => {
        const y = 72 + i * (barH + gap)
        ctx.fillStyle = col
        ctx.fillRect(72, y, W - 144, barH)
        ctx.fillStyle = readableInkOn(col)
        ctx.font = '400 26px ui-monospace, monospace'
        ctx.fillText(col, 108, y + barH - 36)
        ctx.font = '500 22px "IBM Plex Sans", "Yuye Text SC", sans-serif'
        ctx.fillText(COLOR_ROLES[i], 108, y + 52)
      })
      ctx.fillStyle = ink
      ctx.font = '500 66px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(activePalette.name, 72, 1280)
    } else {
      const bands = [primary, accent, surface, bg, ink]
      bands.forEach((col, i) => {
        const h = [480, 220, 280, 260, 360][i]
        const y = [0, 480, 700, 980, 1240][i]
        ctx.fillStyle = col
        ctx.fillRect(0, y, W, h)
      })
      ctx.fillStyle = readableInkOn(ink)
      ctx.font = '500 78px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(activePalette.name, 72, 1410)
      ctx.font = '400 24px "DM", sans-serif'
      ctx.fillText(`${activePalette.code}  ·  ${activePalette.colors.join('   ')}`, 72, 1478)
    }

    if (posterLayout !== 'horizon') {
      const chipW = (W - 144 - 4 * 16) / 5
      activePalette.colors.forEach((col, i) => {
        const x = 72 + i * (chipW + 16)
        ctx.fillStyle = col
        ctx.fillRect(x, 1340, chipW, 120)
        ctx.fillStyle = ink
        ctx.font = '400 22px ui-monospace, monospace'
        ctx.fillText(col, x, 1496)
      })
    }
    ctx.fillStyle = posterLayout === 'horizon' ? readableInkOn(ink) : `${ink}88`
    ctx.font = '400 20px "DM", sans-serif'
    ctx.fillText('YUYE LAB CHROMAT ARCHIVE', 72, 1554)
  }, [activePalette, posterLayout, tab])

  const displayList = filterFav ? allPalettes.filter(p => favorites.includes(p.id)) : allPalettes
  const selOklch = hexToOklch(editColors[selectedIdx] || '#1F4A73')
  const isFav = favorites.includes(activePalette.id)
  const primaryScale = generateOklchScale(activePalette.colors[2])

  const generateControls = (
    <>
      <div className="ctrl-group">
        <span className="ctrl-label">当前槽位：{COLOR_ROLES[selectedIdx]}</span>
        <ColorPickerPopover
          label={COLOR_ROLES[selectedIdx]}
          color={editColors[selectedIdx]}
          onChange={hex => setEditColors(prev => prev.map((c, idx) => (idx === selectedIdx ? hex : c)))}
        />
      </div>
      <Slider
        label="明度 L (OKLCH)"
        value={Math.round(selOklch.l * 100)}
        min={8}
        max={98}
        formatValue={v => `${v}%`}
        onChange={v =>
          setEditColors(prev =>
            prev.map((c, idx) => (idx === selectedIdx ? oklchToHex({ ...selOklch, l: v / 100 }) : c))
          )
        }
      />
      <Slider
        label="彩度 C (OKLCH)"
        value={+(selOklch.c.toFixed(2))}
        min={0}
        max={0.32}
        step={0.01}
        formatValue={v => v.toFixed(2)}
        onChange={v =>
          setEditColors(prev =>
            prev.map((c, idx) => (idx === selectedIdx ? oklchToHex({ ...selOklch, c: v }) : c))
          )
        }
      />
      <Slider
        label="色相 H (OKLCH)"
        value={selOklch.h}
        min={0}
        max={360}
        formatValue={v => `${v}°`}
        onChange={v =>
          setEditColors(prev =>
            prev.map((c, idx) => (idx === selectedIdx ? oklchToHex({ ...selOklch, h: v }) : c))
          )
        }
      />
      <div className="ctrl-group">
        <label className="ctrl-label" htmlFor="pal-name">配色名称</label>
        <input id="pal-name" className="ctrl-input" value={customName} onChange={e => setCustomName(e.target.value)} />
      </div>
      <div className="ctrl-group">
        <label className="ctrl-label" htmlFor="pal-note">简短注解</label>
        <textarea id="pal-note" className="ctrl-textarea" value={customNote} onChange={e => setCustomNote(e.target.value)} />
      </div>
      <button type="button" className="lab-btn is-primary" onClick={() => savePalette(editColors, customName, customNote)}>
        保存并设为当前配色
      </button>
    </>
  )

  return (
    <StudioShell
      id="chromat"
      variant="wide"
      tabs={[
        { id: 'archive', label: '档案' },
        { id: 'generate', label: '调色生成' },
        { id: 'extract', label: '图片取色' },
        { id: 'preview', label: '对比预览' },
        { id: 'poster', label: '海报联动' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as Tab)}
      guide={
        <p>
          现已集成 <strong>node-vibrant</strong> 语义取色、<strong>culori</strong> 色盲模拟（Protan/Deutan/Tritan）及 <code>50–950</code> OKLCH 感知均匀色阶，并支持一键导出 CSS Variables、Tailwind v4 <code>@theme</code> 与 JSON Design Tokens。
        </p>
      }
    >
      {/* Neutral Color Stage */}
      <section className="chromat-stage-wrap">
        <div className="chromat-hero">
          <div className="chromat-bars">
            {activePalette.colors.map((c, i) => {
              const shown = simulateColorBlindness(c, cvd)
              const ink = readableInkOn(shown)
              return (
                <button
                  key={`${c}-${i}`}
                  type="button"
                  className="chromat-bar"
                  style={{ background: shown, color: ink }}
                  onClick={() => copyText(c)}
                >
                  <span className="role">{COLOR_ROLES[i]}</span>
                  <div>
                    <div className="hex">{c}</div>
                    <div className="oklch">{hexToOklchString(c)}</div>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="chromat-meta">
            <div>
              <div className="chromat-code">
                {activePalette.code} · {activePalette.category}{cvd !== 'none' ? ` · 模拟 ${cvd}` : ''}
              </div>
              <h2>{activePalette.name}</h2>
              <p>{activePalette.note}</p>
            </div>

            <div className="btn-row">
              <button
                type="button"
                className={`lab-btn${isFav ? ' is-active' : ''}`}
                onClick={() => toggleFavorite(activePalette.id)}
              >
                <Heart className="icon" style={{ width: 16, height: 16, fill: isFav ? 'currentColor' : 'none' }} />
                {isFav ? '已收藏' : '收藏'}
              </button>
              <button
                type="button"
                className="lab-btn"
                onClick={() => copyText(activePalette.colors.join(', '), '已复制 5 个色值')}
              >
                <Copy className="icon" style={{ width: 16, height: 16 }} />
                复制整组
              </button>
              <button type="button" className="lab-btn is-primary" onClick={() => navigate('/emotion')}>
                用于情绪印刷
              </button>
            </div>
          </div>

          {/* Token Export Bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 14, borderTop: '1px solid var(--line)', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--muted)', marginRight: 6 }}>一键导出 Design Tokens</span>
            {([
              ['css', 'CSS Variables'],
              ['tailwind', 'Tailwind @theme'],
              ['json', 'JSON Tokens'],
            ] as const).map(([fmt, label]) => (
              <button
                key={fmt}
                type="button"
                className="seg-btn"
                onClick={() => copyText(exportPaletteTokens(activePalette, fmt), `已复制 ${label}`)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {tab === 'archive' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingTop: 4 }}>
            <div className="seg-row">
              <button type="button" className={`seg-btn${!filterFav ? ' is-active' : ''}`} onClick={() => setFilterFav(false)}>
                全部 · {allPalettes.length}
              </button>
              <button type="button" className={`seg-btn${filterFav ? ' is-active' : ''}`} onClick={() => setFilterFav(true)}>
                已收藏 · {favorites.length}
              </button>
            </div>
          </div>

          <div className="palette-archive-grid">
            {displayList.map(p => (
              <button
                key={p.id}
                type="button"
                className={`palette-specimen${p.id === activePalette.id ? ' is-active' : ''}`}
                onClick={() => {
                  setActivePalette(p)
                  notify(`已切换至「${p.name}」`)
                }}
              >
                <div className="palette-specimen-bar">
                  {p.colors.map((c, idx) => (
                    <i key={idx} style={{ background: c }} />
                  ))}
                </div>
                <div className="palette-specimen-foot">
                  <strong>{p.name}</strong>
                  <span>{p.code}</span>
                </div>
              </button>
            ))}
          </div>

          {customPalettes.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20 }}>
              <div className="ctrl-label" style={{ marginBottom: 12 }}>管理自建配色</div>
              <div className="btn-row">
                {customPalettes.map(cp => (
                  <button key={cp.id} type="button" className="seg-btn" onClick={() => deleteCustomPalette(cp.id)}>
                    <Trash2 className="icon" style={{ width: 14, height: 14, display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
                    删除 {cp.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'generate' && (
        <div className="studio-layout">
          <div className="studio-stage is-stretch">
            <div className="chromat-bars" style={{ minHeight: 340 }}>
              {editColors.map((col, i) => {
                const ink = readableInkOn(col)
                return (
                  <div
                    key={i}
                    className="chromat-bar"
                    style={{
                      background: col,
                      color: ink,
                      outline: selectedIdx === i ? `3px solid ${ink}` : 'none',
                      outlineOffset: -6,
                      cursor: 'pointer',
                    }}
                    onClick={() => setSelectedIdx(i)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="role">{COLOR_ROLES[i]}</span>
                      <button
                        type="button"
                        aria-label={locked[i] ? '解锁槽位' : '锁定槽位'}
                        style={{ color: ink, opacity: locked[i] ? 1 : 0.65, width: 36, height: 36, display: 'grid', placeItems: 'center' }}
                        onClick={e => {
                          e.stopPropagation()
                          setLocked(prev => prev.map((v, idx) => (idx === i ? !v : v)))
                        }}
                      >
                        {locked[i] ? <Lock className="icon" style={{ width: 16, height: 16 }} /> : <Unlock className="icon" style={{ width: 16, height: 16 }} />}
                      </button>
                    </div>
                    <div>
                      <div className="hex">{col}</div>
                      <div className="oklch">{hexToOklchString(col)}</div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={doRandom}>
                <RefreshCw className="icon" style={{ width: 16, height: 16 }} />
                随机生成（空格）
              </button>
            </div>
          </div>

          <aside className="studio-controls-desktop">{generateControls}</aside>
        </div>
      )}

      {tab === 'extract' && (
        <div className="studio-layout">
          <div className="studio-stage is-stretch">
            <div className="canvas-frame">
              <img src={extractSrc} alt="取色源图" style={{ width: '100%', maxHeight: 420, objectFit: 'cover', display: 'block' }} />
            </div>

            <div>
              <div className="ctrl-label" style={{ marginBottom: 8 }}>K-Means 主色聚类（点击复制）</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', minHeight: 82, borderRadius: 12, overflow: 'hidden' }}>
                {extracted.map((c, i) => (
                  <button
                    key={`${c}-${i}`}
                    type="button"
                    style={{ background: c, color: readableInkOn(c), fontSize: 13, fontFamily: 'var(--font-mono)', display: 'grid', placeItems: 'center', minHeight: 56 }}
                    onClick={() => copyText(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {vibrantSwatches.length > 0 && (
              <div>
                <div className="ctrl-label" style={{ marginBottom: 8 }}>node-vibrant 语义提取（Vibrant / Muted）</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
                  {vibrantSwatches.map(sw => (
                    <button
                      key={sw.role}
                      type="button"
                      style={{
                        background: sw.hex,
                        color: readableInkOn(sw.hex),
                        padding: '14px 12px',
                        borderRadius: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        textAlign: 'left',
                      }}
                      onClick={() => copyText(sw.hex)}
                    >
                      <span style={{ fontSize: 12, opacity: 0.86 }}>{sw.role}</span>
                      <span className="mono" style={{ fontSize: 13, fontWeight: 500 }}>{sw.hex}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <aside className="studio-controls-desktop">
            <div className="ctrl-group">
              <span className="ctrl-label">上传本地图片提取</span>
              <label className="file-label">
                <Upload className="icon" style={{ width: 16, height: 16 }} />
                选择照片
                <input
                  type="file"
                  accept="image/*"
                  onChange={async e => {
                    const f = e.target.files?.[0]
                    if (f) void runExtract(await readFileAsDataUrl(f, 800))
                  }}
                />
              </label>
            </div>
            <div className="ctrl-group">
              <span className="ctrl-label">内置样片</span>
              <div className="sample-strip">
                {SAMPLE_PHOTOS.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    className={`sample-thumb${extractSrc === s.src ? ' is-active' : ''}`}
                    onClick={() => void runExtract(s.src)}
                  >
                    <img src={s.src} alt={s.label} />
                  </button>
                ))}
              </div>
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="extract-name">保存为档案名称</label>
              <input id="extract-name" className="ctrl-input" value={customName} onChange={e => setCustomName(e.target.value)} />
            </div>
            <button
              type="button"
              className="lab-btn is-primary"
              onClick={adoptVibrantPalette}
            >
              采用语义色板
            </button>
            <button
              type="button"
              className="lab-btn"
              onClick={() => savePalette(extracted, customName, '从摄影作品中提取的五色关系。')}
            >
              保存 K-Means 五色
            </button>
          </aside>
        </div>
      )}

      {tab === 'preview' && (() => {
        const [bg, surface, primary, accent, ink] = activePalette.colors.map(c => simulateColorBlindness(c, cvd))
        const ratio = contrastRatio(activePalette.colors[4], activePalette.colors[0]).toFixed(2)
        const pRatio = contrastRatio(activePalette.colors[2], activePalette.colors[0]).toFixed(2)
        return (
          <div style={{ padding: '20px 0', display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontSize: 14, color: 'var(--muted)', marginRight: 4 }}>色觉无障碍模拟（culori）</span>
              {([
                ['none', '正常视觉'],
                ['protan', '红色盲 Protan'],
                ['deutan', '绿色盲 Deutan'],
                ['tritan', '蓝黄色盲 Tritan'],
              ] as const).map(([m, label]) => (
                <button key={m} type="button" className={`seg-btn${cvd === m ? ' is-active' : ''}`} onClick={() => setCvd(m)}>
                  {label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28 }}>
              <article style={{ background: bg, color: ink, borderRadius: 19, padding: 36, display: 'flex', flexDirection: 'column', gap: 20, border: `1px solid ${ink}18` }}>
                <div className="num" style={{ fontSize: 13.5, color: primary }}>
                  {activePalette.code} · 刊物版式预览
                </div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 36, lineHeight: 1.25 }}>
                  {activePalette.name}
                </h3>
                <p style={{ fontSize: 17, lineHeight: 1.88, opacity: 0.88 }}>
                  {activePalette.note} 好的色彩关系并非堆砌高饱和度，而是在克制的纸底之上，留出让眼睛停顿与呼吸的余地。
                </p>
                <div style={{ display: 'flex', gap: 12, marginTop: 'auto' }}>
                  <span style={{ padding: '10px 20px', background: primary, color: readableInkOn(primary), fontSize: 15, borderRadius: 8 }}>主操作按钮</span>
                  <span style={{ padding: '10px 20px', background: accent, color: readableInkOn(accent), fontSize: 15, borderRadius: 8 }}>强调标注</span>
                </div>
              </article>

              <div style={{ background: surface, color: ink, borderRadius: 19, padding: 36, display: 'flex', flexDirection: 'column', gap: 20, border: `1px solid ${ink}18` }}>
                <div style={{ fontSize: 15, fontWeight: 500 }}>WCAG 对比度校验</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `1px solid ${ink}22`, paddingBottom: 14 }}>
                  <span style={{ fontSize: 16 }}>墨色 / 底纸</span>
                  <strong className="num" style={{ fontSize: 32 }}>{ratio} : 1</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `1px solid ${ink}22`, paddingBottom: 14 }}>
                  <span style={{ fontSize: 16 }}>主色 / 底纸</span>
                  <strong className="num" style={{ fontSize: 32 }}>{pRatio} : 1</strong>
                </div>
                <p style={{ fontSize: 15.5, lineHeight: 1.75, opacity: 0.85 }}>
                  {parseFloat(ratio) >= 7
                    ? '正文对比度达到 AAA 标准，适合长篇阅读。'
                    : parseFloat(ratio) >= 4.5
                    ? '正文对比度达到 AA 标准，日常清晰易读。'
                    : '对比度偏低，建议加深墨色或提亮底纸。'}
                </p>
              </div>
            </div>

            {/* 11-step OKLCH tonal ramp */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 19, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
                <strong style={{ fontSize: 16, fontWeight: 500 }}>主色 50–950 OKLCH 感知均匀色阶（点击复制）</strong>
                <span className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>{activePalette.colors[2]}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))', gap: 6 }}>
                {primaryScale.map(s => (
                  <button
                    key={s.step}
                    type="button"
                    style={{
                      background: s.hex,
                      color: readableInkOn(s.hex),
                      borderRadius: 10,
                      padding: '16px 8px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                    }}
                    onClick={() => copyText(s.hex)}
                  >
                    <span className="num" style={{ fontSize: 12, fontWeight: 600 }}>{s.step}</span>
                    <span className="mono" style={{ fontSize: 12, opacity: 0.88 }}>{s.hex}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
      })()}

      {tab === 'poster' && (
        <div className="studio-layout">
          <div className="studio-stage is-neutral">
            <div className="canvas-frame" style={{ maxWidth: 460 }}>
              <canvas ref={posterRef} />
            </div>
          </div>
          <aside className="studio-controls-desktop">
            <div className="ctrl-group">
              <span className="ctrl-label">海报版式</span>
              <div className="seg-row">
                {([
                  ['swiss', '瑞士色块'],
                  ['specimen', '色卡标本'],
                  ['horizon', '地平线'],
                ] as const).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`seg-btn${posterLayout === k ? ' is-active' : ''}`}
                    onClick={() => setPosterLayout(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="lab-btn is-primary"
              onClick={() => {
                if (posterRef.current) {
                  downloadCanvasPng(posterRef.current, `yuye-chromat-${activePalette.code}.png`)
                  notify('已导出高清海报 PNG')
                }
              }}
            >
              <Download className="icon" style={{ width: 16, height: 16 }} />
              导出 1200×1600 PNG
            </button>

            <div className="ctrl-group" style={{ paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <span className="ctrl-label">将配色带入其他实验</span>
              <div className="btn-row">
                {[
                  ['字间', '/kerning'],
                  ['序章书店', '/preface'],
                  ['文字天气', '/weather'],
                  ['情绪印刷', '/emotion'],
                  ['风的形状', '/wind'],
                  ['声形', '/soundform'],
                  ['织纹构成', '/pattern'],
                ].map(([label, path]) => (
                  <button key={path} type="button" className="seg-btn" onClick={() => navigate(path)}>
                    {label} →
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </StudioShell>
  )
}
