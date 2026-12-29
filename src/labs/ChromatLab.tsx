import { useEffect, useRef, useState } from 'react'
import { Copy, Download, Heart, Lock, RefreshCw, Trash2, Unlock, Upload } from 'lucide-react'
import { COLOR_ROLES, type LabPalette } from '../data/palettes'
import { SAMPLE_PHOTOS } from '../registry'
import { useLab } from '../state/labStore'
import {
  contrastRatio,
  extractColorsFromImageData,
  generateHarmonyPalette,
  hexToHsl,
  hexToOklchString,
  hslToHex,
  normalizeHex,
  readableInkOn,
} from '../utils/color'
import { downloadCanvasPng, loadImage, readFileAsDataUrl } from '../utils/export'
import { StudioShell } from '../components/StudioShell'

type Tab = 'archive' | 'generate' | 'extract' | 'preview' | 'poster'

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
  const [customNote, setCustomNote] = useState('由本地调色盘生成的原创组合。')
  const [selectedIdx, setSelectedIdx] = useState(2)
  const [posterLayout, setPosterLayout] = useState<'swiss' | 'specimen' | 'horizon'>('swiss')
  const [extractSrc, setExtractSrc] = useState(SAMPLE_PHOTOS[0].src)
  const [extracted, setExtracted] = useState<string[]>([...activePalette.colors])
  const posterRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    setEditColors([...activePalette.colors])
  }, [activePalette])

  const copyHex = (hex: string) => {
    void navigator.clipboard?.writeText(hex)
    notify(`已复制 ${hex}`)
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
      const colors = extractColorsFromImageData(data, 5)
      setExtracted(colors)
    } catch {
      notify('图片读取失败')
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

  // Draw HD Poster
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
      ctx.font = '500 22px "DM", sans-serif'
      ctx.fillText(`YUYE LAB · ${activePalette.code}`, 72, 780)
      ctx.font = '500 88px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(activePalette.name, 72, 910)
      ctx.fillStyle = `${ink}AA`
      ctx.font = '400 28px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(activePalette.note, 72, 980)
    } else if (posterLayout === 'specimen') {
      const gap = 18
      const barH = 196
      activePalette.colors.forEach((col, i) => {
        const y = 72 + i * (barH + gap)
        ctx.fillStyle = col
        ctx.fillRect(72, y, W - 144, barH)
        ctx.strokeStyle = `${ink}20`
        ctx.strokeRect(72, y, W - 144, barH)
        ctx.fillStyle = readableInkOn(col)
        ctx.font = '400 24px ui-monospace, monospace'
        ctx.fillText(col, 108, y + barH - 36)
        ctx.font = '400 20px "IBM Plex Sans", "Yuye Text SC", sans-serif'
        ctx.fillText(COLOR_ROLES[i], 108, y + 48)
      })
      ctx.fillStyle = ink
      ctx.font = '500 62px "IBM Plex Sans", "Yuye Text SC", sans-serif'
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
      ctx.font = '500 76px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(activePalette.name, 72, 1410)
      ctx.font = '400 24px "DM", sans-serif'
      ctx.fillText(`${activePalette.code}  ·  ${activePalette.colors.join('   ')}`, 72, 1476)
    }

    // Swatch chips footer for swiss/specimen
    if (posterLayout !== 'horizon') {
      const chipW = (W - 144 - 4 * 16) / 5
      activePalette.colors.forEach((col, i) => {
        const x = 72 + i * (chipW + 16)
        ctx.fillStyle = col
        ctx.fillRect(x, 1340, chipW, 120)
        ctx.strokeStyle = `${ink}20`
        ctx.strokeRect(x, 1340, chipW, 120)
        ctx.fillStyle = ink
        ctx.font = '400 20px ui-monospace, monospace'
        ctx.fillText(col, x, 1492)
      })
    }
    ctx.fillStyle = posterLayout === 'horizon' ? readableInkOn(ink) : `${ink}88`
    ctx.font = '400 18px "DM", sans-serif'
    ctx.fillText('YUYE LAB CHROMAT ARCHIVE · 2026', 72, 1554)
  }, [activePalette, posterLayout, tab])

  const displayList = filterFav ? allPalettes.filter(p => favorites.includes(p.id)) : allPalettes
  const selHsl = hexToHsl(editColors[selectedIdx] || '#1F4068')
  const isFav = favorites.includes(activePalette.id)

  return (
    <StudioShell
      id="chromat"
      fullWidth
      tabs={[
        { id: 'archive', label: '档案' },
        { id: 'generate', label: '生成' },
        { id: 'extract', label: '取色' },
        { id: 'preview', label: '预览' },
        { id: 'poster', label: '海报与联动' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as Tab)}
    >
      {/* Active palette large color stage */}
      <section className="chromat-hero">
        <div className="chromat-bars">
          {activePalette.colors.map((c, i) => {
            const ink = readableInkOn(c)
            return (
              <button
                key={`${c}-${i}`}
                type="button"
                className="chromat-bar"
                style={{ background: c, color: ink }}
                onClick={() => copyHex(c)}
              >
                <span className="role">{COLOR_ROLES[i]}</span>
                <div>
                  <div className="hex">{c}</div>
                  <div className="mono" style={{ fontSize: 10, opacity: 0.72, marginTop: 3, whiteSpace: 'nowrap' }}>
                    {hexToOklchString(c)}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="chromat-meta">
          <div>
            <div className="plate-num">
              {activePalette.code} · {activePalette.category}
            </div>
            <h2>{activePalette.name}</h2>
            <p style={{ marginTop: 10 }}>{activePalette.note}</p>
          </div>

          <div className="btn-row">
            <button
              type="button"
              className={`lab-btn${isFav ? ' is-active' : ''}`}
              onClick={() => toggleFavorite(activePalette.id)}
            >
              <Heart className="icon" style={{ width: 15, height: 15, fill: isFav ? 'currentColor' : 'none' }} />
              {isFav ? '已收藏' : '收藏'}
            </button>
            <button
              type="button"
              className="lab-btn"
              onClick={() => {
                void navigator.clipboard?.writeText(activePalette.colors.join(', '))
                notify('已复制 5 个色值')
              }}
            >
              <Copy className="icon" style={{ width: 15, height: 15 }} />
              复制整组
            </button>
            <button
              type="button"
              className="lab-btn is-primary"
              onClick={() => navigate('/weather')}
            >
              用于文字天气
            </button>
          </div>
        </div>
      </section>

      {tab === 'archive' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 22 }}>
            <div className="seg-row">
              <button type="button" className={`seg-btn${!filterFav ? ' is-active' : ''}`} onClick={() => setFilterFav(false)}>
                全部 · {allPalettes.length}
              </button>
              <button type="button" className={`seg-btn${filterFav ? ' is-active' : ''}`} onClick={() => setFilterFav(true)}>
                收藏 · {favorites.length}
              </button>
            </div>
          </div>

          <div className="palette-archive-grid">
            {displayList.map(p => (
              <button
                key={p.id}
                type="button"
                className={`palette-card${p.id === activePalette.id ? ' is-active' : ''}`}
                onClick={() => {
                  setActivePalette(p)
                  notify(`已切换至「${p.name}」`)
                }}
              >
                <div className="palette-card-swatches">
                  {p.colors.map((c, idx) => (
                    <i key={idx} style={{ background: c }} />
                  ))}
                </div>
                <div className="palette-card-body">
                  <strong>{p.name}</strong>
                  <span>{p.code}</span>
                </div>
              </button>
            ))}
          </div>

          {customPalettes.length > 0 && (
            <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 18 }}>
              <div className="ctrl-label" style={{ marginBottom: 12 }}>管理自建配色</div>
              <div className="btn-row">
                {customPalettes.map(cp => (
                  <button
                    key={cp.id}
                    type="button"
                    className="seg-btn"
                    onClick={() => deleteCustomPalette(cp.id)}
                  >
                    <Trash2 className="icon" style={{ width: 12, height: 12, display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
                    {cp.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'generate' && (
        <div className="studio-body" style={{ borderBottom: 0 }}>
          <div className="studio-stage" style={{ alignItems: 'stretch' }}>
            <div className="chromat-bars" style={{ minHeight: 300 }}>
              {editColors.map((col, i) => {
                const ink = readableInkOn(col)
                return (
                  <div
                    key={i}
                    className="chromat-bar"
                    style={{
                      background: col,
                      color: ink,
                      outline: selectedIdx === i ? `2px solid ${ink}` : 'none',
                      outlineOffset: -6,
                      cursor: 'pointer',
                    }}
                    onClick={() => setSelectedIdx(i)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="role">{COLOR_ROLES[i]}</span>
                      <button
                        type="button"
                        aria-label={locked[i] ? '解锁' : '锁定'}
                        style={{ color: ink, opacity: locked[i] ? 1 : 0.65 }}
                        onClick={e => {
                          e.stopPropagation()
                          setLocked(prev => prev.map((v, idx) => (idx === i ? !v : v)))
                        }}
                      >
                        {locked[i] ? <Lock className="icon" style={{ width: 14, height: 14 }} /> : <Unlock className="icon" style={{ width: 14, height: 14 }} />}
                      </button>
                    </div>
                    <span className="hex">{col}</span>
                  </div>
                )
              })}
            </div>
            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={doRandom}>
                <RefreshCw className="icon" style={{ width: 15, height: 15 }} />
                随机生成（空格）
              </button>
              <button
                type="button"
                className="lab-btn"
                onClick={() => savePalette(editColors, customName, customNote)}
              >
                保存并启用
              </button>
            </div>
          </div>

          <aside className="studio-rail">
            <div className="ctrl-group">
              <label className="ctrl-label">编辑槽位 · {COLOR_ROLES[selectedIdx]}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="color"
                  value={normalizeHex(editColors[selectedIdx])}
                  onChange={e =>
                    setEditColors(prev => prev.map((c, idx) => (idx === selectedIdx ? e.target.value.toUpperCase() : c)))
                  }
                  style={{ width: 44, height: 38, padding: 0, border: '1px solid var(--rule-strong)' }}
                />
                <input
                  type="text"
                  className="ctrl-input mono"
                  value={editColors[selectedIdx]}
                  onChange={e => {
                    const v = e.target.value
                    setEditColors(prev => prev.map((c, idx) => (idx === selectedIdx ? v : c)))
                  }}
                />
              </div>
            </div>

            <div className="ctrl-group">
              <label className="ctrl-label">色相 H <output className="mono">{selHsl.h}°</output></label>
              <input
                type="range"
                className="ctrl-range"
                min={0}
                max={360}
                value={selHsl.h}
                onChange={e =>
                  setEditColors(prev =>
                    prev.map((c, idx) => (idx === selectedIdx ? hslToHex({ ...selHsl, h: +e.target.value }) : c))
                  )
                }
              />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label">饱和度 S <output className="mono">{selHsl.s}%</output></label>
              <input
                type="range"
                className="ctrl-range"
                min={0}
                max={100}
                value={selHsl.s}
                onChange={e =>
                  setEditColors(prev =>
                    prev.map((c, idx) => (idx === selectedIdx ? hslToHex({ ...selHsl, s: +e.target.value }) : c))
                  )
                }
              />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label">明度 L <output className="mono">{selHsl.l}%</output></label>
              <input
                type="range"
                className="ctrl-range"
                min={5}
                max={96}
                value={selHsl.l}
                onChange={e =>
                  setEditColors(prev =>
                    prev.map((c, idx) => (idx === selectedIdx ? hslToHex({ ...selHsl, l: +e.target.value }) : c))
                  )
                }
              />
            </div>

            <div className="ctrl-group">
              <label className="ctrl-label">配色名称</label>
              <input className="ctrl-input" value={customName} onChange={e => setCustomName(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label">简短注解</label>
              <textarea className="ctrl-textarea" value={customNote} onChange={e => setCustomNote(e.target.value)} />
            </div>
          </aside>
        </div>
      )}

      {tab === 'extract' && (
        <div className="studio-body" style={{ borderBottom: 0 }}>
          <div className="studio-stage" style={{ alignItems: 'stretch' }}>
            <div className="canvas-frame" style={{ maxHeight: 420 }}>
              <img src={extractSrc} alt="" style={{ width: '100%', maxHeight: 420, objectFit: 'cover', display: 'block' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', height: 84, border: '1px solid var(--rule)' }}>
              {extracted.map((c, i) => (
                <button
                  key={`${c}-${i}`}
                  type="button"
                  style={{ background: c, color: readableInkOn(c), fontSize: 11, fontFamily: 'var(--font-mono)', display: 'grid', placeItems: 'center' }}
                  onClick={() => copyHex(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <aside className="studio-rail">
            <div className="ctrl-group">
              <label className="ctrl-label">上传图片本地提取（K-Means）</label>
              <label className="file-label">
                <Upload className="icon" style={{ width: 15, height: 15 }} />
                选择照片
                <input
                  type="file"
                  accept="image/*"
                  onChange={async e => {
                    const f = e.target.files?.[0]
                    if (f) {
                      const url = await readFileAsDataUrl(f, 800)
                      void runExtract(url)
                    }
                  }}
                />
              </label>
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label">内置摄影样片</label>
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
              <label className="ctrl-label">保存为色谱档案</label>
              <input className="ctrl-input" value={customName} onChange={e => setCustomName(e.target.value)} />
            </div>
            <button
              type="button"
              className="lab-btn is-primary"
              onClick={() => savePalette(extracted, customName, '从本地摄影作品中提取的五色关系。')}
            >
              保存并设为当前配色
            </button>
          </aside>
        </div>
      )}

      {tab === 'preview' && (() => {
        const [bg, surface, primary, accent, ink] = activePalette.colors
        const ratio = contrastRatio(ink, bg).toFixed(2)
        const pRatio = contrastRatio(primary, bg).toFixed(2)
        return (
          <div style={{ padding: '28px 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            <article style={{ background: bg, color: ink, border: `1px solid ${ink}1E`, padding: 36, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="num" style={{ fontSize: 12, color: primary, letterSpacing: '0.12em' }}>
                {activePalette.code} · 刊物版式预览
              </div>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 32, lineHeight: 1.25 }}>
                {activePalette.name}
              </h3>
              <p style={{ fontSize: 15, lineHeight: 1.9, opacity: 0.85 }}>
                {activePalette.note} 好的色彩关系并非堆砌高饱和度，而是在大面积的纸底之上，留出让眼睛停顿与呼吸的余地。
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
                <span style={{ padding: '8px 16px', background: primary, color: readableInkOn(primary), fontSize: 13 }}>主按钮</span>
                <span style={{ padding: '8px 16px', background: accent, color: readableInkOn(accent), fontSize: 13 }}>强调签</span>
              </div>
            </article>

            <div style={{ background: surface, color: ink, border: `1px solid ${ink}1E`, padding: 32, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="ctrl-label" style={{ color: ink, opacity: 0.7 }}>WCAG 对比度校验</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `1px solid ${ink}1C`, paddingBottom: 12 }}>
                <span>墨色 / 底纸</span>
                <strong className="num" style={{ fontSize: 24 }}>{ratio} : 1</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `1px solid ${ink}1C`, paddingBottom: 12 }}>
                <span>主色 / 底纸</span>
                <strong className="num" style={{ fontSize: 24 }}>{pRatio} : 1</strong>
              </div>
              <div style={{ fontSize: 13, opacity: 0.75, lineHeight: 1.7 }}>
                {parseFloat(ratio) >= 7 ? '正文对比度达到 AAA 标准，适合长篇阅读。' : parseFloat(ratio) >= 4.5 ? '正文对比度达到 AA 标准。' : '对比度偏低，建议加深墨色或提亮底纸。'}
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="lab-btn"
                  style={{ background: bg, color: ink, borderColor: `${ink}30` }}
                  onClick={() => {
                    const css = `:root {\n  --bg: ${bg};\n  --surface: ${surface};\n  --primary: ${primary};\n  --accent: ${accent};\n  --ink: ${ink};\n}`
                    void navigator.clipboard?.writeText(css)
                    notify('已复制 CSS 变量')
                  }}
                >
                  复制 CSS 变量
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {tab === 'poster' && (
        <div className="studio-body" style={{ borderBottom: 0 }}>
          <div className="studio-stage">
            <div className="canvas-frame" style={{ maxWidth: 460 }}>
              <canvas ref={posterRef} />
            </div>
          </div>
          <aside className="studio-rail">
            <div className="ctrl-group">
              <label className="ctrl-label">海报版式</label>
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
              <Download className="icon" style={{ width: 15, height: 15 }} />
              导出 1200×1600 PNG
            </button>

            <div className="ctrl-group" style={{ paddingTop: 12, borderTop: '1px solid var(--rule)' }}>
              <label className="ctrl-label">一键联动到其他实验</label>
              <div className="btn-row">
                {[
                  ['字间', '/kerning'],
                  ['序章书店', '/preface'],
                  ['文字天气', '/weather'],
                  ['情绪印刷', '/emotion'],
                  ['风的形状', '/wind'],
                  ['声形', '/soundform'],
                  ['构成', '/pattern'],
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
