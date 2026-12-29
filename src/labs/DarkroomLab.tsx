import { useEffect, useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { SAMPLE_PHOTOS } from '../registry'
import { useLab } from '../state/labStore'
import { hexToRgb } from '../utils/color'
import { downloadCanvasPng, loadImage, readFileAsDataUrl } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'

export function DarkroomLab() {
  const { activePalette, notify } = useLab()
  const [src, setSrc] = useState(SAMPLE_PHOTOS[1].src)
  const [exposure, setExposure] = useState(0)
  const [contrast, setContrast] = useState(12)
  const [warmth, setWarmth] = useState(6)
  const [grain, setGrain] = useState(22)
  const [ca, setCa] = useState(2)
  const [halftone, setHalftone] = useState(0)
  const [paper, setPaper] = useState(20)
  const [split, setSplit] = useState(100)
  const [tintStrength, setTintStrength] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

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

  const render = () => {
    const img = imgRef.current
    const c = canvasRef.current
    if (!img || !c) return
    const maxW = 1000
    const scale = Math.min(1, maxW / img.width)
    const W = Math.round(img.width * scale)
    const H = Math.round(img.height * scale)
    c.width = W
    c.height = H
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
    const tint = hexToRgb(activePalette.colors[2])

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        const rIdx = (y * W + Math.min(W - 1, Math.max(0, x + ca))) * 4
        const bIdx = (y * W + Math.min(W - 1, Math.max(0, x - ca))) * 4
        let r = srcD[rIdx] * expMul + warmth * 0.9
        let g = srcD[i + 1] * expMul
        let b = srcD[bIdx + 2] * expMul - warmth * 0.7

        r = conF * (r - 128) + 128
        g = conF * (g - 128) + 128
        b = conF * (b - 128) + 128

        if (tintStrength > 0) {
          const tf = tintStrength / 100
          r = r * (1 - tf) + tint.r * tf
          g = g * (1 - tf) + tint.g * tf
          b = b * (1 - tf) + tint.b * tf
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

    ctx.drawImage(orig, 0, 0)
    const cutX = Math.round((split / 100) * W)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, cutX, H)
    ctx.clip()
    ctx.drawImage(out, 0, 0)
    ctx.restore()
    if (split > 2 && split < 98) {
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cutX, 0)
      ctx.lineTo(cutX, H)
      ctx.stroke()
    }
  }

  useEffect(() => {
    render()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exposure, contrast, warmth, grain, ca, halftone, paper, split, tintStrength, activePalette])

  const applyPreset = (name: string) => {
    if (name === 'portra') { setExposure(4); setContrast(8); setWarmth(14); setGrain(18); setCa(1); setHalftone(0); setPaper(16) }
    if (name === 'mono') { setExposure(0); setContrast(26); setWarmth(0); setGrain(28); setCa(0); setHalftone(60); setPaper(24) }
    if (name === 'riso') { setExposure(6); setContrast(30); setWarmth(-4); setGrain(16); setCa(3); setHalftone(45); setPaper(36); setTintStrength(24) }
    if (name === 'reset') { setExposure(0); setContrast(0); setWarmth(0); setGrain(0); setCa(0); setHalftone(0); setPaper(0); setTintStrength(0) }
  }

  return (
    <StudioShell id="darkroom">
      <div className="studio-stage">
        <div className="canvas-frame">
          <canvas ref={canvasRef} />
        </div>
        <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>前后对比</span>
          <input type="range" className="ctrl-range" min={0} max={100} value={split} onChange={e => setSplit(+e.target.value)} />
        </div>
      </div>

      <aside className="studio-rail">
        <PaletteSyncBar onApply={() => setTintStrength(22)} />
        <label className="file-label">
          <Upload className="icon" style={{ width: 15, height: 15 }} />
          上传本地照片
          <input
            type="file"
            accept="image/*"
            onChange={async e => {
              const f = e.target.files?.[0]
              if (f) setSrc(await readFileAsDataUrl(f, 1200))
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
        <div className="seg-row">
          <button type="button" className="seg-btn" onClick={() => applyPreset('portra')}>暖负片</button>
          <button type="button" className="seg-btn" onClick={() => applyPreset('mono')}>印刷网点</button>
          <button type="button" className="seg-btn" onClick={() => applyPreset('riso')}>孔版纸感</button>
          <button type="button" className="seg-btn" onClick={() => applyPreset('reset')}>还原</button>
        </div>

        {[
          ['曝光', exposure, setExposure, -40, 40],
          ['反差', contrast, setContrast, -40, 60],
          ['色温', warmth, setWarmth, -30, 30],
          ['颗粒', grain, setGrain, 0, 60],
          ['色散', ca, setCa, 0, 8],
          ['印刷网点', halftone, setHalftone, 0, 100],
          ['纸上质感', paper, setPaper, 0, 100],
          ['色谱染色', tintStrength, setTintStrength, 0, 50],
        ].map(([label, val, setter, min, max]) => (
          <div className="ctrl-group" key={label as string}>
            <label className="ctrl-label">
              {label as string}
              <output className="mono">{val as number}</output>
            </label>
            <input
              type="range"
              className="ctrl-range"
              min={min as number}
              max={max as number}
              value={val as number}
              onChange={e => (setter as (n: number) => void)(+e.target.value)}
            />
          </div>
        ))}

        <button
          type="button"
          className="lab-btn is-primary"
          onClick={() => {
            if (canvasRef.current) {
              downloadCanvasPng(canvasRef.current, 'yuye-darkroom.png')
              notify('已导出暗房成片 PNG')
            }
          }}
        >
          <Download className="icon" style={{ width: 15, height: 15 }} />
          导出高清 PNG
        </button>
      </aside>
    </StudioShell>
  )
}
