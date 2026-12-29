import { toPng } from 'html-to-image'

export function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  downloadDataUrl(canvas.toDataURL('image/png'), filename)
}

export function downloadSvgString(svgContent: string, filename: string) {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  downloadDataUrl(url, filename)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportElementPng(el: HTMLElement, filename: string, pixelRatio = 2) {
  const url = await toPng(el, { cacheBust: true, pixelRatio })
  downloadDataUrl(url, filename)
}

export function supportsCanvasVideoRecording(): boolean {
  return (
    typeof HTMLCanvasElement !== 'undefined' &&
    'captureStream' in HTMLCanvasElement.prototype &&
    typeof MediaRecorder !== 'undefined'
  )
}

export function recordCanvasClip(
  canvas: HTMLCanvasElement,
  durationMs: number,
  filename: string,
  onDone?: (ok: boolean) => void
): (() => void) | null {
  if (!supportsCanvasVideoRecording()) {
    onDone?.(false)
    return null
  }
  const stream = canvas.captureStream(30)
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m =>
    MediaRecorder.isTypeSupported(m)
  )
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
  const chunks: BlobPart[] = []
  recorder.ondataavailable = ev => {
    if (ev.data.size > 0) chunks.push(ev.data)
  }
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mimeType || 'video/webm' })
    const url = URL.createObjectURL(blob)
    downloadDataUrl(url, filename)
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    stream.getTracks().forEach(t => t.stop())
    onDone?.(true)
  }
  recorder.start()
  const timer = window.setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop()
  }, durationMs)
  return () => {
    window.clearTimeout(timer)
    if (recorder.state === 'recording') recorder.stop()
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export function readFileAsDataUrl(file: File, maxSide = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const raw = String(reader.result)
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(img.width * scale))
        c.height = Math.max(1, Math.round(img.height * scale))
        const ctx = c.getContext('2d')
        if (!ctx) return resolve(raw)
        ctx.drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/webp', 0.86))
      }
      img.onerror = () => resolve(raw)
      img.src = raw
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
