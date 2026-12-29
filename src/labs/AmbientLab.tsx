import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { AMBIENT_CHANNELS, ProceduralAmbientEngine, type AmbientChannelId } from '../utils/audioEngine'
import { StudioShell } from '../components/StudioShell'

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
    let raf = 0
    let t = 0
    const buf = new Uint8Array(256)

    const draw = () => {
      const W = c.width, H = c.height
      ctx.fillStyle = '#14181D'
      ctx.fillRect(0, 0, W, H)

      const analyser = engineRef.current?.analyser
      if (playing && analyser) {
        analyser.getByteTimeDomainData(buf)
        ctx.strokeStyle = 'rgba(234,231,223,0.88)'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        for (let i = 0; i < buf.length; i++) {
          const x = (i / (buf.length - 1)) * W
          const y = (buf[i] / 255) * H
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      } else {
        ctx.strokeStyle = 'rgba(234,231,223,0.28)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        for (let x = 0; x <= W; x += 6) {
          const y = H / 2 + Math.sin(x * 0.015 + t) * (playing ? 18 : 6)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }

      ctx.strokeStyle = 'rgba(234,231,223,0.1)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, H / 2)
      ctx.lineTo(W, H / 2)
      ctx.stroke()

      t += 0.025
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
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
    <StudioShell id="ambient">
      <div className="studio-stage" style={{ alignItems: 'stretch' }}>
        <div style={{ background: '#14181D', border: '1px solid var(--rule)', padding: 28, display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#EAE7DF' }}>
            <span className="num" style={{ fontSize: 12, letterSpacing: '0.14em', opacity: 0.65 }}>
              {playing ? 'PLAYING · WEB AUDIO SYNTH' : 'STANDBY · LOCAL PROCEDURAL'}
            </span>
            {remaining !== null && (
              <span className="num" style={{ fontSize: 12, opacity: 0.78 }}>
                定时 {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
              </span>
            )}
          </div>
          <canvas ref={canvasRef} width={900} height={220} style={{ width: '100%', height: 220 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="lab-btn"
              style={{ background: '#EAE7DF', color: '#14181D', borderColor: '#EAE7DF', padding: '10px 22px' }}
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
                  style={{ color: '#EAE7DF', borderColor: 'rgba(234,231,223,0.22)' }}
                  onClick={() => preset(k)}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <aside className="studio-rail">
        {AMBIENT_CHANNELS.map(ch => (
          <div className="ctrl-group" key={ch.id}>
            <label className="ctrl-label">
              <span>{ch.label} <span className="mono" style={{ opacity: 0.55 }}>{ch.freq}</span></span>
              <output className="mono">{Math.round(vols[ch.id] * 100)}%</output>
            </label>
            <input
              type="range"
              className="ctrl-range"
              min={0}
              max={100}
              value={Math.round(vols[ch.id] * 100)}
              onChange={e => setVols(prev => ({ ...prev, [ch.id]: +e.target.value / 100 }))}
            />
          </div>
        ))}
        <div className="ctrl-group" style={{ paddingTop: 12, borderTop: '1px solid var(--rule)' }}>
          <label className="ctrl-label">睡眠定时</label>
          <div className="seg-row">
            {[0, 15, 30, 60].map(m => (
              <button key={m} type="button" className={`seg-btn${sleepMin === m ? ' is-active' : ''}`} onClick={() => setSleepMin(m)}>
                {m === 0 ? '关闭' : `${m}m`}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </StudioShell>
  )
}
