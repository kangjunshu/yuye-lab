import { useEffect, useState } from 'react'
import { Plus, Trash2, Upload } from 'lucide-react'
import { ensureLabSeeded, labDb, SEED_DIARY_FRAMES, type DiaryFrameRecord } from '../db/labDb'
import { useLab } from '../state/labStore'
import { readFileAsDataUrl } from '../utils/export'
import { StudioShell } from '../components/StudioShell'

export function FramesLab() {
  const { notify } = useLab()
  const [view, setView] = useState<'wall' | 'contact'>('wall')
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
      tabs={[
        { id: 'wall', label: '展墙' },
        { id: 'contact', label: '印样' },
      ]}
      activeTab={view}
      onTabChange={t => setView(t as 'wall' | 'contact')}
    >
      <div className="studio-stage" style={{ alignItems: 'stretch', justifyContent: 'flex-start' }}>
        <div className={`frames-wall${view === 'contact' ? ' is-contact' : ''}`}>
          {frames.map(f => (
            <article key={f.id} className="frame-card">
              <img src={f.image} alt={f.note} />
              <div className="meta">
                <span className="num">{f.date}</span>
                <span>{f.location}</span>
              </div>
              {view === 'wall' && <p>{f.note}</p>}
              {view === 'wall' && !f.id.startsWith('df-') ? null : view === 'wall' && f.id.length > 5 ? (
                <button
                  type="button"
                  className="seg-btn"
                  style={{ alignSelf: 'flex-end', fontSize: 11 }}
                  onClick={() => void removeFrame(f.id)}
                >
                  <Trash2 className="icon" style={{ width: 12, height: 12, display: 'inline', verticalAlign: '-2px' }} />
                </button>
              ) : null}
            </article>
          ))}
        </div>
      </div>

      <aside className="studio-rail">
        <div className="ctrl-group">
          <label className="ctrl-label">新增帧 · 本地存至 IndexedDB</label>
          <label className="file-label">
            <Upload className="icon" style={{ width: 15, height: 15 }} />
            选择照片
            <input
              type="file"
              accept="image/*"
              onChange={async e => {
                const f = e.target.files?.[0]
                if (f) setImage(await readFileAsDataUrl(f, 1000))
              }}
            />
          </label>
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">日期</label>
          <input className="ctrl-input num" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">地点</label>
          <input className="ctrl-input" value={location} onChange={e => setLocation(e.target.value)} />
        </div>
        <div className="ctrl-group">
          <label className="ctrl-label">短注</label>
          <textarea className="ctrl-textarea" placeholder="一句就够。" value={note} onChange={e => setNote(e.target.value)} />
        </div>
        <button type="button" className="lab-btn is-primary" onClick={() => void addFrame()}>
          <Plus className="icon" style={{ width: 15, height: 15 }} />
          归档这一帧
        </button>
      </aside>
    </StudioShell>
  )
}
