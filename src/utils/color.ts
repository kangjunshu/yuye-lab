export interface RGB {
  r: number
  g: number
  b: number
}

export interface HSL {
  h: number
  s: number
  l: number
}

export function normalizeHex(hex: string): string {
  let clean = hex.trim().replace(/[^0-9a-fA-F]/g, '')
  if (clean.length === 3) clean = clean.split('').map(c => c + c).join('')
  if (clean.length !== 6) return '#1F4068'
  return `#${clean.toUpperCase()}`
}

export function hexToRgb(hex: string): RGB {
  const n = normalizeHex(hex).slice(1)
  return {
    r: parseInt(n.slice(0, 2), 16),
    g: parseInt(n.slice(2, 4), 16),
    b: parseInt(n.slice(4, 6), 16),
  }
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return `#${[clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  let h = 0, s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h /= 6
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

export function hslToHex({ h, s, l }: HSL): string {
  const hn = ((h % 360) + 360) % 360
  const sn = Math.max(0, Math.min(100, s)) / 100
  const ln = Math.max(0, Math.min(100, l)) / 100
  const k = (n: number) => (n + hn / 30) % 12
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return rgbToHex({ r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 })
}

export function hexToHsl(hex: string): HSL {
  return rgbToHsl(hexToRgb(hex))
}

export function hexToOklchString(hex: string): string {
  const { r, g, b } = hexToRgb(hex)
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  const rl = lin(r), gl = lin(g), bl = lin(b)
  const l = Math.cbrt(0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl)
  const m = Math.cbrt(0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl)
  const s = Math.cbrt(0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const C = Math.hypot(A, B)
  const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${Math.round(H)})`
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  const ch = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA)
  const l2 = relativeLuminance(hexB)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

export function readableInkOn(hex: string): string {
  return relativeLuminance(hex) > 0.42 ? '#16191E' : '#F7F5F0'
}

export function generateHarmonyPalette(locked: (string | null)[]): string[] {
  const baseHue = Math.floor(Math.random() * 360)
  const schemes = [
    [0, 12, 195, 28, 210],
    [0, 8, -28, 155, 200],
    [0, 18, 210, 35, 215],
    [0, 4, 180, -35, 205],
  ]
  const offsets = schemes[Math.floor(Math.random() * schemes.length)]
  const fresh = [
    hslToHex({ h: baseHue + offsets[0], s: 16 + Math.random() * 14, l: 92 + Math.random() * 5 }),
    hslToHex({ h: baseHue + offsets[1], s: 14 + Math.random() * 16, l: 80 + Math.random() * 10 }),
    hslToHex({ h: baseHue + offsets[2], s: 32 + Math.random() * 28, l: 30 + Math.random() * 18 }),
    hslToHex({ h: baseHue + offsets[3], s: 36 + Math.random() * 32, l: 50 + Math.random() * 18 }),
    hslToHex({ h: baseHue + offsets[4], s: 12 + Math.random() * 12, l: 10 + Math.random() * 8 }),
  ]
  return fresh.map((c, i) => (locked[i] ? locked[i]! : c))
}

/** Real k-means quantization over ImageData pixels */
export function extractColorsFromImageData(data: Uint8ClampedArray, k = 5): string[] {
  const pixels: number[][] = []
  const step = Math.max(4, Math.floor(data.length / (4 * 2600)) * 4)
  for (let i = 0; i < data.length; i += step) {
    if (data[i + 3] < 180) continue
    pixels.push([data[i], data[i + 1], data[i + 2]])
  }
  if (pixels.length < k) return ['#F7F5F0', '#D9D3C7', '#1F4068', '#C67A52', '#16191E']

  // Deterministic spread initialization
  const centroids: number[][] = []
  for (let i = 0; i < k; i++) {
    const idx = Math.floor((i / k) * pixels.length)
    centroids.push([...pixels[idx]])
  }

  for (let iter = 0; iter < 10; iter++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0])
    for (const p of pixels) {
      let best = 0
      let bestDist = Infinity
      for (let c = 0; c < k; c++) {
        const dr = p[0] - centroids[c][0]
        const dg = p[1] - centroids[c][1]
        const db = p[2] - centroids[c][2]
        const d = dr * dr + dg * dg + db * db
        if (d < bestDist) {
          bestDist = d
          best = c
        }
      }
      sums[best][0] += p[0]
      sums[best][1] += p[1]
      sums[best][2] += p[2]
      sums[best][3] += 1
    }
    for (let c = 0; c < k; c++) {
      if (sums[c][3] > 0) {
        centroids[c][0] = sums[c][0] / sums[c][3]
        centroids[c][1] = sums[c][1] / sums[c][3]
        centroids[c][2] = sums[c][2] / sums[c][3]
      }
    }
  }

  // Sort from lightest (bg) to darkest (ink)
  const hexes = centroids
    .map(c => rgbToHex({ r: c[0], g: c[1], b: c[2] }))
    .sort((a, b) => relativeLuminance(b) - relativeLuminance(a))
  return hexes
}
