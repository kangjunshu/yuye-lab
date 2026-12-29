import { useEffect, useRef, useState } from 'react'
import { Download, Mic, Pause, Play, Upload } from 'lucide-react'
import { useLab } from '../state/labStore'
import { downloadCanvasPng } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Switch } from '../components/ui/Switch'

type Mode = 'rings' | 'bars' | 'ribbon' | 'dots'

export function SoundformLab() {
  const { activePalette, notify } = useLab()
  const [mode, setMode] = useState<Mode>('rings')
  const [title, setTitle] = useState('海岸谐波 09')
  const [playing, setPlaying] = useState(false)
  const [frozen, setFrozen] = useState(false)
  const [colors, setColors] = useState<[string, string, string, string, string]>([...activePalette.colors])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const synthRef = useRef<OscillatorNode[]>([])

  const stopAll = () => {
    synthRef.current.forEach(o => { try { o.stop() } catch {} })
    synthRef.current = []
    audioElRef.current?.pause()
    setPlaying(false)
  }

  const startSynth = () => {
    stopAll()
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ac = ctxRef.current || new AC()
    ctxRef.current = ac
    const an = ac.createAnalyser()
    an.fftSize = 256
    const master = ac.createGain()
    master.gain.value = 0.08
    an.connect(master)
    master.connect(ac.destination)
    const freqs = [130.81, 196.0, 261.63, 329.63]
    synthRef.current = freqs.map((f, i) => {
      const osc = ac.createOscillator()
      osc.type = i % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.value = f
      const lfo = ac.createOscillator()
      const lg = ac.createGain()
      lfo.frequency.value = 0.12 + i * 0.07
      lg.gain.value = 1.8
      lfo.connect(lg)
      lg.connect(osc.frequency)
      lfo.start()
      osc.connect(an)
      osc.start()
      return osc
    })
    analyserRef.current = an
    void ac.resume()
    setPlaying(true)
    setFrozen(false)
  }

  const startMic = async () => {
    stopAll()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ac = ctxRef.current || new AC()
      ctxRef.current = ac
      const an = ac.createAnalyser()
      an.fftSize = 256
      ac.createMediaStreamSource(stream).connect(an)
      analyserRef.current = an
      setPlaying(true)
      setFrozen(false)
    } catch {
      notify('未授予麦克风权限')
    }
  }

  const startFile = (file: File) => {
    stopAll()
    const url = URL.createObjectURL(file)
    const el = new Audio(url)
    audioElRef.current = el
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ac = ctxRef.current || new AC()
    ctxRef.current = ac
    const an = ac.createAnalyser()
    an.fftSize = 256
    const src = ac.createMediaElementSource(el)
    src.connect(an)
    an.connect(ac.destination)
    analyserRef.current = an
    void el.play()
    setPlaying(true)
    setFrozen(false)
  }

  useEffect(() => () => stopAll(), [])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    const W = 1200, H = 1600
    c.width = W; c.height = H
    let raf = 0
    let t = 0
    const freq = new Uint8Array(128)

    const draw = () => {
      const [bg, surface, primary, accent, ink] = colors
      if (analyserRef.current && playing && !frozen) {
        analyserRef.current.getByteFrequencyData(freq)
      } else if (!frozen) {
        for (let i = 0; i < freq.length; i++) {
          freq[i] = Math.round(90 + 70 * Math.sin(i * 0.17 + t) * Math.cos(i * 0.05 - t * 0.7))
        }
      }

      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      const cx = W / 2, cy = H / 2 - 40
      if (mode === 'rings') {
        for (let r = 0; r < 14; r++) {
          ctx.beginPath()
          const base = 90 + r * 26
          for (let a = 0; a <= 128; a++) {
            const ang = (a / 128) * Math.PI * 2
            const amp = (freq[a % freq.length] / 255) * (20 + r * 2.2)
            const rad = base + amp * Math.sin(ang * 3 + t * 0.8 + r * 0.25)
            const x = cx + Math.cos(ang) * rad
            const y = cy + Math.sin(ang) * rad
            if (a === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.strokeStyle = r % 4 === 0 ? accent : r % 2 === 0 ? primary : ink
          ctx.lineWidth = r % 4 === 0 ? 2.6 : 1.25
          ctx.globalAlpha = 0.86 - r * 0.04
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      } else if (mode === 'bars') {
        const count = 48
        const innerW = W - 220
        const bw = innerW / count
        for (let i = 0; i < count; i++) {
          const v = freq[(i * 2) % freq.length] / 255
          const bh = 80 + v * 680
          ctx.fillStyle = i % 7 === 0 ? accent : i % 2 === 0 ? primary : ink
          ctx.fillRect(110 + i * bw + 3, cy - bh / 2, bw - 6, bh)
        }
      } else if (mode === 'ribbon') {
        for (let l = 0; l < 12; l++) {
          ctx.beginPath()
          for (let x = 100; x <= W - 100; x += 14) {
            const idx = Math.floor(((x - 100) / (W - 200)) * (freq.length - 1))
            const y = 380 + l * 68 + (freq[idx] / 255 - 0.5) * 140 * Math.sin(t + l * 0.4)
            if (x === 100) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.strokeStyle = l === 4 ? accent : l % 2 === 0 ? primary : ink
          ctx.lineWidth = l === 4 ? 3 : 1.5
          ctx.stroke()
        }
      } else {
        for (let row = 0; row < 20; row++) {
          for (let col = 0; col < 16; col++) {
            const idx = (row * 16 + col) % freq.length
            const v = freq[idx] / 255
            const x = 130 + col * 62
            const y = 260 + row * 52
            ctx.fillStyle = v > 0.65 ? accent : v > 0.4 ? primary : surface
            ctx.beginPath()
            ctx.arc(x, y, 4 + v * 20, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      ctx.fillStyle = ink
      ctx.font = '500 56px "IBM Plex Sans", "Yuye Text SC", sans-serif'
      ctx.fillText(title, 96, H - 150)
      ctx.fillStyle = `${ink}99`
      ctx.font = '400 22px "DM", sans-serif'
      ctx.fillText(`YUYE LAB · 09 声形   ${mode.toUpperCase()}`, 96, H - 102)

      if (!frozen) t += 0.025
      if (!reduce || playing) raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [mode, title, colors, playing, frozen])

  const exportPoster = () => {
    if (canvasRef.current) {
      downloadCanvasPng(canvasRef.current, 'yuye-soundform-poster.png')
      notify('已导出声形海报 PNG')
    }
  }

  return (
    <StudioShell
      id="soundform"
      variant="atelier"
      controlsTitle="音源与版式"
      mobilePrimaryAction={
        <button type="button" className="lab-btn" onClick={playing ? stopAll : startSynth}>
          {playing ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
          {playing ? '停止' : '内置和声'}
        </button>
      }
      controls={
        <>
          <PaletteSyncBar onApply={() => { setColors([...activePalette.colors]); notify('已同步当前配色') }} />
          <div className="ctrl-group">
            <span className="ctrl-label">音源（点击触发，绝不自动播放）</span>
            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={playing ? stopAll : startSynth}>
                {playing ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
                {playing ? '停止' : '内置和声'}
              </button>
              <button type="button" className="lab-btn" onClick={() => void startMic()}>
                <Mic className="icon" style={{ width: 16, height: 16 }} />
                麦克风
              </button>
              <label className="file-label">
                <Upload className="icon" style={{ width: 16, height: 16 }} />
                本地音频
                <input type="file" accept="audio/*" onChange={e => { const f = e.target.files?.[0]; if (f) startFile(f) }} />
              </label>
            </div>
          </div>
          <div className="ctrl-group">
            <span className="ctrl-label">图形版式</span>
            <div className="seg-row">
              {([['rings', '同心声环'], ['bars', '瑞士柱阵'], ['ribbon', '墨迹波带'], ['dots', '共振点场']] as const).map(([k, l]) => (
                <button key={k} type="button" className={`seg-btn${mode === k ? ' is-active' : ''}`} onClick={() => setMode(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="ctrl-group">
            <label className="ctrl-label" htmlFor="sf-title">海报标题</label>
            <input id="sf-title" className="ctrl-input" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <Switch label="定格当前帧" checked={frozen} onCheckedChange={setFrozen} />
          <button type="button" className="lab-btn is-primary" onClick={exportPoster}>
            <Download className="icon" style={{ width: 16, height: 16 }} />
            导出 1200×1600 PNG
          </button>
        </>
      }
      guide={<p>通过 Web Audio API 实时读取频谱并转化为同心声环、柱阵、波带或点场海报。支持内置和声、麦克风输入及本地音频文件，所有音频均在本地处理。</p>}
    >
      <div className="studio-stage is-neutral">
        <div className="canvas-frame" style={{ maxWidth: 480, boxShadow: 'var(--shadow-soft)' }}>
          <canvas ref={canvasRef} />
        </div>
      </div>
    </StudioShell>
  )
}
