import { useEffect, useRef, useState } from 'react'
import { Bookmark, Pause, Play, RotateCcw } from 'lucide-react'
import * as Tone from 'tone'
import { AMBIENT_CHANNELS, ProceduralAmbientEngine, type AmbientChannelId } from '../utils/audioEngine'
import { useLab } from '../state/labStore'
import { StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'

type PadScale = 'off' | 'pentatonic' | 'lydian' | 'dorian'

const SCALE_NOTES: Record<Exclude<PadScale, 'off'>, string[][]> = {
  pentatonic: [['C3', 'G3', 'D4'], ['A2', 'E3', 'C4'], ['F2', 'C3', 'G3'], ['G2', 'D3', 'A3']],
  lydian: [['F2', 'C3', 'G3', 'A3', 'E4'], ['G2', 'D3', 'A3', 'B3', 'F#4'], ['E2', 'B2', 'F#3', 'G3', 'D4']],
  dorian: [['D2', 'A2', 'F3', 'C4'], ['G2', 'D3', 'Bb3', 'F4'], ['C2', 'G2', 'Eb3', 'Bb3']],
}

const INITIAL_VOLS: Record<AmbientChannelId, number> = {
  rain: 0.48,
  sea: 0.25,
  wind: 0.15,
  train: 0,
  vinyl: 0.12,
  room: 0.1,
}

const MIX_KEY = 'yuyeLabAmbientMixV1'

interface SavedMix {
  vols: Record<AmbientChannelId, number>
  padScale: PadScale
  reverb: number
  warmth: number
}

export function AmbientLab() {
  const { notify } = useLab()
  const [playing, setPlaying] = useState(false)
  const [vols, setVols] = useState<Record<AmbientChannelId, number>>(INITIAL_VOLS)
  const [padScale, setPadScale] = useState<PadScale>('pentatonic')
  const [reverb, setReverb] = useState(65)
  const [warmth, setWarmth] = useState(950)
  const [sleepMin, setSleepMin] = useState(0)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [hasSaved, setHasSaved] = useState(() => {
    try { return Boolean(localStorage.getItem(MIX_KEY)) } catch { return false }
  })

  const engineRef = useRef<ProceduralAmbientEngine | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toneRef = useRef<{
    synth: Tone.PolySynth
    filter: Tone.Filter
    reverb: Tone.JCReverb
    gain: Tone.Gain
    timer: number | null
  } | null>(null)

  const disposeTone = () => {
    const t = toneRef.current
    if (!t) return
    if (t.timer !== null) window.clearInterval(t.timer)
    try {
      t.synth.releaseAll()
      t.synth.dispose()
      t.filter.dispose()
      t.reverb.dispose()
      t.gain.dispose()
    } catch {}
    toneRef.current = null
  }

  useEffect(() => {
    engineRef.current = new ProceduralAmbientEngine()
    return () => {
      engineRef.current?.dispose()
      disposeTone()
    }
  }, [])

  useEffect(() => {
    if (playing) engineRef.current?.applyVolumes(vols)
  }, [vols, playing])

  useEffect(() => {
    const t = toneRef.current
    if (!t) return
    t.reverb.roomSize.value = Math.max(0.1, Math.min(0.95, reverb / 100))
    t.filter.frequency.value = warmth
    if (padScale === 'off') {
      t.gain.gain.rampTo(0, 0.6)
    } else {
      t.gain.gain.rampTo(0.16, 0.8)
    }
  }, [reverb, warmth, padScale])

  const startTonePad = async (scale: PadScale) => {
    disposeTone()
    if (scale === 'off') return
    await Tone.start()
    const filter = new Tone.Filter({ type: 'lowpass', frequency: warmth, Q: 0.8 })
    const rev = new Tone.JCReverb({ roomSize: Math.max(0.1, Math.min(0.95, reverb / 100)) })
    const gain = new Tone.Gain(0.16).toDestination()
    const synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 2.2, decay: 1.5, sustain: 0.65, release: 3.6 },
    })
    synth.chain(filter, rev, gain)

    const chords = SCALE_NOTES[scale]
    let step = 0
    const playChord = () => {
      const chord = chords[step % chords.length]
      synth.triggerAttackRelease(chord, '6s')
      step++
    }
    playChord()
    const timer = window.setInterval(playChord, 6500)
    toneRef.current = { synth, filter, reverb: rev, gain, timer }
  }

  useEffect(() => {
    if (!playing) return
    if (padScale === 'off') {
      disposeTone()
    } else {
      void startTonePad(padScale)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [padScale])

  useEffect(() => {
    if (!playing || sleepMin === 0) {
      setRemaining(null)
      return
    }
    setRemaining(sleepMin * 60)
    const id = window.setInterval(() => {
      setRemaining(prev => {
        if (prev === null || prev <= 1) {
          engineRef.current?.stop()
          disposeTone()
          setPlaying(false)
          return null
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [playing, sleepMin])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
    let raf = 0
    let t = 0
    const buf = new Uint8Array(256)

    const draw = () => {
      const W = c.width, H = c.height
      ctx.fillStyle = '#0D1219'
      ctx.fillRect(0, 0, W, H)

      const analyser = engineRef.current?.analyser
      if (playing && analyser) {
        analyser.getByteTimeDomainData(buf)
        ctx.strokeStyle = 'rgba(89, 199, 185, 0.92)'
        ctx.lineWidth = 2.2
        ctx.beginPath()
        for (let i = 0; i < buf.length; i++) {
          const x = (i / (buf.length - 1)) * W
          const y = (buf[i] / 255) * H
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      } else {
        ctx.strokeStyle = 'rgba(236,234,227,0.34)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        for (let x = 0; x <= W; x += 6) {
          const y = H / 2 + Math.sin(x * 0.012 + t) * 7
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, H / 2)
      ctx.lineTo(W, H / 2)
      ctx.stroke()

      t += 0.02
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [playing])

  const togglePlay = () => {
    if (!engineRef.current) return
    if (playing) {
      engineRef.current.stop()
      disposeTone()
      setPlaying(false)
    } else {
      engineRef.current.start(vols)
      if (padScale !== 'off') void startTonePad(padScale)
      setPlaying(true)
    }
  }

  const preset = (name: 'coast' | 'night' | 'study') => {
    const next: Record<AmbientChannelId, number> =
      name === 'coast'
        ? { rain: 0.1, sea: 0.65, wind: 0.42, train: 0, vinyl: 0, room: 0 }
        : name === 'night'
        ? { rain: 0.35, sea: 0, wind: 0.12, train: 0.58, vinyl: 0.16, room: 0 }
        : { rain: 0.52, sea: 0, wind: 0.1, train: 0, vinyl: 0.22, room: 0.32 }
    const nextScale: PadScale = name === 'coast' ? 'pentatonic' : name === 'night' ? 'dorian' : 'lydian'
    setVols(next)
    setPadScale(nextScale)
    if (!playing) {
      engineRef.current?.start(next)
      void startTonePad(nextScale)
      setPlaying(true)
    }
  }

  const saveMix = () => {
    const payload: SavedMix = { vols, padScale, reverb, warmth }
    try {
      localStorage.setItem(MIX_KEY, JSON.stringify(payload))
      setHasSaved(true)
      notify('已保存当前混音方案')
    } catch {}
  }

  const loadMix = () => {
    try {
      const raw = localStorage.getItem(MIX_KEY)
      if (!raw) return
      const data = JSON.parse(raw) as SavedMix
      setVols(data.vols)
      setPadScale(data.padScale)
      setReverb(data.reverb)
      setWarmth(data.warmth)
      notify('已读取自定义混音')
    } catch {}
  }

  return (
    <StudioShell
      id="ambient"
      variant="canvas-first"
      controlsTitle="声道与 Tone.js 和声"
      mobilePrimaryAction={
        <button type="button" className="lab-btn" onClick={togglePlay}>
          {playing ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
          {playing ? '暂停' : '聆听'}
        </button>
      }
      controls={
        <>
          {AMBIENT_CHANNELS.map(ch => (
            <Slider
              key={ch.id}
              label={`${ch.label} · ${ch.freq}`}
              value={Math.round(vols[ch.id] * 100)}
              min={0}
              max={100}
              formatValue={v => `${v}%`}
              onChange={v => setVols(prev => ({ ...prev, [ch.id]: v / 100 }))}
            />
          ))}
          <div className="ctrl-group">
            <span className="ctrl-label">Tone.js 空间和声织体</span>
            <div className="seg-row">
              {([
                ['off', '关闭'],
                ['pentatonic', '五声海岸'],
                ['lydian', 'Lydian 微光'],
                ['dorian', 'Dorian 深夜'],
              ] as const).map(([k, l]) => (
                <button key={k} type="button" className={`seg-btn${padScale === k ? ' is-active' : ''}`} onClick={() => setPadScale(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <Slider label="混响空间 (JCReverb)" value={reverb} min={10} max={95} formatValue={v => `${v}%`} onChange={setReverb} />
          <Slider label="滤波暖度 (Lowpass)" value={warmth} min={280} max={3200} step={20} formatValue={v => `${v}Hz`} onChange={setWarmth} />
          <div className="ctrl-group">
            <span className="ctrl-label">睡眠定时与混音记忆</span>
            <div className="seg-row">
              {[0, 15, 30, 60].map(m => (
                <button key={m} type="button" className={`seg-btn${sleepMin === m ? ' is-active' : ''}`} onClick={() => setSleepMin(m)}>
                  {m === 0 ? '关闭' : `${m} 分钟`}
                </button>
              ))}
            </div>
            <div className="btn-row" style={{ marginTop: 8 }}>
              <button type="button" className="seg-btn" onClick={saveMix}>
                <Bookmark className="icon" style={{ width: 14, height: 14, display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
                保存混音
              </button>
              {hasSaved && (
                <button type="button" className="seg-btn" onClick={loadMix}>
                  <RotateCcw className="icon" style={{ width: 14, height: 14, display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
                  读取混音
                </button>
              )}
            </div>
          </div>
        </>
      }
      guide={<p>除 6 路自然噪声外，新增基于 <strong>Tone.js</strong>（<code>PolySynth + Lowpass + JCReverb</code>）的空间和声生成器，切换「五声海岸 / Lydian 微光 / Dorian 深夜」实时演算长音和弦，所有声音均需点击后才播放。</p>}
    >
      <div className="studio-stage is-stretch">
        <div style={{ background: 'rgba(13, 18, 25, 0.72)', backdropFilter: 'blur(18px)', borderRadius: 'var(--radius-panel)', border: '1px solid var(--line)', padding: 'clamp(28px, 4vw, 52px)', display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#ECEAE3', flexWrap: 'wrap', gap: 12 }}>
            <span className="num" style={{ fontSize: 13.5, opacity: 0.78 }}>
              {playing ? `正在播放 · 6 路噪声${padScale !== 'off' ? ` + Tone.js ${padScale}` : ''}` : '待机 · 点击下方按钮开始聆听'}
            </span>
            {remaining !== null && (
              <span className="num" style={{ fontSize: 14, opacity: 0.9 }}>
                定时剩余 {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
              </span>
            )}
          </div>
          <canvas ref={canvasRef} width={1100} height={260} style={{ width: '100%', height: 'clamp(180px, 28vw, 280px)', borderRadius: 12 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="lab-btn is-primary"
              style={{ padding: '0 24px' }}
              onClick={togglePlay}
            >
              {playing ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
              {playing ? '暂停' : '开始聆听'}
            </button>
            <div className="seg-row">
              {([['coast', '北部湾夜晚'], ['night', '雨夜铁轨'], ['study', '深夜自习']] as const).map(([k, l]) => (
                <button key={k} type="button" className="seg-btn" onClick={() => preset(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </StudioShell>
  )
}
