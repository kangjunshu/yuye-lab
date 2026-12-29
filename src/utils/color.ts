import {
  filterDeficiencyDeuter,
  filterDeficiencyProt,
  filterDeficiencyTrit,
  formatHex,
  interpolate,
  oklch as toOklch,
  parse,
  wcagContrast,
} from 'culori'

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

export interface OKLCH {
  l: number // 0..1
  c: number // 0..0.37
  h: number // 0..360
}

export type CvdMode = 'none' | 'protan' | 'deutan' | 'tritan'

export function normalizeHex(hex: string): string {
  const parsed = parse(hex.trim())
  if (parsed) {
    const h = formatHex(parsed)
    if (h) return h.toUpperCase()
  }
  let clean = hex.trim().replace(/[^0-9a-fA-F]/g, '')
  if (clean.length === 3) clean = clean.split('').map(c => c + c).join('')
  if (clean.length !== 6) return '#1F4A73'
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

export function hexToOklch(hex: string): OKLCH {
  const c = toOklch(normalizeHex(hex))
  if (!c) return { l: 0.5, c: 0.08, h: 240 }
  return {
    l: Math.max(0, Math.min(1, c.l ?? 0.5)),
    c: Math.max(0, Math.min(0.37, c.c ?? 0)),
    h: Math.round(((c.h ?? 0) + 360) % 360),
  }
}

export function oklchToHex({ l, c, h }: OKLCH): string {
  const out = formatHex({ mode: 'oklch', l, c, h })
  return (out || '#1F4A73').toUpperCase()
}

export function hexToOklchString(hex: string): string {
  const { l, c, h } = hexToOklch(hex)
  return `oklch(${(l * 100).toFixed(0)}% ${c.toFixed(2)} ${h})`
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
  const ratio = wcagContrast(normalizeHex(hexA), normalizeHex(hexB))
  return typeof ratio === 'number' && Number.isFinite(ratio) ? ratio : 1
}

export function readableInkOn(hex: string): string {
  return contrastRatio('#202020', hex) >= contrastRatio('#F7F6F2', hex) ? '#202020' : '#F7F6F2'
}

/** Perceptually uniform 11-step tonal scale (50–950) via culori OKLCH */
export function generateOklchScale(hex: string): { step: number; hex: string }[] {
  const base = hexToOklch(hex)
  const stops: [number, number, number][] = [
    [50, 0.97, 0.18],
    [100, 0.93, 0.3],
    [200, 0.86, 0.52],
    [300, 0.77, 0.76],
    [400, 0.66, 0.94],
    [500, 0.56, 1.0],
    [600, 0.47, 0.95],
    [700, 0.39, 0.84],
    [800, 0.31, 0.7],
    [900, 0.24, 0.54],
    [950, 0.16, 0.38],
  ]
  return stops.map(([step, l, cMul]) => ({
    step,
    hex: oklchToHex({ l, c: Math.min(0.28, base.c * cMul), h: base.h }),
  }))
}

/** Color-vision deficiency simulation powered by culori */
const protanFilter = filterDeficiencyProt(1)
const deutanFilter = filterDeficiencyDeuter(1)
const tritanFilter = filterDeficiencyTrit(1)

export function simulateColorBlindness(hex: string, mode: CvdMode): string {
  if (mode === 'none') return normalizeHex(hex)
  const parsed = parse(normalizeHex(hex))
  if (!parsed) return normalizeHex(hex)
  const out = mode === 'protan' ? protanFilter(parsed) : mode === 'deutan' ? deutanFilter(parsed) : tritanFilter(parsed)
  return (formatHex(out) || normalizeHex(hex)).toUpperCase()
}

export function interpolateOklchColors(stops: string[], t: number): string {
  const fn = interpolate(stops, 'oklch')
  return (formatHex(fn(Math.max(0, Math.min(1, t)))) || stops[0]).toUpperCase()
}

export function exportPaletteTokens(
  palette: { name: string; code: string; colors: string[] },
  format: 'css' | 'tailwind' | 'json'
): string {
  const [bg, surface, primary, accent, ink] = palette.colors
  const scale = generateOklchScale(primary)
  if (format === 'css') {
    const ramp = scale.map(s => `  --primary-${s.step}: ${s.hex};`).join('\n')
    return `/* ${palette.name} (${palette.code}) */\n:root {\n  --bg: ${bg};\n  --surface: ${surface};\n  --primary: ${primary};\n  --accent: ${accent};\n  --ink: ${ink};\n${ramp}\n}`
  }
  if (format === 'tailwind') {
    const ramp = scale.map(s => `  --color-brand-${s.step}: ${s.hex};`).join('\n')
    return `/* Tailwind v4 @theme · ${palette.name} */\n@theme {\n  --color-paper: ${bg};\n  --color-surface: ${surface};\n  --color-primary: ${primary};\n  --color-accent: ${accent};\n  --color-ink: ${ink};\n${ramp}\n}`
  }
  return JSON.stringify(
    {
      name: palette.name,
      code: palette.code,
      semantic: { bg, surface, primary, accent, ink },
      primaryScale: Object.fromEntries(scale.map(s => [s.step, s.hex])),
    },
    null,
    2
  )
}

export function generateHarmonyPalette(locked: (string | null)[]): string[] {
  const baseHue = Math.floor(Math.random() * 360)
  const schemes = [
    [0, 14, 195, 28, 210],
    [0, 8, -28, 155, 200],
    [0, 18, 212, 34, 218],
    [0, 4, 178, -32, 205],
  ]
  const offsets = schemes[Math.floor(Math.random() * schemes.length)]
  const fresh = [
    oklchToHex({ l: 0.96 + Math.random() * 0.02, c: 0.008 + Math.random() * 0.012, h: (baseHue + offsets[0] + 360) % 360 }),
    oklchToHex({ l: 0.85 + Math.random() * 0.06, c: 0.018 + Math.random() * 0.024, h: (baseHue + offsets[1] + 360) % 360 }),
    oklchToHex({ l: 0.36 + Math.random() * 0.14, c: 0.07 + Math.random() * 0.06, h: (baseHue + offsets[2] + 360) % 360 }),
    oklchToHex({ l: 0.58 + Math.random() * 0.12, c: 0.08 + Math.random() * 0.07, h: (baseHue + offsets[3] + 360) % 360 }),
    oklchToHex({ l: 0.18 + Math.random() * 0.06, c: 0.015 + Math.random() * 0.015, h: (baseHue + offsets[4] + 360) % 360 }),
  ]
  return fresh.map((c, i) => (locked[i] ? locked[i]! : c))
}

/** K-means quantization over ImageData pixels */
export function extractColorsFromImageData(data: Uint8ClampedArray, k = 5): string[] {
  const pixels: number[][] = []
  const step = Math.max(4, Math.floor(data.length / (4 * 2600)) * 4)
  for (let i = 0; i < data.length; i += step) {
    if (data[i + 3] < 180) continue
    pixels.push([data[i], data[i + 1], data[i + 2]])
  }
  if (pixels.length < k) return ['#F7F6F2', '#D9D3C7', '#1F4A73', '#C67A52', '#202020']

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

  return centroids
    .map(c => rgbToHex({ r: c[0], g: c[1], b: c[2] }))
    .sort((a, b) => relativeLuminance(b) - relativeLuminance(a))
}
