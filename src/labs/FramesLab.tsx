import { useEffect, useRef, useState } from 'react'
import { Download, Plus, Trash2, Upload } from 'lucide-react'
import exifr from 'exifr'
import { ensureLabSeeded, labDb, SEED_DIARY_FRAMES, type DiaryFrameRecord } from '../db/labDb'
import { useLab } from '../state/labStore'
import { exportElementPng, readFileAsDataUrl } from '../utils/export'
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
  const wallRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ensureLabSeeded().then(async () => {
      try {
        const list = await labDb.diaryFrames.orderBy('createdAt').reverse().toArray()
        if (list.length) setFrames(list)
      } catch {}
    })
  }, [])

  const handlePhotoUpload = async (file: File) => {
    setImage(await readFileAsDataUrl(file, 1000))
    try {
      const meta = await exifr.parse(file, ['DateTimeOriginal', 'Model', 'FocalLength', 'FNumber'])
      if (meta?.DateTimeOriginal instanceof Date) {
        setDate(meta.DateTimeOriginal.toISOString().slice(0, 10).replace(/-/g, '.'))
      }
      if (meta?.Model || meta?.FocalLength) {
        const spec = [meta.Model, meta.FocalLength ? `${Math.round(meta.FocalLength)}mm` : '', meta.FNumber ? `f/${Number(meta.FNumber).toFixed(1)}` : '']
          .filter(Boolean)
          .join(' · ')
        if (spec) {
          setNote(prev => prev.trim() ? prev : spec)
          notify(`已读取 EXIF：${spec}`)
        }
      }
    } catch {}
  }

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

  const exportSheet = async () => {
    if (!wallRef.current) return
    await exportElementPng(wallRef.current, `yuye-frames-${view}.png`, 2)
    notify('已导出印样拼图 PNG')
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
          <button type="button" className="lab-btn" onClick={() => void exportSheet()}>
            <Download className="icon" style={{ width: 16, height: 16 }} />
            导出当前印样拼图 PNG
          </button>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <span className="ctrl-label" style={{ fontWeight: 500, color: 'var(--ink)' }}>新增一帧</span>
            <label className="file-label">
              <Upload className="icon" style={{ width: 16, height: 16 }} />
              选择本地照片（读取日期/EXIF）
              <input
                type="file"
                accept="image/*"
                onChange={e => {
                  const f = e.target.files?.[0]
                  if (f) void handlePhotoUpload(f)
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
      guide={<p>将日常照片连同日期与短注储存在本地 IndexedDB 中。上传照片自动调用 <strong>exifr</strong> 读取拍摄日期与机身参数；支持切换画幅、三分辅助线并一键导出当前印样拼图 PNG。</p>}
    >
      <div className="studio-stage is-stretch">
        <div ref={wallRef} className={`frames-wall${view === 'contact' ? ' is-contact' : ''}`}>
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
