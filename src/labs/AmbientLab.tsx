import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { AMBIENT_CHANNELS, ProceduralAmbientEngine, type AmbientChannelId } from '../utils/audioEngine'
import { StudioShell } from '../components/StudioShell'
import { Slider } from '../components/ui/Slider'

const INITIAL_VOLS: Record<AmbientChannelId, number> = {
  rain: 0.48,
  sea: 0.25,
  wind: 0.15,
  train: 0,
  vinyl: 0.12,
  room: 0.1,
}

export function AmbientLab() {
  const [playing, setPlaying] = useState(false)
  const [vols, setVols] = useState<Record<AmbientChannelId, number>>(INITIAL_VOLS)
  const [sleepMin, setSleepMin] = useState(0)
  const [remaining, setRemaining] = useState<number | null>(null)
  const engineRef = useRef<ProceduralAmbientEngine | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    engineRef.current = new ProceduralAmbientEngine()
    return () => engineRef.current?.dispose()
  }, [])

  useEffect(() => {
    if (playing) engineRef.current?.applyVolumes(vols)
  }, [vols, playing])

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
      ctx.fillStyle = '#14171B'
      ctx.fillRect(0, 0, W, H)

      const analyser = engineRef.current?.analyser
      if (playing && analyser) {
        analyser.getByteTimeDomainData(buf)
        ctx.strokeStyle = 'rgba(236,234,227,0.9)'
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let i = 0; i < buf.length; i++) {
          const x = (i / (buf.length - 1)) * W
          const y = (buf[i] / 255) * H
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      } else {
        ctx.strokeStyle = 'rgba(236,234,227,0.32)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        for (let x = 0; x <= W; x += 6) {
          const y = H / 2 + Math.sin(x * 0.012 + t) * 7
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }

      ctx.strokeStyle = 'rgba(236,234,227,0.1)'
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
      setPlaying(false)
    } else {
      engineRef.current.start(vols)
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
    setVols(next)
    if (!playing) {
      engineRef.current?.start(next)
      setPlaying(true)
    }
  }

  return (
    <StudioShell
      id="ambient"
      variant="canvas-first"
      controlsTitle="声道混音"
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
            <span className="ctrl-label">睡眠定时</span>
            <div className="seg-row">
              {[0, 15, 30, 60].map(m => (
                <button key={m} type="button" className={`seg-btn${sleepMin === m ? ' is-active' : ''}`} onClick={() => setSleepMin(m)}>
                  {m === 0 ? '关闭' : `${m} 分钟`}
                </button>
              ))}
            </div>
          </div>
        </>
      }
      guide={<p>所有环境声音均由 Web Audio API 在本地实时合成，无需加载外部音频文件，也不会自动播放。点击「开始聆听」或任意场景预设即可发声。</p>}
    >
      <div className="studio-stage is-stretch">
        <div style={{ background: '#14171B', borderRadius: 'var(--radius-panel)', border: '1px solid var(--line)', padding: 'clamp(28px, 4vw, 52px)', display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#ECEAE3', flexWrap: 'wrap', gap: 12 }}>
            <span className="num" style={{ fontSize: 13.5, opacity: 0.72 }}>
              {playing ? '正在播放 · 本地声景合成' : '待机 · 点击下方按钮开始聆听'}
            </span>
            {remaining !== null && (
              <span className="num" style={{ fontSize: 14, opacity: 0.85 }}>
                定时剩余 {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
              </span>
            )}
          </div>
          <canvas ref={canvasRef} width={1100} height={260} style={{ width: '100%', height: 'clamp(180px, 28vw, 280px)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="lab-btn"
              style={{ background: '#ECEAE3', color: '#14171B', borderColor: '#ECEAE3', padding: '0 24px' }}
              onClick={togglePlay}
            >
              {playing ? <Pause className="icon" style={{ width: 16, height: 16 }} /> : <Play className="icon" style={{ width: 16, height: 16 }} />}
              {playing ? '暂停' : '开始聆听'}
            </button>
            <div className="seg-row">
              {([['coast', '北部湾夜晚'], ['night', '雨夜铁轨'], ['study', '深夜自习']] as const).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  className="seg-btn"
                  style={{ color: '#ECEAE3', borderColor: 'rgba(236,234,227,0.28)' }}
                  onClick={() => preset(k)}
                >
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
