import { useEffect, useRef, useState } from 'react'
import { Download, Pause, Play, Upload, Video } from 'lucide-react'
import { SAMPLE_PHOTOS } from '../registry'
import { useLab } from '../state/labStore'
import { downloadCanvasPng, loadImage, readFileAsDataUrl, recordCanvasClip, supportsCanvasVideoRecording } from '../utils/export'
import { StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'

type CreditsTab = 'subtitle' | 'stitch' | 'title' | 'roll'

function parseSrtLines(raw: string): string[] {
  return raw
    .split(/\r?\n\r?\n/)
    .map(block => block.split(/\r?\n/).filter(l => l.trim() && !/^\d+$/.test(l.trim()) && !l.includes('-->')).join(' / ').trim())
    .filter(Boolean)
    .slice(0, 12)
}

function buildSrt(lines: string[]): string {
  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = Math.floor(sec % 60)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},000`
  }
  return lines
    .map((line, i) => `${i + 1}\n${fmt(i * 3)} --> ${fmt(i * 3 + 2)}\n${line}`)
    .join('\n\n')
}

function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function CreditsLab() {
  const { notify } = useLab()
  const [tab, setTab] = useState<CreditsTab>('subtitle')
  const [photo, setPhoto] = useState(SAMPLE_PHOTOS[3].src)
  const [zh, setZh] = useState('散场之后，灯会再亮一次。')
  const [en, setEn] = useState('After the screen fades, the lights return.')
  const [stitchLines, setStitchLines] = useState('有些日子当时并未留意\n散场了才觉可惜\n偶尔写起从前\n更多时候，还是期待明天')
  const [filmTitle, setFilmTitle] = useState('潮汐未寄')
  const [director, setDirector] = useState('A FILM BY YUYE')
  const [ratio, setRatio] = useState<'2.39' | '1.85' | '16:9'>('2.39')
  const [credits, setCredits] = useState('导演 / 裕野\n摄影 / 北海海岸\n剪辑 / 深夜桌面\n声音 / 北部湾南风\n色彩 / 裕野色谱 YC-01\n\n致谢\n所有在黄昏里停下过脚步的人')
  const [rolling, setRolling] = useState(true)
  const [rollSpeed, setRollSpeed] = useState(52)
  const [recording, setRecording] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Subtitle / Stitch / Title Canvas render
  useEffect(() => {
    if (tab === 'roll') return
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return

    if (tab === 'title') {
      const W = 1920, H = 1080
      c.width = W; c.height = H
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
      ctx.textAlign = 'left'
      return
    }

    const barH = ratio === '2.39' ? 138 : ratio === '1.85' ? 22 : 0
    loadImage(photo).then(img => {
      if (tab === 'subtitle') {
        const W = 1920, H = 1080
        c.width = W; c.height = H
        const scale = Math.max(W / img.width, H / img.height)
        const sw = img.width * scale, sh = img.height * scale
        ctx.drawImage(img, (W - sw) / 2, (H - sh) / 2, sw, sh)
        if (barH > 0) {
          ctx.fillStyle = '#0B0C0E'
          ctx.fillRect(0, 0, W, barH)
          ctx.fillRect(0, H - barH, W, barH)
        }
        ctx.textAlign = 'center'
        ctx.fillStyle = 'rgba(0,0,0,0.55)'
        ctx.font = '500 50px "IBM Plex Sans", "Yuye Text SC", sans-serif'
        ctx.fillText(zh, W / 2 + 2, H - barH - 94)
        ctx.fillStyle = '#F7E7A9'
        ctx.fillText(zh, W / 2, H - barH - 96)
        ctx.fillStyle = 'rgba(255,255,255,0.92)'
        ctx.font = '400 28px "IBM Plex Sans", sans-serif'
        ctx.fillText(en, W / 2, H - barH - 46)
        ctx.textAlign = 'left'
      } else {
        // Movie dialogue still stitcher
        const lines = stitchLines.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 8)
        const W = 1280
        const topH = Math.round(W / (ratio === '2.39' ? 2.1 : ratio === '1.85' ? 1.85 : 16 / 9))
        const sliceH = 128
        const H = topH + Math.max(0, lines.length - 1) * sliceH
        c.width = W; c.height = H
        const drawCover = (dx: number, dy: number, dw: number, dh: number, srcYBias: number) => {
          const scale = Math.max(dw / img.width, dh / img.height)
          const sw = img.width * scale, sh = img.height * scale
          ctx.save()
          ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip()
          ctx.drawImage(img, dx + (dw - sw) / 2, dy + (dh - sh) * srcYBias, sw, sh)
          ctx.restore()
        }
        drawCover(0, 0, W, topH, 0.5)
        ctx.textAlign = 'center'
        lines.forEach((line, idx) => {
          const yBase = idx === 0 ? 0 : topH + (idx - 1) * sliceH
          const hBox = idx === 0 ? topH : sliceH
          if (idx > 0) {
            drawCover(0, yBase, W, sliceH, 0.88)
            ctx.fillStyle = 'rgba(0,0,0,0.22)'
            ctx.fillRect(0, yBase, W, sliceH)
            ctx.fillStyle = 'rgba(255,255,255,0.12)'
            ctx.fillRect(0, yBase, W, 1)
          }
          const ty = yBase + hBox - (idx === 0 ? 40 : 44)
          ctx.font = '500 36px "IBM Plex Sans", "Yuye Text SC", sans-serif'
          ctx.fillStyle = 'rgba(0,0,0,0.65)'
          ctx.fillText(line, W / 2 + 2, ty + 2)
          ctx.fillStyle = '#FFFFFF'
          ctx.fillText(line, W / 2, ty)
        })
        ctx.textAlign = 'left'
      }
    }).catch(() => {})
  }, [tab, photo, zh, en, stitchLines, filmTitle, director, ratio])

  // 60fps 1920x1080 Canvas Credit Roll
  useEffect(() => {
    if (tab !== 'roll') return
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const W = 1920, H = 1080
    c.width = W; c.height = H
    const lines = credits.split('\n')
    let y = H * 0.65
    let raf = 0
    let last = performance.now()

    const renderRoll = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (rolling) y -= rollSpeed * dt
      const totalH = lines.length * 74
      if (y < -totalH - 120) y = H + 80

      ctx.fillStyle = '#07080B'
      ctx.fillRect(0, 0, W, H)
      ctx.textAlign = 'center'
      lines.forEach((line, i) => {
        const ly = y + i * 74
        if (ly < -80 || ly > H + 80) return
        const isHead = line.trim() === '致谢'
        ctx.fillStyle = isHead ? '#F7E7A9' : '#F4F2EE'
        ctx.font = isHead ? '500 40px "IBM Plex Sans", "Yuye Text SC", sans-serif' : '400 34px "Songti SC", "STSong", serif'
        ctx.fillText(line, W / 2, ly)
      })
      // Soft top/bottom vignette mask
      const topG = ctx.createLinearGradient(0, 0, 0, 180)
      topG.addColorStop(0, '#07080B'); topG.addColorStop(1, 'rgba(7,8,11,0)')
      ctx.fillStyle = topG; ctx.fillRect(0, 0, W, 180)
      const botG = ctx.createLinearGradient(0, H - 180, 0, H)
      botG.addColorStop(0, 'rgba(7,8,11,0)'); botG.addColorStop(1, '#07080B')
      ctx.fillStyle = botG; ctx.fillRect(0, H - 180, W, 180)

      raf = requestAnimationFrame(renderRoll)
    }
    raf = requestAnimationFrame(renderRoll)
    return () => cancelAnimationFrame(raf)
  }, [tab, credits, rolling, rollSpeed])

  const exportFrame = () => {
    if (canvasRef.current) {
      downloadCanvasPng(canvasRef.current, `yuye-credits-${tab}.png`)
      notify(`已导出 ${tab === 'stitch' ? '台词拼图' : '1920×1080 剧照'} PNG`)
    }
  }

  const recordRoll = async () => {
    if (!canvasRef.current || !supportsCanvasVideoRecording()) {
      notify('当前浏览器不支持 WebM 录制')
      return
    }
    setRecording(true)
    try {
      await recordCanvasClip(canvasRef.current, 6000, 'yuye-credits-roll-6s.webm')
      notify('已导出演职员表 6s 视频 WebM')
    } catch {
      notify('录制失败')
    } finally {
      setRecording(false)
    }
  }

  const handleSrtImport = async (file: File) => {
    const raw = await file.text()
    const lines = parseSrtLines(raw)
    if (lines.length) {
      setStitchLines(lines.slice(0, 6).join('\n'))
      setZh(lines[0])
      notify(`已从 SRT 导入 ${lines.length} 条台词`)
    } else {
      notify('未识别到有效 SRT 台词')
    }
  }

  return (
    <StudioShell
      id="credits"
      variant="cinema"
      controlsTitle="字幕、拼图与 SRT"
      tabs={[
        { id: 'subtitle', label: '电影字幕' },
        { id: 'stitch', label: '台词拼图' },
        { id: 'title', label: '标题卡' },
        { id: 'roll', label: '演职员表' },
      ]}
      activeTab={tab}
      onTabChange={t => setTab(t as CreditsTab)}
      mobilePrimaryAction={
        tab !== 'roll' ? (
          <button type="button" className="lab-btn" onClick={exportFrame}>
            <Download className="icon" style={{ width: 16, height: 16 }} />
            导出 PNG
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
          {(tab === 'subtitle' || tab === 'stitch') && (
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
            </>
          )}

          {tab === 'subtitle' && (
            <>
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

          {tab === 'stitch' && (
            <>
              <div className="ctrl-group">
                <label className="ctrl-label" htmlFor="cr-stitch">多行台词（每行一格）</label>
                <textarea id="cr-stitch" className="ctrl-textarea" style={{ minHeight: 130 }} value={stitchLines} onChange={e => setStitchLines(e.target.value)} />
              </div>
              <div className="btn-row">
                <label className="seg-btn" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                  导入 .SRT
                  <input type="file" accept=".srt,text/plain" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) void handleSrtImport(f) }} />
                </label>
                <button type="button" className="seg-btn" onClick={() => { downloadText(buildSrt(stitchLines.split('\n').filter(Boolean)), 'yuye-dialogue.srt'); notify('已导出 .SRT 字幕文件') }}>
                  导出 .SRT
                </button>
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
                <textarea id="cr-list" className="ctrl-textarea" style={{ minHeight: 200 }} value={credits} onChange={e => setCredits(e.target.value)} />
              </div>
              <Slider label="滚动速度" value={rollSpeed} min={18} max={140} formatValue={v => `${v}px/s`} onChange={setRollSpeed} />
              <div className="btn-row">
                <button type="button" className="lab-btn" onClick={() => setRolling(r => !r)}>
                  {rolling ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
                  {rolling ? '暂停' : '继续'}
                </button>
                <button type="button" className="lab-btn is-primary" disabled={recording} onClick={() => void recordRoll()}>
                  <Video className="icon" style={{ width: 16, height: 16 }} />
                  {recording ? '录制中…' : '导出 6s WebM'}
                </button>
              </div>
            </>
          )}

          {tab !== 'roll' && (
            <button type="button" className="lab-btn is-primary" onClick={exportFrame}>
              <Download className="icon" style={{ width: 16, height: 16 }} />
              {tab === 'stitch' ? '导出台词拼图 PNG' : '导出 1920×1080 PNG'}
            </button>
          )}
        </>
      }
      guide={<p>新增「台词拼图」一键生成经典电影多行切片拼接图，并支持导入/导出标准 <code>.SRT</code> 字幕文件；「演职员表」升级为 60fps <code>1920×1080</code> Canvas 滚动渲染与 6s WebM 视频导出。</p>}
    >
      <div className="studio-stage is-darkroom">
        <div className="canvas-frame" style={{ background: '#07080B', maxWidth: tab === 'stitch' ? 680 : '100%' }}>
          <canvas ref={canvasRef} />
        </div>
      </div>
    </StudioShell>
  )
}
