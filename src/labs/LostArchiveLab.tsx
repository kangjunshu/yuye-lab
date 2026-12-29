import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Download, Share2, Shuffle, Trash2, Upload, Volume2, VolumeX } from 'lucide-react'
import type { LostCategory, LostItemRecord, SoundCue } from '../db/labDb'
import { decodeSharePayload, encodeSharePayload, listLostItems, lostBackendMode, moderateLostItem, submitLostItem } from '../services/lostApi'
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
    setFTitle(''); setFPlace(''); setFDesc('')
    await refresh()
    notify(`已寄存为 ${rec.code}，等待馆员审核`)
    setTab('moderate')
  }

  // Dedicated Exhibit Detail Page
  if (activeExhibit) {
    return (
      <StudioShell id="lost" fullWidth>
        <div style={{ padding: '28px 0' }}>
          <button type="button" className="back-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--muted)', fontSize: 13, marginBottom: 24 }} onClick={() => navigate('/lost')}>
            <ArrowLeft className="icon" style={{ width: 14, height: 14 }} />
            返回失物档案索引
          </button>

          <div
            ref={cardRef}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              border: '1px solid var(--rule-strong)',
              background: 'var(--paper-card)',
            }}
          >
            <div style={{ padding: 'clamp(22px, 3vw, 38px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
              <img src={activeExhibit.image} alt={activeExhibit.title} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', border: '1px solid var(--rule)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)' }}>
                <span className="num">遗失 {activeExhibit.lostDate}</span>
                <span>{activeExhibit.lostPlace}</span>
              </div>
            </div>

            <div style={{ padding: 'clamp(24px, 3.5vw, 44px)', borderLeft: '1px solid var(--rule)', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--rule)', paddingBottom: 12 }}>
                <span className="num" style={{ fontSize: 12.5, letterSpacing: '0.1em', color: 'var(--brand)' }}>
                  {activeExhibit.code}
                </span>
                <span style={{ fontSize: 12, color: 'var(--muted)', padding: '2px 8px', border: '1px solid var(--rule)' }}>
                  {activeExhibit.category}
                </span>
              </div>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 500, lineHeight: 1.3 }}>
                {activeExhibit.title}
              </h2>
              <p style={{ fontSize: 15, lineHeight: 1.95, color: 'var(--ink-soft)' }}>
                {activeExhibit.description}
              </p>
              <div style={{ marginTop: 'auto', paddingTop: 18, borderTop: '1px solid var(--rule)', fontSize: 12, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span>归档于 <span className="num">{activeExhibit.archivedAt}</span></span>
                <span>环境声：{SOUND_LABELS[activeExhibit.soundCue]}</span>
              </div>
            </div>
          </div>

          <div className="btn-row" style={{ marginTop: 20 }}>
            {activeExhibit.soundCue !== 'none' && (
              <button type="button" className={`lab-btn${playingSound ? ' is-active' : ''}`} onClick={() => toggleSound(activeExhibit.soundCue)}>
                {playingSound ? <VolumeX className="icon" style={{ width: 15, height: 15 }} /> : <Volume2 className="icon" style={{ width: 15, height: 15 }} />}
                {playingSound ? '关闭环境声' : `播放：${SOUND_LABELS[activeExhibit.soundCue]}`}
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
              <Share2 className="icon" style={{ width: 15, height: 15 }} />
              复制分享链接
            </button>
            <button
              type="button"
              className="lab-btn is-primary"
              onClick={async () => {
                if (cardRef.current) {
                  await exportElementPng(cardRef.current, `${activeExhibit.code}.png`, 2)
                  notify('已导出馆藏卡片 PNG')
                }
              }}
            >
              <Download className="icon" style={{ width: 15, height: 15 }} />
              导出展品卡 PNG
            </button>
          </div>
        </div>
      </StudioShell>
    )
  }

  return (
    <StudioShell
      id="lost"
      fullWidth
      tabs={[
        { id: 'index', label: `档案索引 · ${items.length}` },
        { id: 'timeline', label: '时间轴' },
        { id: 'submit', label: '匿名寄存' },
        { id: 'moderate', label: `馆员审核 · ${pendingItems.length}` },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as typeof tab)}
    >
      {(tab === 'index' || tab === 'timeline') && (
        <div style={{ padding: '24px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 24 }}>
            <div className="seg-row">
              {LOST_CATS.map(c => (
                <button key={c} type="button" className={`seg-btn${cat === c ? ' is-active' : ''}`} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="search"
                className="ctrl-input"
                style={{ width: 200, padding: '6px 10px' }}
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
                <Shuffle className="icon" style={{ width: 14, height: 14 }} />
                随机调阅
              </button>
            </div>
          </div>

          {tab === 'index' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 20 }}>
              {filtered.map(item => (
                <a
                  key={item.id}
                  href={`#/lost/${item.code}`}
                  className="frame-card"
                  style={{ gap: 12 }}
                  onClick={e => {
                    e.preventDefault()
                    navigate(`/lost/${item.code}`)
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--muted)', borderBottom: '1px solid var(--rule)', paddingBottom: 8 }}>
                    <span className="num">{item.code}</span>
                    <span>{item.category}</span>
                  </div>
                  <img src={item.image} alt={item.title} />
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 500, color: 'var(--ink)' }}>
                    {item.title}
                  </strong>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    <span className="num">{item.lostDate}</span> · {item.lostPlace}
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div style={{ borderLeft: '1px solid var(--rule-strong)', paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 28 }}>
              {[...filtered]
                .sort((a, b) => b.lostDate.localeCompare(a.lostDate))
                .map(item => (
                  <a
                    key={item.id}
                    href={`#/lost/${item.code}`}
                    style={{ position: 'relative', display: 'grid', gridTemplateColumns: '110px minmax(0, 1fr)', gap: 18, paddingBottom: 20, borderBottom: '1px solid var(--rule)' }}
                    onClick={e => {
                      e.preventDefault()
                      navigate(`/lost/${item.code}`)
                    }}
                  >
                    <span className="num" style={{ fontSize: 13, color: 'var(--brand)' }}>{item.lostDate}</span>
                    <div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
                        <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 19, fontWeight: 500 }}>{item.title}</strong>
                        <span className="num" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{item.code}</span>
                      </div>
                      <p style={{ fontSize: 13.5, color: 'var(--muted)', marginTop: 6, lineHeight: 1.7 }}>
                        {item.description.slice(0, 74)}…
                      </p>
                    </div>
                  </a>
                ))}
            </div>
          )}
        </div>
      )}

      {tab === 'submit' && (
        <div className="studio-body" style={{ borderBottom: 0 }}>
          <div className="studio-stage" style={{ alignItems: 'stretch', justifyContent: 'flex-start', maxWidth: 680 }}>
            <div style={{ display: 'grid', gap: 16 }}>
              <input type="text" value={honeypot} onChange={e => setHoneypot(e.target.value)} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
              <div className="ctrl-group">
                <label className="ctrl-label">失物名称</label>
                <input className="ctrl-input" placeholder="例如：十月傍晚没关灯的琴房" value={fTitle} onChange={e => setFTitle(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                <div className="ctrl-group">
                  <label className="ctrl-label">分类</label>
                  <select className="ctrl-select" value={fCat} onChange={e => setFCat(e.target.value as LostCategory)}>
                    {LOST_CATS.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="ctrl-group">
                  <label className="ctrl-label">遗失日期</label>
                  <input type="date" className="ctrl-input num" value={fDate} onChange={e => setFDate(e.target.value)} />
                </div>
                <div className="ctrl-group">
                  <label className="ctrl-label">环境声</label>
                  <select className="ctrl-select" value={fSound} onChange={e => setFSound(e.target.value as SoundCue)}>
                    {(Object.keys(SOUND_LABELS) as SoundCue[]).map(k => (
                      <option key={k} value={k}>{SOUND_LABELS[k]}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label">遗失地点</label>
                <input className="ctrl-input" placeholder="城市、街道或一间教室" value={fPlace} onChange={e => setFPlace(e.target.value)} />
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label">档案描述（克制记录即可）</label>
                <textarea className="ctrl-textarea" style={{ minHeight: 130 }} value={fDesc} onChange={e => setFDesc(e.target.value)} />
              </div>
              <label className="file-label" style={{ width: 'fit-content' }}>
                <Upload className="icon" style={{ width: 15, height: 15 }} />
                附一张照片或插画（可选）
                <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) setFImg(await readFileAsDataUrl(f, 900)) }} />
              </label>
              <button type="button" className="lab-btn is-primary" style={{ width: 'fit-content' }} onClick={() => void handleSubmit()}>
                提交匿名寄存
              </button>
            </div>
          </div>

          <aside className="studio-rail">
            <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.85 }}>
              当前后端模式：<strong>{lostBackendMode === 'pocketbase' ? 'PocketBase 自建服务端' : '本地 IndexedDB 演示模式'}</strong>。
              <br />
              所有匿名寄存均先进入「馆员审核」，通过后才公开陈列。部署到 Ubuntu + 宝塔后只需配置 <code>VITE_POCKETBASE_URL</code> 即可切换为真实多人投稿后端。
            </div>
          </aside>
        </div>
      )}

      {tab === 'moderate' && (
        <div style={{ padding: '24px 0' }}>
          {pendingItems.length === 0 ? (
            <div style={{ border: '1px dashed var(--rule-strong)', padding: 48, textAlign: 'center', color: 'var(--muted)' }}>
              审核队列为空。你可以在「匿名寄存」提交一件新失物体验审核流程。
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {pendingItems.map(item => (
                <div key={item.id} style={{ border: '1px solid var(--rule-strong)', background: 'var(--paper-card)', padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <div>
                    <div className="num" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{item.code} · {item.category} · {item.lostDate}</div>
                    <strong style={{ fontSize: 17, display: 'block', margin: '4px 0' }}>{item.title}</strong>
                    <p style={{ fontSize: 13.5, color: 'var(--muted)', maxWidth: 620 }}>{item.description}</p>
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
                      <Check className="icon" style={{ width: 14, height: 14 }} />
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
                      <Trash2 className="icon" style={{ width: 14, height: 14 }} />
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
