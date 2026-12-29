import { useEffect, useRef, useState } from 'react'
import { BookmarkPlus, Download } from 'lucide-react'
import { ensureLabSeeded, labDb, SEED_BOOKS, type FictionalBookRecord } from '../db/labDb'
import { useLab } from '../state/labStore'
import { exportElementPng } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'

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
        border: `1px solid ${ink}22`,
        padding: '10%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: '18px 20px 44px rgba(0,0,0,0.12)',
      }}
    >
      {layout === 'iwanami' && (
        <>
          <div style={{ border: `2px solid ${primary}`, height: '100%', padding: '10%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 11, letterSpacing: '0.2em', color: primary, textAlign: 'center' }}>{series}</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(22px, 3vw, 34px)', textAlign: 'center', letterSpacing: '0.12em', lineHeight: 1.4 }}>{title}</div>
            <div style={{ fontSize: 12, textAlign: 'center', color: ink, opacity: 0.78 }}>{author}</div>
          </div>
        </>
      )}

      {layout === 'swiss' && (
        <>
          <div style={{ fontSize: 11, letterSpacing: '0.14em', color: primary, borderBottom: `1px solid ${ink}24`, paddingBottom: 8 }}>
            {series}
          </div>
          <div style={{ margin: 'auto 0' }}>
            <h3 style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', fontWeight: 600, lineHeight: 1.15, letterSpacing: '0.02em' }}>{title}</h3>
            <div style={{ width: 44, height: 4, background: accent, marginTop: 18 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, opacity: 0.75 }}>
            <span>{author}</span>
            <span>{edition}</span>
          </div>
        </>
      )}

      {layout === 'vertical' && (
        <>
          <div style={{ fontSize: 11, color: accent, letterSpacing: '0.16em' }}>{series}</div>
          <div style={{ alignSelf: 'flex-end', fontFamily: 'var(--font-serif)', fontSize: 'clamp(24px, 3.2vw, 38px)', writingMode: 'vertical-rl', letterSpacing: '0.18em', lineHeight: 1.5, marginBlock: 'auto' }}>
            {title}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, borderTop: `1px solid ${ink}20`, paddingTop: 10 }}>
            <span>{author}</span>
            <span style={{ opacity: 0.6 }}>{edition}</span>
          </div>
        </>
      )}

      {layout === 'bauhaus' && (
        <>
          <div style={{ position: 'absolute', width: '58%', aspectRatio: '1', borderRadius: '50%', background: surface, top: '12%', right: '-12%' }} />
          <div style={{ position: 'absolute', width: '28%', height: '38%', background: accent, bottom: 0, left: '10%' }} />
          <div style={{ position: 'relative', fontSize: 11, letterSpacing: '0.14em', color: primary }}>{series}</div>
          <div style={{ position: 'relative', fontSize: 'clamp(26px, 3.2vw, 40px)', fontWeight: 600, lineHeight: 1.2, maxWidth: '80%' }}>{title}</div>
          <div style={{ position: 'relative', alignSelf: 'flex-end', fontSize: 12, color: ink }}>{author}</div>
        </>
      )}

      {layout === 'minimal' && (
        <>
          <div style={{ fontSize: 11, color: ink, opacity: 0.5 }}>{series}</div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(22px, 2.8vw, 32px)', letterSpacing: '0.14em', lineHeight: 1.4 }}>{title}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: ink, opacity: 0.6 }}>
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
  const [colors, setColors] = useState<[string, string, string, string, string]>([...activePalette.colors])
  const [books, setBooks] = useState<FictionalBookRecord[]>(SEED_BOOKS)
  const coverRef = useRef<HTMLDivElement>(null)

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

  return (
    <StudioShell
      id="preface"
      fullWidth={tab === 'shop'}
      tabs={[
        { id: 'studio', label: '封面工坊' },
        { id: 'shop', label: `虚构书店 · ${books.length}` },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as 'studio' | 'shop')}
    >
      {tab === 'studio' ? (
        <>
          <div className="studio-stage">
            <div ref={coverRef} style={{ width: '100%', maxWidth: 380 }}>
              <BookCoverArt
                title={title}
                author={author}
                series={series}
                edition={edition}
                layout={layout}
                colors={colors}
              />
            </div>
          </div>

          <aside className="studio-rail">
            <PaletteSyncBar onApply={() => { setColors([...activePalette.colors]); notify('已同步当前配色') }} />
            <div className="ctrl-group">
              <label className="ctrl-label">装帧版式</label>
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
              <label className="ctrl-label">书名</label>
              <input className="ctrl-input" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label">作者</label>
              <input className="ctrl-input" value={author} onChange={e => setAuthor(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label">丛书 / 编号</label>
              <input className="ctrl-input" value={series} onChange={e => setSeries(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label">版次</label>
              <input className="ctrl-input" value={edition} onChange={e => setEdition(e.target.value)} />
            </div>
            <div className="btn-row">
              <button
                type="button"
                className="lab-btn is-primary"
                onClick={async () => {
                  if (coverRef.current) {
                    await exportElementPng(coverRef.current, `yuye-book-${title}.png`, 3)
                    notify('已导出高清封面 PNG')
                  }
                }}
              >
                <Download className="icon" style={{ width: 15, height: 15 }} />
                导出封面
              </button>
              <button type="button" className="lab-btn" onClick={() => void shelveBook()}>
                <BookmarkPlus className="icon" style={{ width: 15, height: 15 }} />
                上架书店
              </button>
            </div>
          </aside>
        </>
      ) : (
        <div style={{ padding: '24px 0' }}>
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
                <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.6 }}>{b.blurb}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </StudioShell>
  )
}
