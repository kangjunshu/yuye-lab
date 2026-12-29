import { useEffect, useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import exifr from 'exifr'
import { SAMPLE_PHOTOS } from '../registry'
import { useLab } from '../state/labStore'
import { hexToRgb } from '../utils/color'
import { downloadCanvasPng, loadImage, readFileAsDataUrl } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'
import { Switch } from '../components/ui/Switch'
import { Collapsible } from '../components/ui/Collapsible'

interface ExifInfo {
  camera: string
  lens: string
  params: string
}

function formatShutter(t?: number) {
  if (!t || t <= 0) return ''
  return t >= 1 ? `${t.toFixed(1)}s` : `1/${Math.round(1 / t)}s`
}

export function DarkroomLab() {
  const { activePalette, notify } = useLab()
  const [src, setSrc] = useState(SAMPLE_PHOTOS[1].src)
  const [exposure, setExposure] = useState(0)
  const [contrast, setContrast] = useState(12)
  const [warmth, setWarmth] = useState(6)
  const [saturation, setSaturation] = useState(0)
  const [highlights, setHighlights] = useState(0)
  const [shadows, setShadows] = useState(0)
  const [vignette, setVignette] = useState(14)
  const [grain, setGrain] = useState(18)
  const [ca, setCa] = useState(1)
  const [halftone, setHalftone] = useState(0)
  const [paper, setPaper] = useState(12)
  const [split, setSplit] = useState(100)
  const [tintStrength, setTintStrength] = useState(0)
  const [showFrame, setShowFrame] = useState(true)
  const [exif, setExif] = useState<ExifInfo>({
    camera: 'LUMIX S5M2',
    lens: 'SIGMA 24-70mm F2.8 DG DN',
    params: '35mm  f/2.8  1/500s  ISO 100',
  })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const histRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const draggingSplit = useRef(false)

  useEffect(() => {
    let alive = true
    loadImage(src).then(img => {
      if (!alive) return
      imgRef.current = img
      render()
    }).catch(() => notify('照片加载失败'))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src])

  const drawHistogram = (data: Uint8ClampedArray) => {
    const hc = histRef.current
    if (!hc) return
    const hctx = hc.getContext('2d')
    if (!hctx) return
    const W = 256, H = 76
    hc.width = W; hc.height = H
    const rB = new Uint32Array(256)
    const gB = new Uint32Array(256)
    const bB = new Uint32Array(256)
    const lB = new Uint32Array(256)
    for (let i = 0; i < data.length; i += 16) {
      const r = data[i], g = data[i + 1], b = data[i + 2]
      rB[r]++; gB[g]++; bB[b]++
      lB[Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b))]++
    }
    let maxV = 1
    for (let i = 2; i < 254; i++) {
      maxV = Math.max(maxV, rB[i], gB[i], bB[i], lB[i])
    }
    hctx.fillStyle = '#0B0E14'
    hctx.fillRect(0, 0, W, H)
    const drawCurve = (bins: Uint32Array, color: string) => {
      hctx.beginPath()
      hctx.moveTo(0, H)
      for (let i = 0; i < 256; i++) {
        const y = H - Math.min(H - 2, (bins[i] / maxV) * (H - 6))
        hctx.lineTo(i, y)
      }
      hctx.lineTo(255, H)
      hctx.closePath()
      hctx.fillStyle = color
      hctx.fill()
    }
    drawCurve(lB, 'rgba(240,244,250,0.22)')
    drawCurve(rB, 'rgba(255,95,95,0.34)')
    drawCurve(gB, 'rgba(95,220,145,0.30)')
    drawCurve(bB, 'rgba(90,175,255,0.36)')
  }

  const render = () => {
    const img = imgRef.current
    const c = canvasRef.current
    if (!img || !c) return
    const maxW = 1080
    const scale = Math.min(1, maxW / img.width)
    const W = Math.round(img.width * scale)
    const H = Math.round(img.height * scale)
    const pad = showFrame ? Math.round(W * 0.045) : 0
    const footerH = showFrame ? Math.round(Math.max(76, W * 0.11)) : 0
    c.width = W + pad * 2
    c.height = H + pad + footerH
    const ctx = c.getContext('2d')
    if (!ctx) return

    const orig = document.createElement('canvas')
    orig.width = W; orig.height = H
    const octx = orig.getContext('2d')!
    octx.drawImage(img, 0, 0, W, H)

    const out = document.createElement('canvas')
    out.width = W; out.height = H
    const fctx = out.getContext('2d')!
    fctx.drawImage(orig, 0, 0)

    const imgData = fctx.getImageData(0, 0, W, H)
    const d = imgData.data
    const srcD = octx.getImageData(0, 0, W, H).data
    const expMul = Math.pow(2, exposure / 40)
    const conF = (259 * (contrast + 255)) / (255 * (259 - contrast))
    const satMul = 1 + saturation / 100
    const tint = hexToRgb(activePalette.colors[2])

    for (let y = 0; y < H; y++) {
      const ny = (y / H - 0.5) * 2
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        const rIdx = (y * W + Math.min(W - 1, Math.max(0, x + ca))) * 4
        const bIdx = (y * W + Math.min(W - 1, Math.max(0, x - ca))) * 4
        let r = srcD[rIdx] * expMul + warmth * 0.9
        let g = srcD[i + 1] * expMul
        let b = srcD[bIdx + 2] * expMul - warmth * 0.7

        // Shadows / Highlights gentle curve
        const lumN = Math.max(0, Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 255))
        if (shadows !== 0) {
          const sm = (1 - lumN) * (1 - lumN) * shadows * 0.65
          r += sm; g += sm; b += sm
        }
        if (highlights !== 0) {
          const hm = lumN * lumN * highlights * 0.65
          r += hm; g += hm; b += hm
        }

        // Contrast
        r = conF * (r - 128) + 128
        g = conF * (g - 128) + 128
        b = conF * (b - 128) + 128

        // Saturation
        if (saturation !== 0) {
          const gray = 0.299 * r + 0.587 * g + 0.114 * b
          r = gray + (r - gray) * satMul
          g = gray + (g - gray) * satMul
          b = gray + (b - gray) * satMul
        }

        if (tintStrength > 0) {
          const tf = tintStrength / 100
          r = r * (1 - tf) + tint.r * tf
          g = g * (1 - tf) + tint.g * tf
          b = b * (1 - tf) + tint.b * tf
        }

        if (vignette > 0) {
          const nx = (x / W - 0.5) * 2
          const v = Math.max(0, 1 - (nx * nx + ny * ny) * 0.26 * (vignette / 50))
          r *= v; g *= v; b *= v
        }

        if (grain > 0) {
          const n = (Math.random() - 0.5) * grain * 1.4
          r += n; g += n; b += n
        }

        d[i] = Math.max(0, Math.min(255, r))
        d[i + 1] = Math.max(0, Math.min(255, g))
        d[i + 2] = Math.max(0, Math.min(255, b))
      }
    }
    fctx.putImageData(imgData, 0, 0)
    drawHistogram(d)

    if (halftone > 0) {
      const step = Math.max(5, Math.round(14 - halftone * 0.08))
      const htData = fctx.getImageData(0, 0, W, H).data
      fctx.fillStyle = activePalette.colors[0]
      fctx.fillRect(0, 0, W, H)
      fctx.fillStyle = activePalette.colors[4]
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          const idx = (y * W + x) * 4
          const lum = (0.299 * htData[idx] + 0.587 * htData[idx + 1] + 0.114 * htData[idx + 2]) / 255
          const rad = (1 - lum) * step * 0.56
          if (rad > 0.4) {
            fctx.beginPath()
            fctx.arc(x + step / 2, y + step / 2, rad, 0, Math.PI * 2)
            fctx.fill()
          }
        }
      }
    }

    if (paper > 0) {
      fctx.fillStyle = `rgba(245, 238, 224, ${paper * 0.0028})`
      fctx.fillRect(0, 0, W, H)
    }

    // Gallery frame background
    if (showFrame) {
      ctx.fillStyle = '#FBFBF9'
      ctx.fillRect(0, 0, c.width, c.height)
    }

    ctx.drawImage(orig, pad, pad)
    const cutX = Math.round((split / 100) * W)
    ctx.save()
    ctx.beginPath()
    ctx.rect(pad, pad, cutX, H)
    ctx.clip()
    ctx.drawImage(out, pad, pad)
    ctx.restore()
    if (split > 2 && split < 98) {
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(pad + cutX, pad)
      ctx.lineTo(pad + cutX, pad + H)
      ctx.stroke()
    }

    if (showFrame) {
      const cy = pad + H + footerH / 2
      ctx.fillStyle = '#11161D'
      ctx.font = `600 ${Math.max(15, Math.round(W * 0.021))}px "IBM Plex Sans", sans-serif`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(exif.camera || 'CAMERA', pad + 4, cy - footerH * 0.14)
      ctx.fillStyle = '#6B7280'
      ctx.font = `400 ${Math.max(12, Math.round(W * 0.015))}px "IBM Plex Sans", sans-serif`
      ctx.fillText(exif.lens || '', pad + 4, cy + footerH * 0.17)

      ctx.textAlign = 'right'
      ctx.fillStyle = '#1F2937'
      ctx.font = `500 ${Math.max(13, Math.round(W * 0.017))}px "DM", ui-monospace, monospace`
      ctx.fillText(exif.params || '', pad + W - 4, cy)
      ctx.textAlign = 'left'
    }
  }

  useEffect(() => {
    render()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exposure, contrast, warmth, saturation, highlights, shadows, vignette, grain, ca, halftone, paper, split, tintStrength, activePalette, showFrame, exif])

  const applyPreset = (name: string) => {
    if (name === 'portra') { setExposure(4); setContrast(8); setWarmth(12); setSaturation(-6); setHighlights(-12); setShadows(16); setVignette(10); setGrain(16); setCa(1); setHalftone(0); setPaper(10); setTintStrength(0) }
    if (name === 'cinestill') { setExposure(2); setContrast(20); setWarmth(-14); setSaturation(8); setHighlights(-6); setShadows(10); setVignette(24); setGrain(26); setCa(3); setHalftone(0); setPaper(6); setTintStrength(10) }
    if (name === 'chrome') { setExposure(-2); setContrast(22); setWarmth(-4); setSaturation(-24); setHighlights(-16); setShadows(-8); setVignette(16); setGrain(12); setCa(0); setHalftone(0); setPaper(4); setTintStrength(0) }
    if (name === 'hp5') { setExposure(0); setContrast(30); setWarmth(0); setSaturation(-100); setHighlights(-6); setShadows(12); setVignette(18); setGrain(32); setCa(0); setHalftone(0); setPaper(8); setTintStrength(0) }
    if (name === 'gold') { setExposure(6); setContrast(12); setWarmth(22); setSaturation(14); setHighlights(-10); setShadows(14); setVignette(14); setGrain(22); setCa(1); setHalftone(0); setPaper(14); setTintStrength(0) }
    if (name === 'riso') { setExposure(6); setContrast(30); setWarmth(-4); setSaturation(0); setHighlights(0); setShadows(0); setVignette(0); setGrain(14); setCa(3); setHalftone(46); setPaper(32); setTintStrength(24) }
    if (name === 'reset') { setExposure(0); setContrast(0); setWarmth(0); setSaturation(0); setHighlights(0); setShadows(0); setVignette(0); setGrain(0); setCa(0); setHalftone(0); setPaper(0); setTintStrength(0) }
  }

  const handleUpload = async (file: File) => {
    setSrc(await readFileAsDataUrl(file, 1400))
    try {
      const data = await exifr.parse(file, ['Make', 'Model', 'LensModel', 'FocalLength', 'FNumber', 'ExposureTime', 'ISO'])
      if (data) {
        const parts = [
          data.FocalLength ? `${Math.round(data.FocalLength)}mm` : '',
          data.FNumber ? `f/${Number(data.FNumber).toFixed(1)}` : '',
          formatShutter(data.ExposureTime),
          data.ISO ? `ISO ${data.ISO}` : '',
        ].filter(Boolean)
        setExif({
          camera: [data.Make, data.Model].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim() || exif.camera,
          lens: data.LensModel || '',
          params: parts.join('  ') || exif.params,
        })
        notify('已读取照片 EXIF 参数')
      }
    } catch {
      // ignore missing EXIF
    }
  }

  const exportImg = () => {
    if (canvasRef.current) {
      downloadCanvasPng(canvasRef.current, 'yuye-darkroom.png')
      notify('已导出暗房成片 PNG')
    }
  }

  const updateSplitFromPointer = (clientX: number, target: HTMLCanvasElement) => {
    const r = target.getBoundingClientRect()
    const pct = Math.max(0, Math.min(100, Math.round(((clientX - r.left) / r.width) * 100)))
    setSplit(pct)
  }

  return (
    <StudioShell
      id="darkroom"
      variant="atelier"
      controlsTitle="显影参数"
      mobilePrimaryAction={
        <button type="button" className="lab-btn" onClick={exportImg}>
          <Download className="icon" style={{ width: 16, height: 16 }} />
          导出 PNG
        </button>
      }
      controls={
        <>
          <PaletteSyncBar onApply={() => setTintStrength(22)} />
          <label className="file-label">
            <Upload className="icon" style={{ width: 16, height: 16 }} />
            上传本地照片（自动读取 EXIF）
            <input
              type="file"
              accept="image/*"
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) void handleUpload(f)
              }}
            />
          </label>
          <div className="sample-strip">
            {SAMPLE_PHOTOS.map(s => (
              <button key={s.id} type="button" className={`sample-thumb${src === s.src ? ' is-active' : ''}`} onClick={() => setSrc(s.src)}>
                <img src={s.src} alt={s.label} />
              </button>
            ))}
          </div>

          <div className="ctrl-group">
            <span className="ctrl-label">实时 RGB / 亮度直方图</span>
            <canvas ref={histRef} style={{ width: '100%', height: 76, borderRadius: 10, border: '1px solid var(--line)' }} />
          </div>

          <div className="ctrl-group">
            <span className="ctrl-label">胶片预设</span>
            <div className="seg-row">
              {([
                ['portra', 'Portra 400'],
                ['cinestill', 'CineStill 800T'],
                ['chrome', 'Classic Chrome'],
                ['hp5', 'Ilford HP5'],
                ['gold', 'Kodak Gold'],
                ['riso', '孔版网点'],
                ['reset', '还原'],
              ] as const).map(([k, l]) => (
                <button key={k} type="button" className="seg-btn" onClick={() => applyPreset(k)}>{l}</button>
              ))}
            </div>
          </div>

          <Slider label="曝光" value={exposure} min={-40} max={40} onChange={setExposure} />
          <Slider label="反差" value={contrast} min={-40} max={60} onChange={setContrast} />
          <Slider label="色温" value={warmth} min={-30} max={30} onChange={setWarmth} />
          <Slider label="饱和度" value={saturation} min={-100} max={60} onChange={setSaturation} />

          <Collapsible title="光影、暗角与网点">
            <Slider label="高光" value={highlights} min={-40} max={40} onChange={setHighlights} />
            <Slider label="阴影" value={shadows} min={-40} max={40} onChange={setShadows} />
            <Slider label="暗角" value={vignette} min={0} max={60} onChange={setVignette} />
            <Slider label="颗粒" value={grain} min={0} max={60} onChange={setGrain} />
            <Slider label="色散" value={ca} min={0} max={8} onChange={setCa} />
            <Slider label="印刷网点" value={halftone} min={0} max={100} onChange={setHalftone} />
            <Slider label="纸上质感" value={paper} min={0} max={100} onChange={setPaper} />
            <Slider label="色谱染色" value={tintStrength} min={0} max={50} onChange={setTintStrength} />
          </Collapsible>

          <Collapsible title="EXIF 画廊白框（exifr）" defaultOpen>
            <Switch label="显示 EXIF 署名白框" checked={showFrame} onCheckedChange={setShowFrame} />
            <input className="ctrl-input" placeholder="机身" value={exif.camera} onChange={e => setExif(prev => ({ ...prev, camera: e.target.value }))} />
            <input className="ctrl-input" placeholder="镜头" value={exif.lens} onChange={e => setExif(prev => ({ ...prev, lens: e.target.value }))} />
            <input className="ctrl-input mono" placeholder="35mm  f/2.8  1/500s  ISO 100" value={exif.params} onChange={e => setExif(prev => ({ ...prev, params: e.target.value }))} />
          </Collapsible>

          <button type="button" className="lab-btn is-primary" onClick={exportImg}>
            <Download className="icon" style={{ width: 16, height: 16 }} />
            导出高清 PNG
          </button>
        </>
      }
      guide={<p>支持直接上传原图，通过 <strong>exifr</strong> 自动读取机身、镜头、光圈、快门与 ISO 并生成可编辑的画廊署名白框。直接在照片上左右拖动即可对比原片与调色结果，右侧直方图实时反馈 RGB 与亮度分布。</p>}
    >
      <div className="studio-stage is-stretch">
        <div className="studio-stage is-darkroom">
          <div className="canvas-frame" style={{ background: 'transparent', cursor: 'ew-resize' }}>
            <canvas
              ref={canvasRef}
              onPointerDown={e => { draggingSplit.current = true; e.currentTarget.setPointerCapture(e.pointerId); updateSplitFromPointer(e.clientX, e.currentTarget) }}
              onPointerMove={e => { if (draggingSplit.current) updateSplitFromPointer(e.clientX, e.currentTarget) }}
              onPointerUp={() => { draggingSplit.current = false }}
              onPointerCancel={() => { draggingSplit.current = false }}
            />
          </div>
        </div>
        <Slider label="前后对比分割（亦可直接在图上拖拽）" value={split} min={0} max={100} formatValue={v => `${v}%`} onChange={setSplit} />
      </div>
    </StudioShell>
  )
}
