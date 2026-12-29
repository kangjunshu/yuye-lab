import { useEffect, useRef, useState } from 'react'
import { BookmarkPlus, Download } from 'lucide-react'
import QRCode from 'qrcode'
import { ensureLabSeeded, labDb, SEED_BOOKS, type FictionalBookRecord } from '../db/labDb'
import { useLab } from '../state/labStore'
import { exportElementPng } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Switch } from '../components/ui/Switch'

type CoverLayout = 'swiss' | 'iwanami' | 'vertical' | 'bauhaus' | 'minimal'

function BookCoverArt({
  title,
  author,
  series,
  edition,
  layout,
  colors,
}: {
  title: string
  author: string
  series: string
  edition: string
  layout: string
  colors: [string, string, string, string, string]
}) {
  const [bg, surface, primary, accent, ink] = colors
  return (
    <div
      style={{
        width: '100%',
        aspectRatio: '3 / 4.25',
        background: bg,
        color: ink,
        position: 'relative',
        overflow: 'hidden',
        padding: '10%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: '16px 18px 40px rgba(0,0,0,0.1)',
      }}
    >
      {layout === 'iwanami' && (
        <div style={{ border: `2px solid ${primary}`, height: '100%', padding: '10%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 13, letterSpacing: '0.18em', color: primary, textAlign: 'center' }}>{series}</div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(24px, 3vw, 36px)', textAlign: 'center', letterSpacing: '0.12em', lineHeight: 1.4 }}>{title}</div>
          <div style={{ fontSize: 13.5, textAlign: 'center', color: ink, opacity: 0.78 }}>{author}</div>
        </div>
      )}

      {layout === 'swiss' && (
        <>
          <div style={{ fontSize: 13, letterSpacing: '0.12em', color: primary, borderBottom: `1px solid ${ink}24`, paddingBottom: 10 }}>
            {series}
          </div>
          <div style={{ margin: 'auto 0' }}>
            <h3 style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', fontWeight: 600, lineHeight: 1.15 }}>{title}</h3>
            <div style={{ width: 44, height: 4, background: accent, marginTop: 20 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, opacity: 0.78 }}>
            <span>{author}</span>
            <span>{edition}</span>
          </div>
        </>
      )}

      {layout === 'vertical' && (
        <>
          <div style={{ fontSize: 13, color: accent, letterSpacing: '0.14em' }}>{series}</div>
          <div style={{ alignSelf: 'flex-end', fontFamily: 'var(--font-serif)', fontSize: 'clamp(24px, 3.2vw, 38px)', writingMode: 'vertical-rl', letterSpacing: '0.18em', lineHeight: 1.5, marginBlock: 'auto' }}>
            {title}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, borderTop: `1px solid ${ink}20`, paddingTop: 10 }}>
            <span>{author}</span>
            <span style={{ opacity: 0.65 }}>{edition}</span>
          </div>
        </>
      )}

      {layout === 'bauhaus' && (
        <>
          <div style={{ position: 'absolute', width: '58%', aspectRatio: '1', borderRadius: '50%', background: surface, top: '12%', right: '-12%' }} />
          <div style={{ position: 'absolute', width: '28%', height: '38%', background: accent, bottom: 0, left: '10%' }} />
          <div style={{ position: 'relative', fontSize: 13, letterSpacing: '0.12em', color: primary }}>{series}</div>
          <div style={{ position: 'relative', fontSize: 'clamp(26px, 3.2vw, 40px)', fontWeight: 600, lineHeight: 1.2, maxWidth: '80%' }}>{title}</div>
          <div style={{ position: 'relative', alignSelf: 'flex-end', fontSize: 13.5, color: ink }}>{author}</div>
        </>
      )}

      {layout === 'minimal' && (
        <>
          <div style={{ fontSize: 13, color: ink, opacity: 0.58 }}>{series}</div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(24px, 2.8vw, 34px)', letterSpacing: '0.14em', lineHeight: 1.4 }}>{title}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: ink, opacity: 0.68 }}>
            <span>{author}</span>
            <span>{edition}</span>
          </div>
        </>
      )}
    </div>
  )
}

export function PrefaceLab() {
  const { activePalette, notify } = useLab()
  const [tab, setTab] = useState<'studio' | 'shop'>('studio')
  const [title, setTitle] = useState('潮汐备忘录')
  const [author, setAuthor] = useState('裕野')
  const [series, setSeries] = useState('海岸文库 01')
  const [edition, setEdition] = useState('初版 · 2026')
  const [layout, setLayout] = useState<CoverLayout>('swiss')
  const [showQr, setShowQr] = useState(false)
  const [qrUrl, setQrUrl] = useState('')
  const [colors, setColors] = useState<[string, string, string, string, string]>([...activePalette.colors])
  const [books, setBooks] = useState<FictionalBookRecord[]>(SEED_BOOKS)
  const coverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!showQr) return
    let alive = true
    QRCode.toDataURL('https://kangjunshu.github.io/yuye-lab/#/preface', { width: 108, margin: 1 })
      .then(url => { if (alive) setQrUrl(url) })
      .catch(() => {})
    return () => { alive = false }
  }, [showQr, title])

  useEffect(() => {
    ensureLabSeeded().then(async () => {
      try {
        const list = await labDb.fictionalBooks.orderBy('createdAt').reverse().toArray()
        if (list.length) setBooks(list)
      } catch {}
    })
  }, [])

  const shelveBook = async () => {
    const rec: FictionalBookRecord = {
      id: `bk-${Date.now()}`,
      title: title.trim() || '无题',
      author: author.trim() || '佚名',
      series: series.trim(),
      edition: edition.trim(),
      layout,
      paletteColors: [...colors],
      blurb: '收录于虚构书店的读者自印本。',
      createdAt: Date.now(),
    }
    try {
      await labDb.fictionalBooks.put(rec)
    } catch {}
    setBooks(prev => [rec, ...prev])
    notify(`已上架《${rec.title}》`)
  }

  const exportCover = async () => {
    if (coverRef.current) {
      await exportElementPng(coverRef.current, `yuye-book-${title}.png`, 3)
      notify('已导出高清封面 PNG')
    }
  }

  return (
    <StudioShell
      id="preface"
      variant={tab === 'shop' ? 'wide' : 'atelier'}
      tabs={[
        { id: 'studio', label: '封面工坊' },
        { id: 'shop', label: `虚构书店 · ${books.length}` },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as 'studio' | 'shop')}
      controlsTitle="装帧参数"
      mobilePrimaryAction={
        tab === 'studio' ? (
          <button type="button" className="lab-btn" onClick={() => void exportCover()}>
            <Download className="icon" style={{ width: 16, height: 16 }} />
            导出封面
          </button>
        ) : undefined
      }
      controls={
        tab === 'studio' ? (
          <>
            <PaletteSyncBar onApply={() => { setColors([...activePalette.colors]); notify('已同步当前配色') }} />
            <div className="ctrl-group">
              <span className="ctrl-label">装帧版式</span>
              <div className="seg-row">
                {([
                  ['swiss', '瑞士网格'],
                  ['iwanami', '岩波文库'],
                  ['vertical', '日系竖排'],
                  ['bauhaus', '包豪斯'],
                  ['minimal', '留白画册'],
                ] as const).map(([k, l]) => (
                  <button key={k} type="button" className={`seg-btn${layout === k ? ' is-active' : ''}`} onClick={() => setLayout(k)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="bk-title">书名</label>
              <input id="bk-title" className="ctrl-input" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="bk-author">作者</label>
              <input id="bk-author" className="ctrl-input" value={author} onChange={e => setAuthor(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="bk-series">丛书 / 编号</label>
              <input id="bk-series" className="ctrl-input" value={series} onChange={e => setSeries(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="bk-edition">版次</label>
              <input id="bk-edition" className="ctrl-input" value={edition} onChange={e => setEdition(e.target.value)} />
            </div>
            <Switch label="附封面藏书二维码 (qrcode)" checked={showQr} onCheckedChange={setShowQr} />
            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={() => void exportCover()}>
                <Download className="icon" style={{ width: 16, height: 16 }} />
                导出封面
              </button>
              <button type="button" className="lab-btn" onClick={() => void shelveBook()}>
                <BookmarkPlus className="icon" style={{ width: 16, height: 16 }} />
                上架书店
              </button>
            </div>
          </>
        ) : undefined
      }
      guide={<p>支持瑞士网格、岩波文库、日系竖排、包豪斯与留白画册五种书籍装帧风格。点击「上架书店」会把作品保存到浏览器本地 IndexedDB，在「虚构书店」中点击任意书籍即可重新载入编辑。</p>}
    >
      {tab === 'studio' ? (
        <div className="studio-stage is-neutral">
          <div ref={coverRef} style={{ position: 'relative', width: '100%', maxWidth: 400 }}>
            <BookCoverArt
              title={title}
              author={author}
              series={series}
              edition={edition}
              layout={layout}
              colors={colors}
            />
            {showQr && qrUrl && (
              <img
                src={qrUrl}
                alt="藏书二维码"
                style={{ position: 'absolute', right: 18, bottom: 18, width: 52, height: 52, borderRadius: 6, background: '#fff', padding: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
              />
            )}
          </div>
        </div>
      ) : (
        <div style={{ padding: '28px 0' }}>
          <div className="bookshelf-grid">
            {books.map(b => (
              <div
                key={b.id}
                className="book-item"
                onClick={() => {
                  setTitle(b.title)
                  setAuthor(b.author)
                  setSeries(b.series)
                  setEdition(b.edition)
                  setLayout(b.layout as CoverLayout)
                  setColors([...b.paletteColors])
                  setTab('studio')
                }}
              >
                <BookCoverArt
                  title={b.title}
                  author={b.author}
                  series={b.series}
                  edition={b.edition}
                  layout={b.layout}
                  colors={b.paletteColors}
                />
                <p style={{ fontSize: 15.5, color: 'var(--ink-secondary)', lineHeight: 1.65 }}>{b.blurb}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </StudioShell>
  )
}
