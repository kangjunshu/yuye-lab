import { useEffect, useState } from 'react'
import { Plus, Trash2, Upload } from 'lucide-react'
import { ensureLabSeeded, labDb, SEED_DIARY_FRAMES, type DiaryFrameRecord } from '../db/labDb'
import { useLab } from '../state/labStore'
import { readFileAsDataUrl } from '../utils/export'
import { StudioShell } from '../components/StudioShell'
import { Switch } from '../components/ui/Switch'

const ASPECTS = [
  { id: '4/3', label: '4 : 3' },
  { id: '3/2', label: '3 : 2' },
  { id: '16/9', label: '16 : 9' },
  { id: '2.39/1', label: '2.39 : 1' },
] as const

export function FramesLab() {
  const { notify } = useLab()
  const [view, setView] = useState<'wall' | 'contact'>('wall')
  const [aspect, setAspect] = useState<string>('4/3')
  const [showThirds, setShowThirds] = useState(false)
  const [frames, setFrames] = useState<DiaryFrameRecord[]>(SEED_DIARY_FRAMES)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10).replace(/-/g, '.'))
  const [location, setLocation] = useState('北海')
  const [note, setNote] = useState('')
  const [image, setImage] = useState('./samples/0.webp')

  useEffect(() => {
    ensureLabSeeded().then(async () => {
      try {
        const list = await labDb.diaryFrames.orderBy('createdAt').reverse().toArray()
        if (list.length) setFrames(list)
      } catch {}
    })
  }, [])

  const addFrame = async () => {
    if (!note.trim()) {
      notify('写一句短注再归档')
      return
    }
    const rec: DiaryFrameRecord = {
      id: `df-${Date.now()}`,
      date,
      location: location.trim() || '未注',
      note: note.trim(),
      image,
      createdAt: Date.now(),
    }
    try {
      await labDb.diaryFrames.put(rec)
    } catch {}
    setFrames(prev => [rec, ...prev])
    setNote('')
    notify('已归档今日一帧')
  }

  const removeFrame = async (id: string) => {
    try {
      await labDb.diaryFrames.delete(id)
    } catch {}
    setFrames(prev => prev.filter(f => f.id !== id))
  }

  return (
    <StudioShell
      id="frames"
      variant="atelier"
      controlsTitle="归档与画幅"
      tabs={[
        { id: 'wall', label: '展墙' },
        { id: 'contact', label: '印样' },
      ]}
      activeTab={view}
      onTabChange={t => setView(t as 'wall' | 'contact')}
      controls={
        <>
          <div className="ctrl-group">
            <span className="ctrl-label">画幅比例</span>
            <div className="seg-row">
              {ASPECTS.map(a => (
                <button key={a.id} type="button" className={`seg-btn num${aspect === a.id ? ' is-active' : ''}`} onClick={() => setAspect(a.id)}>
                  {a.label}
                </button>
              ))}
            </div>
          </div>
          <Switch label="三分构图辅助线" checked={showThirds} onCheckedChange={setShowThirds} />

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <span className="ctrl-label" style={{ fontWeight: 500, color: 'var(--ink)' }}>新增一帧</span>
            <label className="file-label">
              <Upload className="icon" style={{ width: 16, height: 16 }} />
              选择本地照片
              <input
                type="file"
                accept="image/*"
                onChange={async e => {
                  const f = e.target.files?.[0]
                  if (f) setImage(await readFileAsDataUrl(f, 1000))
                }}
              />
            </label>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="fr-date">日期</label>
              <input id="fr-date" className="ctrl-input num" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="fr-loc">地点</label>
              <input id="fr-loc" className="ctrl-input" value={location} onChange={e => setLocation(e.target.value)} />
            </div>
            <div className="ctrl-group">
              <label className="ctrl-label" htmlFor="fr-note">短注</label>
              <textarea id="fr-note" className="ctrl-textarea" placeholder="一句就够。" value={note} onChange={e => setNote(e.target.value)} />
            </div>
            <button type="button" className="lab-btn is-primary" onClick={() => void addFrame()}>
              <Plus className="icon" style={{ width: 16, height: 16 }} />
              归档这一帧
            </button>
          </div>
        </>
      }
      guide={<p>将日常照片连同日期与短注储存在浏览器本地 IndexedDB 中。可通过画幅比例切换（4:3 / 3:2 / 16:9 / 2.39:1）与三分构图辅助线观察影像裁切效果。</p>}
    >
      <div className="studio-stage is-stretch">
        <div className={`frames-wall${view === 'contact' ? ' is-contact' : ''}`}>
          {frames.map(f => (
            <article key={f.id} className="frame-entry">
              <div className="frame-entry-stage" style={{ aspectRatio: aspect }}>
                <img src={f.image} alt={f.note} />
                {showThirds && (
                  <div
                    className="frame-guide-overlay"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, transparent 33.1%, rgba(255,255,255,0.6) 33.1%, rgba(255,255,255,0.6) 33.5%, transparent 33.5%, transparent 66.5%, rgba(255,255,255,0.6) 66.5%, rgba(255,255,255,0.6) 66.9%, transparent 66.9%), linear-gradient(to bottom, transparent 33.1%, rgba(255,255,255,0.6) 33.1%, rgba(255,255,255,0.6) 33.5%, transparent 33.5%, transparent 66.5%, rgba(255,255,255,0.6) 66.5%, rgba(255,255,255,0.6) 66.9%, transparent 66.9%)',
                    }}
                  />
                )}
              </div>
              <div className="meta">
                <span className="num">{f.date}</span>
                <span>{f.location}</span>
              </div>
              {view === 'wall' && <p>{f.note}</p>}
              {view === 'wall' && f.id.length > 5 && (
                <button
                  type="button"
                  className="lab-btn is-quiet"
                  style={{ alignSelf: 'flex-end', minHeight: 36 }}
                  aria-label="删除此帧"
                  onClick={() => void removeFrame(f.id)}
                >
                  <Trash2 className="icon" style={{ width: 15, height: 15 }} />
                </button>
              )}
            </article>
          ))}
        </div>
      </div>
    </StudioShell>
  )
}
