import { useEffect, useRef, useState } from 'react'
import { Download, Pause, Play, Upload } from 'lucide-react'
import { SAMPLE_PHOTOS } from '../registry'
import { useLab } from '../state/labStore'
import { downloadCanvasPng, loadImage, readFileAsDataUrl } from '../utils/export'
import { StudioShell } from '../components/StudioShell'

export function CreditsLab() {
  const { notify } = useLab()
  const [tab, setTab] = useState<'subtitle' | 'title' | 'roll'>('subtitle')
  const [photo, setPhoto] = useState(SAMPLE_PHOTOS[3].src)
  const [zh, setZh] = useState('散场之后，灯会再亮一次。')
  const [en, setEn] = useState('After the screen fades, the lights return.')
  const [filmTitle, setFilmTitle] = useState('潮汐未寄')
  const [director, setDirector] = useState('A FILM BY YUYE')
  const [ratio, setRatio] = useState<'2.39' | '1.85' | '16:9'>('2.39')
  const [credits, setCredits] = useState('导演 / 裕野\n摄影 / 北海海岸\n剪辑 / 深夜桌面\n声音 / 北部湾南风\n色彩 / 裕野色谱 YC-01\n\n致谢\n所有在黄昏里停下过脚步的人')
  const [rolling, setRolling] = useState(true)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [scrollY, setScrollY] = useState(0)

  useEffect(() => {
    if (tab !== 'roll' || !rolling) return
    const id = window.setInterval(() => setScrollY(y => (y > 460 ? -240 : y + 1.2)), 30)
    return () => window.clearInterval(id)
  }, [tab, rolling])

  useEffect(() => {
    if (tab === 'roll') return
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const W = 1920, H = 1080
    c.width = W
    c.height = H

    const barH = ratio === '2.39' ? 138 : ratio === '1.85' ? 22 : 0

    const drawOverlay = () => {
      if (barH > 0) {
        ctx.fillStyle = '#0B0C0E'
        ctx.fillRect(0, 0, W, barH)
        ctx.fillRect(0, H - barH, W, barH)
      }
      if (tab === 'subtitle') {
        ctx.textAlign = 'center'
        ctx.fillStyle = 'rgba(0,0,0,0.45)'
        ctx.font = '500 50px "IBM Plex Sans", "Yuye Text SC", sans-serif'
        ctx.fillText(zh, W / 2 + 2, H - barH - 94)
        ctx.fillStyle = '#F7E7A9'
        ctx.fillText(zh, W / 2, H - barH - 96)
        ctx.fillStyle = 'rgba(255,255,255,0.92)'
        ctx.font = '400 28px "IBM Plex Sans", sans-serif'
        ctx.fillText(en, W / 2, H - barH - 46)
      } else {
        ctx.fillStyle = '#0D0E10'
        ctx.fillRect(0, 0, W, H)
        ctx.textAlign = 'center'
        ctx.fillStyle = 'rgba(244,242,238,0.62)'
        ctx.font = '400 24px "DM", sans-serif'
        ctx.fillText(director, W / 2, H / 2 - 96)
        ctx.fillStyle = '#F4F2EE'
        ctx.font = '500 108px "Songti SC", "STSong", serif'
        ctx.fillText(filmTitle, W / 2, H / 2 + 18)
        ctx.fillStyle = 'rgba(244,242,238,0.52)'
        ctx.font = '400 26px "IBM Plex Sans", "Yuye Text SC", sans-serif'
        ctx.fillText(en, W / 2, H / 2 + 104)
      }
    }

    if (tab === 'subtitle') {
      loadImage(photo).then(img => {
        const scale = Math.max(W / img.width, H / img.height)
        const sw = img.width * scale, sh = img.height * scale
        ctx.drawImage(img, (W - sw) / 2, (H - sh) / 2, sw, sh)
        drawOverlay()
      }).catch(() => drawOverlay())
    } else {
      drawOverlay()
    }
  }, [tab, photo, zh, en, filmTitle, director, ratio])

  const exportFrame = () => {
    if (canvasRef.current) {
      downloadCanvasPng(canvasRef.current, `yuye-credits-${tab}.png`)
      notify('已导出 1920×1080 剧照 PNG')
    }
  }

  return (
    <StudioShell
      id="credits"
      variant="cinema"
      controlsTitle="字幕与画幅"
      tabs={[
        { id: 'subtitle', label: '电影字幕' },
        { id: 'title', label: '标题卡' },
        { id: 'roll', label: '演职员表' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as typeof tab)}
      mobilePrimaryAction={
        tab !== 'roll' ? (
          <button type="button" className="lab-btn" onClick={exportFrame}>
            <Download className="icon" style={{ width: 16, height: 16 }} />
            导出剧照
          </button>
        ) : (
          <button type="button" className="lab-btn" onClick={() => setRolling(r => !r)}>
            {rolling ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
            {rolling ? '暂停' : '滚动'}
          </button>
        )
      }
      controls={
        <>
          {tab === 'subtitle' && (
            <>
              <label className="file-label">
                <Upload className="icon" style={{ width: 16, height: 16 }} />
                上传剧照
                <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) setPhoto(await readFileAsDataUrl(f, 1600)) }} />
              </label>
              <div className="sample-strip">
                {SAMPLE_PHOTOS.map(s => (
                  <button key={s.id} type="button" className={`sample-thumb${photo === s.src ? ' is-active' : ''}`} onClick={() => setPhoto(s.src)}>
                    <img src={s.src} alt={s.label} />
                  </button>
                ))}
              </div>
              <div className="ctrl-group">
                <span className="ctrl-label">画幅比例</span>
                <div className="seg-row">
                  {(['2.39', '1.85', '16:9'] as const).map(r => (
                    <button key={r} type="button" className={`seg-btn num${ratio === r ? ' is-active' : ''}`} onClick={() => setRatio(r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="cr-zh">中文字幕</label>
                <input id="cr-zh" className="ctrl-input" value={zh} onChange={e => setZh(e.target.value)} />
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="cr-en">外文辅助字幕</label>
                <input id="cr-en" className="ctrl-input" value={en} onChange={e => setEn(e.target.value)} />
              </div>
            </>
          )}

          {tab === 'title' && (
            <>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="cr-title">片名</label>
                <input id="cr-title" className="ctrl-input" value={filmTitle} onChange={e => setFilmTitle(e.target.value)} />
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="cr-dir">署名</label>
                <input id="cr-dir" className="ctrl-input" value={director} onChange={e => setDirector(e.target.value)} />
              </div>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="cr-sub">副行</label>
                <input id="cr-sub" className="ctrl-input" value={en} onChange={e => setEn(e.target.value)} />
              </div>
            </>
          )}

          {tab === 'roll' && (
            <>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="cr-list">演职员名单</label>
                <textarea id="cr-list" className="ctrl-textarea" style={{ minHeight: 220 }} value={credits} onChange={e => setCredits(e.target.value)} />
              </div>
              <button type="button" className="lab-btn is-primary" onClick={() => setRolling(r => !r)}>
                {rolling ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
                {rolling ? '暂停滚动' : '继续滚动'}
              </button>
            </>
          )}

          {tab !== 'roll' && (
            <button type="button" className="lab-btn is-primary" onClick={exportFrame}>
              <Download className="icon" style={{ width: 16, height: 16 }} />
              导出 1920×1080 PNG
            </button>
          )}
        </>
      }
      guide={<p>切换「电影字幕」「标题卡」与「演职员表」三个模式，支持上传本地剧照与 2.39:1 宽银幕遮幅导出 1080p 高清 PNG。</p>}
    >
      <div className="studio-stage is-darkroom">
        {tab === 'roll' ? (
          <div style={{ width: '100%', aspectRatio: '16/9', background: '#0B0C0E', color: '#F4F2EE', overflow: 'hidden', position: 'relative', display: 'grid', placeItems: 'center' }}>
            <div style={{ transform: `translateY(${-scrollY}px)`, textAlign: 'center', lineHeight: 2.3, fontSize: 'clamp(16px, 1.8vw, 22px)', letterSpacing: '0.14em', whiteSpace: 'pre-line', fontFamily: 'var(--font-serif)' }}>
              {credits}
            </div>
          </div>
        ) : (
          <div className="canvas-frame" style={{ background: '#0B0C0E' }}>
            <canvas ref={canvasRef} />
          </div>
        )}
      </div>
    </StudioShell>
  )
}
