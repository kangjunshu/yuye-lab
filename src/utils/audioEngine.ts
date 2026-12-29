export type AmbientChannelId = 'rain' | 'sea' | 'wind' | 'train' | 'vinyl' | 'room'

export interface AmbientChannelMeta {
  id: AmbientChannelId
  label: string
  freq: string
}

export const AMBIENT_CHANNELS: AmbientChannelMeta[] = [
  { id: 'rain', label: '细雨', freq: '1.8k' },
  { id: 'sea', label: '北部湾海浪', freq: '340' },
  { id: 'wind', label: '松风', freq: '520' },
  { id: 'train', label: '夜行铁轨', freq: '140' },
  { id: 'vinyl', label: '黑胶噼啪', freq: '4.2k' },
  { id: 'room', label: '深夜自习室', freq: '210' },
]

function createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown', seconds = 4): AudioBuffer {
  const sampleRate = ctx.sampleRate
  const length = sampleRate * seconds
  const buffer = ctx.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)

  if (type === 'white') {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  } else if (type === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.969 * b2 + white * 0.153852
      b3 = 0.8665 * b3 + white * 0.3104856
      b4 = 0.55 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.016898
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08
      b6 = white * 0.115926
    }
  } else {
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 2.4
    }
  }
  return buffer
}

export class ProceduralAmbientEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  public analyser: AnalyserNode | null = null
  private gains = new Map<AmbientChannelId, GainNode>()
  private running = false

  start(volumes: Record<AmbientChannelId, number>) {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.72
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 512
      this.master.connect(this.analyser)
      this.analyser.connect(this.ctx.destination)

      const white = createNoiseBuffer(this.ctx, 'white')
      const pink = createNoiseBuffer(this.ctx, 'pink')
      const brown = createNoiseBuffer(this.ctx, 'brown')

      const setupChannel = (id: AmbientChannelId, buf: AudioBuffer, filterType: BiquadFilterType, freq: number, q: number, lfoHz?: number, lfoDepth?: number) => {
        if (!this.ctx || !this.master) return
        const src = this.ctx.createBufferSource()
        src.buffer = buf
        src.loop = true
        const filter = this.ctx.createBiquadFilter()
        filter.type = filterType
        filter.frequency.value = freq
        filter.Q.value = q
        const gain = this.ctx.createGain()
        gain.gain.value = (volumes[id] || 0) * 0.45

        if (lfoHz && lfoDepth) {
          const lfo = this.ctx.createOscillator()
          const lg = this.ctx.createGain()
          lfo.frequency.value = lfoHz
          lg.gain.value = lfoDepth
          lfo.connect(lg)
          lg.connect(filter.frequency)
          lfo.start()
        }

        src.connect(filter)
        filter.connect(gain)
        gain.connect(this.master)
        src.start()
        this.gains.set(id, gain)
      }

      setupChannel('rain', pink, 'bandpass', 1800, 0.7)
      setupChannel('sea', brown, 'lowpass', 360, 0.9, 0.14, 240)
      setupChannel('wind', pink, 'bandpass', 520, 1.4, 0.11, 220)
      setupChannel('train', brown, 'bandpass', 140, 1.8, 1.65, 55)
      setupChannel('room', brown, 'lowpass', 210, 0.6)

      // Vinyl crackle sparse impulse buffer
      const crackleLen = this.ctx.sampleRate * 4
      const crackleBuf = this.ctx.createBuffer(1, crackleLen, this.ctx.sampleRate)
      const cd = crackleBuf.getChannelData(0)
      for (let i = 0; i < crackleLen; i++) {
        cd[i] = Math.random() > 0.9978 ? (Math.random() * 2 - 1) * 0.85 : (Math.random() * 2 - 1) * 0.012
      }
      setupChannel('vinyl', crackleBuf, 'highpass', 1900, 0.7)
      void white
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    this.running = true
    this.applyVolumes(volumes)
  }

  applyVolumes(volumes: Record<AmbientChannelId, number>) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.gains.forEach((gain, id) => {
      const target = Math.max(0, Math.min(1, volumes[id] || 0)) * 0.45
      gain.gain.setTargetAtTime(target, now, 0.08)
    })
  }

  stop() {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend()
    }
    this.running = false
  }

  isRunning() {
    return this.running
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
      this.gains.clear()
      this.analyser = null
      this.master = null
    }
    this.running = false
  }
}

export function playBriefCue(id: AmbientChannelId) {
  const engine = new ProceduralAmbientEngine()
  const vols: Record<AmbientChannelId, number> = {
    rain: 0, sea: 0, wind: 0, train: 0, vinyl: 0, room: 0,
  }
  vols[id] = 0.75
  engine.start(vols)
  return () => engine.dispose()
}
