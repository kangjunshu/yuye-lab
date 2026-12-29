import { useEffect, useRef, useState } from 'react'
import { Download, Mic, Pause, Play, Upload, Video } from 'lucide-react'
import * as Tone from 'tone'
import WaveSurfer from 'wavesurfer.js'
import { useLab } from '../state/labStore'
import { downloadCanvasPng, recordCanvasClip, supportsCanvasVideoRecording } from '../utils/export'
import { PaletteSyncBar, StudioShell } from '../components/StudioShell'
import { Switch } from '../components/ui/Switch'

type Mode = 'rings' | 'bars' | 'ribbon' | 'dots'

export function SoundformLab() {
  const { activePalette, notify } = useLab()
  const [mode, setMode] = useState<Mode>('rings')
  const [title, setTitle] = useState('海岸谐波 09')
  const [playing, setPlaying] = useState(false)
  const [frozen, setFrozen] = useState(false)
  const [recording, setRecording] = useState(false)
  const [hasFile, setHasFile] = useState(false)
  const [fileTime, setFileTime] = useState('0:00 / 0:00')
  const [colors, setColors] = useState<[string, string, string, string, string]>([...activePalette.colors])

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const waveWrapRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WaveSurfer | null>(null)
  const wsUrlRef = useRef<string | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const toneAnalyserRef = useRef<Tone.Analyser | null>(null)
  const toneRef = useRef<{ synth: Tone.PolySynth; rev: Tone.Reverb; timer: number | null } | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const sourceMapRef = useRef<WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>>(new WeakMap())

  const fmtTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec || 0))
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  }

  const stopSynthAndMic = () => {
    if (toneRef.current) {
      if (toneRef.current.timer !== null) window.clearInterval(toneRef.current.timer)
      try {
        toneRef.current.synth.releaseAll()
        toneRef.current.synth.dispose()
        toneRef.current.rev.dispose()
      } catch {}
      toneRef.current = null
    }
    if (toneAnalyserRef.current) {
      try { toneAnalyserRef.current.dispose() } catch {}
      toneAnalyserRef.current = null
    }
  }

  const stopAll = () => {
    stopSynthAndMic()
    wsRef.current?.pause()
    setPlaying(false)
  }

  const startSynth = async () => {
    stopAll()
    await Tone.start()
    const rev = new Tone.Reverb({ decay: 4.2, wet: 0.48 })
    const fft = new Tone.Analyser('fft', 128)
    const synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.4, decay: 0.8, sustain: 0.4, release: 2.2 },
    })
    synth.volume.value = -10
    synth.chain(rev, fft, Tone.getDestination())

    const arp = [['C3', 'G3', 'B3', 'E4'], ['A2', 'E3', 'G3', 'C4'], ['F2', 'C3', 'E3', 'A3'], ['G2', 'D3', 'F3', 'B3']]
    let idx = 0
    const hit = () => {
      synth.triggerAttackRelease(arp[idx % arp.length], '2n')
      idx++
    }
    hit()
    const timer = window.setInterval(hit, 2400)
    toneRef.current = { synth, rev, timer }
    toneAnalyserRef.current = fft
    analyserRef.current = null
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

  const loadAudioFile = (file: File) => {
    stopAll()
    if (wsRef.current) {
      wsRef.current.destroy()
      wsRef.current = null
    }
    if (wsUrlRef.current) {
      URL.revokeObjectURL(wsUrlRef.current)
    }
    const url = URL.createObjectURL(file)
    wsUrlRef.current = url
    setHasFile(true)
    setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 24))

    window.setTimeout(() => {
      if (!waveWrapRef.current) return
      const ws = WaveSurfer.create({
        container: waveWrapRef.current,
        waveColor: 'rgba(130, 175, 220, 0.45)',
        progressColor: '#38A5FF',
        cursorColor: '#72E5FF',
        height: 76,
        barWidth: 2,
        barGap: 2,
        barRadius: 2,
        url,
      })
      wsRef.current = ws

      ws.on('ready', () => {
        setFileTime(`0:00 / ${fmtTime(ws.getDuration())}`)
        try {
          const el = ws.getMediaElement()
          if (el) {
            const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
            const ac = ctxRef.current || new AC()
            ctxRef.current = ac
            const an = ac.createAnalyser()
            an.fftSize = 256
            let srcNode = sourceMapRef.current.get(el)
            if (!srcNode) {
              srcNode = ac.createMediaElementSource(el)
              sourceMapRef.current.set(el, srcNode)
            }
            srcNode.connect(an)
            an.connect(ac.destination)
            analyserRef.current = an
          }
        } catch {}
        void ws.play()
        setPlaying(true)
        setFrozen(false)
      })
      ws.on('timeupdate', cur => {
        setFileTime(`${fmtTime(cur)} / ${fmtTime(ws.getDuration())}`)
      })
      ws.on('play', () => setPlaying(true))
      ws.on('pause', () => setPlaying(false))
      ws.on('finish', () => setPlaying(false))
    }, 60)
  }

  useEffect(() => {
    return () => {
      stopAll()
      wsRef.current?.destroy()
      if (wsUrlRef.current) URL.revokeObjectURL(wsUrlRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
      if (toneAnalyserRef.current && playing && !frozen) {
        const vals = toneAnalyserRef.current.getValue()
        if (vals instanceof Float32Array) {
          for (let i = 0; i < Math.min(128, vals.length); i++) {
            freq[i] = Math.max(0, Math.min(255, Math.round((vals[i] + 100) * 2.55)))
          }
        }
      } else if (analyserRef.current && playing && !frozen) {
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

  const exportClip = async () => {
    if (!canvasRef.current || !supportsCanvasVideoRecording()) {
      notify('当前浏览器不支持 WebM 录制')
      return
    }
    setRecording(true)
    try {
      await recordCanvasClip(canvasRef.current, 4000, 'yuye-soundform-4s.webm')
      notify('已导出 4s 动态视频 WebM')
    } catch {
      notify('视频录制失败')
    } finally {
      setRecording(false)
    }
  }

  return (
    <StudioShell
      id="soundform"
      variant="atelier"
      controlsTitle="WaveSurfer 与版式"
      mobilePrimaryAction={
        <button type="button" className="lab-btn" onClick={() => (playing ? stopAll() : void startSynth())}>
          {playing ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
          {playing ? '停止' : 'Tone 和声'}
        </button>
      }
      controls={
        <>
          <PaletteSyncBar onApply={() => { setColors([...activePalette.colors]); notify('已同步当前配色') }} />
          <div className="ctrl-group">
            <span className="ctrl-label">音源（点击触发，绝不自动播放）</span>
            <div className="btn-row">
              <button type="button" className="lab-btn is-primary" onClick={() => (playing && toneRef.current ? stopAll() : void startSynth())}>
                {playing && toneRef.current ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
                {playing && toneRef.current ? '停止' : 'Tone.js 和声'}
              </button>
              <button type="button" className="lab-btn" onClick={() => void startMic()}>
                <Mic className="icon" style={{ width: 16, height: 16 }} />
                麦克风
              </button>
              <label className="file-label">
                <Upload className="icon" style={{ width: 16, height: 16 }} />
                本地音频（WaveSurfer）
                <input type="file" accept="audio/*" onChange={e => { const f = e.target.files?.[0]; if (f) loadAudioFile(f) }} />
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
          <div className="btn-row">
            <button type="button" className="lab-btn is-primary" onClick={exportPoster}>
              <Download className="icon" style={{ width: 16, height: 16 }} />
              导出 PNG
            </button>
            <button type="button" className="lab-btn" disabled={recording} onClick={() => void exportClip()}>
              <Video className="icon" style={{ width: 16, height: 16 }} />
              {recording ? '录制中…' : '录制 4s'}
            </button>
          </div>
        </>
      }
      guide={<p>内置 <strong>Tone.js</strong> 混响和声琶音与 <strong>WaveSurfer.js</strong> 交互波形播放器（上传本地 MP3/WAV/M4A 后支持点击任意位置跳转进度），支持一键导出 1200×1600 海报 PNG 与 4s 动态 WebM 短片。</p>}
    >
      <div className="studio-stage is-stretch">
        {hasFile && (
          <div style={{ background: 'rgba(13,18,25,0.78)', border: '1px solid var(--line)', borderRadius: 16, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button type="button" className="seg-btn" onClick={() => wsRef.current?.playPause()}>
                {playing ? '暂停波形' : '继续播放'}
              </button>
              <span className="num" style={{ fontSize: 13, color: 'var(--muted)' }}>{fileTime}</span>
            </div>
            <div ref={waveWrapRef} />
          </div>
        )}
        <div className="studio-stage is-neutral">
          <div className="canvas-frame" style={{ maxWidth: 460, boxShadow: 'var(--shadow-soft)' }}>
            <canvas ref={canvasRef} />
          </div>
        </div>
      </div>
    </StudioShell>
  )
}
