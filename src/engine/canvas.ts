import type { DecodedFrame } from './frame-cache'

export function createRenderer(canvas: HTMLCanvasElement, mobile: boolean) {
  let context: CanvasRenderingContext2D | null
  try {
    context = canvas.getContext('2d', { alpha: false })
  } catch {
    return null
  }
  if (!context) return null
  const ctx = context

  return (frame: DecodedFrame) => {
    const start = performance.now()
    const cssWidth = canvas.clientWidth
    const cssHeight = canvas.clientHeight
    if (!cssWidth || !cssHeight || ctx.isContextLost?.()) return false

    const ratio = Math.min(window.devicePixelRatio, mobile ? 1.4 : 1.6, 1920 / cssWidth, 1300 / cssHeight)
    const width = Math.max(1, Math.round(cssWidth * ratio))
    const height = Math.max(1, Math.round(cssHeight * ratio))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const aspect = cssWidth / cssHeight
    const contain = aspect > 2.25 || (mobile ? aspect < 1 : aspect < 1.43)
    const scale = (contain ? Math.min : Math.max)(width / frame.width, height / frame.height)
    const w = frame.width * scale
    const h = frame.height * scale
    ctx.fillStyle = '#080809'
    if (w < width || h < height) ctx.fillRect(0, 0, width, height)
    const alignment = mobile || contain ? 0.5 : 0.28
    ctx.drawImage(frame.image, (width - w) / 2, (height - h) * alignment, w, h)
    canvas.dataset.paintMs = (performance.now() - start).toFixed(2)
    return true
  }
}
