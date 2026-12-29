import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Download, Share2, Shuffle, Trash2, Upload, Volume2, VolumeX } from 'lucide-react'
import QRCode from 'qrcode'
import type { LostCategory, LostItemRecord, SoundCue } from '../db/labDb'
import {
  decodeSharePayload,
  encodeSharePayload,
  listLostItems,
  lostBackendMode,
  moderateLostItem,
  submitLostItem,
} from '../services/lostApi'
import { useLab } from '../state/labStore'
import { playBriefCue, type AmbientChannelId } from '../utils/audioEngine'
import { exportElementPng, readFileAsDataUrl } from '../utils/export'
import { StudioShell } from '../components/StudioShell'

const LOST_CATS: ('全部' | LostCategory)[] = ['全部', '声音', '信件', '季节', '场所', '物件', '光影']
const SOUND_LABELS: Record<SoundCue, string> = {
  none: '无声音',
  rain: '细雨',
  sea: '海浪',
  wind: '松风',
  train: '铁轨',
  vinyl: '黑胶',
  room: '自习室',
}

export function LostArchiveLab({ itemCode }: { itemCode?: string }) {
  const { notify, navigate, route } = useLab()
  const [tab, setTab] = useState<'index' | 'timeline' | 'submit' | 'moderate'>('index')
  const [items, setItems] = useState<LostItemRecord[]>([])
  const [allItems, setAllItems] = useState<LostItemRecord[]>([])
  const [cat, setCat] = useState<'全部' | LostCategory>('全部')
  const [query, setQuery] = useState('')
  const [playingSound, setPlayingSound] = useState(false)
  const stopAudioRef = useRef<(() => void) | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  // Submission form state
  const [fTitle, setFTitle] = useState('')
  const [fCat, setFCat] = useState<LostCategory>('声音')
  const [fDate, setFDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [fPlace, setFPlace] = useState('')
  const [fDesc, setFDesc] = useState('')
  const [fSound, setFSound] = useState<SoundCue>('sea')
  const [fImg, setFImg] = useState('./samples/0.webp')
  const [honeypot, setHoneypot] = useState('')
  const [qrUrl, setQrUrl] = useState('')

  const refresh = async () => {
    const pub = await listLostItems(false)
    const all = await listLostItems(true)
    setItems(pub)
    setAllItems(all)
  }

  useEffect(() => {
    void refresh()
  }, [])

  useEffect(() => {
    return () => {
      stopAudioRef.current?.()
      stopAudioRef.current = null
    }
  }, [itemCode])

  const sharedExhibit = useMemo(() => {
    if (!route.startsWith('/lost/share')) return null
    const qIdx = route.indexOf('?d=')
    if (qIdx === -1) return null
    return decodeSharePayload(route.slice(qIdx + 3))
  }, [route])

  const activeExhibit = useMemo(() => {
    if (sharedExhibit) return sharedExhibit
    if (!itemCode || itemCode === 'share') return null
    return allItems.find(i => i.code === itemCode || i.id === itemCode) || null
  }, [allItems, itemCode, sharedExhibit])

  useEffect(() => {
    if (!activeExhibit) { setQrUrl(''); return }
    const shareUrl = `${location.origin}${location.pathname}#/lost/${encodeURIComponent(activeExhibit.code)}`
    let alive = true
    QRCode.toDataURL(shareUrl, { width: 132, margin: 1, color: { dark: '#11161D', light: '#FFFFFF' } })
      .then(url => { if (alive) setQrUrl(url) })
      .catch(() => { if (alive) setQrUrl('') })
    return () => { alive = false }
  }, [activeExhibit])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(i => {
      if (cat !== '全部' && i.category !== cat) return false
      if (q && !`${i.code} ${i.title} ${i.lostPlace} ${i.description}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [items, cat, query])

  const pendingItems = useMemo(() => allItems.filter(i => i.status === 'pending'), [allItems])

  const toggleSound = (cue: SoundCue) => {
    if (cue === 'none') return
    if (playingSound) {
      stopAudioRef.current?.()
      stopAudioRef.current = null
      setPlayingSound(false)
    } else {
      stopAudioRef.current = playBriefCue(cue as AmbientChannelId)
      setPlayingSound(true)
    }
  }

  const handleSubmit = async () => {
    if (honeypot) return
    if (!fTitle.trim() || !fDesc.trim()) {
      notify('请填写失物名称与描述')
      return
    }
    const rec = await submitLostItem({
      title: fTitle.trim(),
      category: fCat,
      lostDate: fDate,
      lostPlace: fPlace.trim() || '未注',
      description: fDesc.trim(),
      image: fImg,
      soundCue: fSound,
    })
    setFTitle('')
    setFPlace('')
    setFDesc('')
    await refresh()
    notify(`已寄存为 ${rec.code}，等待馆员审核`)
    setTab('moderate')
  }

  // Dedicated Museum Exhibit Detail Page
  if (activeExhibit) {
    return (
      <div className="studio-wrap">
        <button
          type="button"
          className="studio-back"
          onClick={() => navigate('/lost')}
        >
          <ArrowLeft className="icon" style={{ width: 16, height: 16 }} />
          返回失物档案索引
        </button>

        <article className="lost-detail-article">
          <div ref={cardRef} className="lost-detail-card">
            <div>
              <img src={activeExhibit.image} alt={activeExhibit.title} className="lost-detail-photo" />
              <div className="lost-detail-caption">
                <span className="num">遗失 {activeExhibit.lostDate}</span>
                <span>{activeExhibit.lostPlace}</span>
              </div>
            </div>

            <div className="lost-detail-prose">
              <div className="lost-detail-header">
                <span className="num" style={{ color: 'var(--brand)', fontWeight: 500 }}>
                  {activeExhibit.code}
                </span>
                <span>{activeExhibit.category}</span>
              </div>

              <h1>{activeExhibit.title}</h1>
              <p>{activeExhibit.description}</p>

              <div className="lost-detail-foot" style={{ alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span>
                    归档于 <span className="num">{activeExhibit.archivedAt}</span>
                  </span>
                  <span>环境声：{SOUND_LABELS[activeExhibit.soundCue]}</span>
                </div>
                {qrUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'right', lineHeight: 1.4 }}>
                      扫码调阅<br />{activeExhibit.code}
                    </span>
                    <img
                      src={qrUrl}
                      alt={`${activeExhibit.code} 二维码`}
                      className="lost-qr-img"
                      style={{ width: 64, height: 64, borderRadius: 8, background: '#FFFFFF', padding: 3, border: '1px solid var(--line)' }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="btn-row" style={{ marginTop: 28 }}>
            {activeExhibit.soundCue !== 'none' && (
              <button
                type="button"
                className={`lab-btn${playingSound ? ' is-active' : ''}`}
                onClick={() => toggleSound(activeExhibit.soundCue)}
              >
                {playingSound ? <VolumeX className="icon" style={{ width: 16, height: 16 }} /> : <Volume2 className="icon" style={{ width: 16, height: 16 }} />}
                {playingSound ? '关闭环境声' : `聆听：${SOUND_LABELS[activeExhibit.soundCue]}`}
              </button>
            )}
            <button
              type="button"
              className="lab-btn"
              onClick={() => {
                const payload = encodeSharePayload(activeExhibit)
                const url = `${location.origin}${location.pathname}#/lost/share?d=${payload}`
                void navigator.clipboard?.writeText(url)
                notify('已复制可分享档案链接')
              }}
            >
              <Share2 className="icon" style={{ width: 16, height: 16 }} />
              复制分享链接
            </button>
            <button
              type="button"
              className="lab-btn is-primary"
              onClick={async () => {
                if (cardRef.current) {
                  await exportElementPng(cardRef.current, `${activeExhibit.code}.png`, 2)
                  notify('已导出展品卡片 PNG')
                }
              }}
            >
              <Download className="icon" style={{ width: 16, height: 16 }} />
              导出展品卡 PNG
            </button>
          </div>
        </article>
      </div>
    )
  }

  return (
    <StudioShell
      id="lost"
      variant="wide"
      tabs={[
        { id: 'index', label: `馆藏目录 · ${items.length}` },
        { id: 'timeline', label: '时间轴' },
        { id: 'submit', label: '匿名寄存' },
        { id: 'moderate', label: `馆员审核 · ${pendingItems.length}` },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as typeof tab)}
      guide={
        <p>
          失物招领处收藏那些已经消逝但值得保留片刻的事物。每件展品拥有独立档案编号与分享链接，环境声仅在你主动点击聆听时才会播放。部署至 Ubuntu + 宝塔并配置 <code>VITE_POCKETBASE_URL</code> 后，即可将本地 IndexedDB 演示模式切换为真实多人匿名投稿与审核后端。
        </p>
      }
    >
      {(tab === 'index' || tab === 'timeline') && (
        <div style={{ padding: '28px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 32 }}>
            <div className="seg-row">
              {LOST_CATS.map(c => (
                <button key={c} type="button" className={`seg-btn${cat === c ? ' is-active' : ''}`} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="search"
                className="ctrl-input"
                style={{ width: 220 }}
                placeholder="检索编号、地点或词句"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              <button
                type="button"
                className="lab-btn"
                onClick={() => {
                  if (!items.length) return
                  const pick = items[Math.floor(Math.random() * items.length)]
                  navigate(`/lost/${pick.code}`)
                }}
              >
                <Shuffle className="icon" style={{ width: 16, height: 16 }} />
                随机调阅
              </button>
            </div>
          </div>

          {tab === 'index' ? (
            <div className="lost-grid">
              {filtered.map(item => (
                <a
                  key={item.id}
                  href={`#/lost/${item.code}`}
                  className="lost-entry"
                  onClick={e => {
                    e.preventDefault()
                    navigate(`/lost/${item.code}`)
                  }}
                >
                  <img src={item.image} alt={item.title} className="lost-entry-img" />
                  <div className="lost-entry-meta">
                    <span className="num">{item.code}</span>
                    <span>{item.category}</span>
                  </div>
                  <h2 className="lost-entry-title">{item.title}</h2>
                  <div className="lost-entry-place">
                    <span className="num">{item.lostDate}</span> · {item.lostPlace}
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="lost-timeline">
              {[...filtered]
                .sort((a, b) => b.lostDate.localeCompare(a.lostDate))
                .map(item => (
                  <a
                    key={item.id}
                    href={`#/lost/${item.code}`}
                    className="lost-timeline-row"
                    onClick={e => {
                      e.preventDefault()
                      navigate(`/lost/${item.code}`)
                    }}
                  >
                    <span className="lost-timeline-date">{item.lostDate}</span>
                    <div className="lost-timeline-body">
                      <div>
                        <strong>{item.title}</strong>
                        <span className="num" style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>{item.code}</span>
                      </div>
                      <p>{item.description.slice(0, 86)}…</p>
                    </div>
                  </a>
                ))}
            </div>
          )}
        </div>
      )}

      {tab === 'submit' && (
        <div className="studio-layout">
          <div style={{ display: 'grid', gap: 20, maxWidth: 680 }}>
            <input type="text" value={honeypot} onChange={e => setHoneypot(e.target.value)} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="lost-title">失物名称</label>
              <input id="lost-title" className="ctrl-input" placeholder="例如：十月傍晚没关灯的琴房" value={fTitle} onChange={e => setFTitle(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="lost-cat">分类</label>
                <select id="lost-cat" className="ctrl-select" value={fCat} onChange={e => setFCat(e.target.value as LostCategory)}>
                  {LOST_CATS.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="lost-date">遗失日期</label>
                <input id="lost-date" type="date" className="ctrl-input num" value={fDate} onChange={e => setFDate(e.target.value)} />
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="lost-sound">环境声</label>
                <select id="lost-sound" className="ctrl-select" value={fSound} onChange={e => setFSound(e.target.value as SoundCue)}>
                  {(Object.keys(SOUND_LABELS) as SoundCue[]).map(k => (
                    <option key={k} value={k}>{SOUND_LABELS[k]}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="lost-place">遗失地点</label>
              <input id="lost-place" className="ctrl-input" placeholder="城市、街道或一间教室" value={fPlace} onChange={e => setFPlace(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="lost-desc">档案描述（克制记录即可）</label>
              <textarea id="lost-desc" className="ctrl-textarea" style={{ minHeight: 150 }} value={fDesc} onChange={e => setFDesc(e.target.value)} />
            </div>
            <label className="file-label" style={{ width: 'fit-content' }}>
              <Upload className="icon" style={{ width: 16, height: 16 }} />
              附一张照片或插画（可选）
              <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) setFImg(await readFileAsDataUrl(f, 900)) }} />
            </label>
            <button type="button" className="lab-btn is-primary" style={{ width: 'fit-content' }} onClick={() => void handleSubmit()}>
              提交匿名寄存
            </button>
          </div>

          <aside className="studio-controls-desktop">
            <p style={{ fontSize: 15.5, color: 'var(--ink-secondary)', lineHeight: 1.85 }}>
              当前后端模式：<strong>{lostBackendMode === 'pocketbase' ? 'PocketBase 自建服务端' : '本地 IndexedDB 演示模式'}</strong>。
              <br /><br />
              所有匿名寄存均先进入「馆员审核」，通过后才公开陈列。
            </p>
          </aside>
        </div>
      )}

      {tab === 'moderate' && (
        <div style={{ padding: '28px 0' }}>
          {pendingItems.length === 0 ? (
            <div style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '56px 24px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 16 }}>
              审核队列为空。可以在「匿名寄存」提交一件新失物体验审核流程。
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 0 }}>
              {pendingItems.map(item => (
                <div
                  key={item.id}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    padding: '24px 0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 20,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div className="num" style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
                      {item.code} · {item.category} · {item.lostDate}
                    </div>
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 500, display: 'block', margin: '6px 0' }}>
                      {item.title}
                    </strong>
                    <p style={{ fontSize: 16, color: 'var(--ink-secondary)', maxWidth: 640 }}>{item.description}</p>
                  </div>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="lab-btn is-primary"
                      onClick={async () => {
                        await moderateLostItem(item.id, 'approve')
                        await refresh()
                        notify(`已通过并上架 ${item.code}`)
                      }}
                    >
                      <Check className="icon" style={{ width: 16, height: 16 }} />
                      通过上架
                    </button>
                    <button
                      type="button"
                      className="lab-btn"
                      onClick={async () => {
                        await moderateLostItem(item.id, 'reject')
                        await refresh()
                        notify('已移除该条寄存')
                      }}
                    >
                      <Trash2 className="icon" style={{ width: 16, height: 16 }} />
                      驳回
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
