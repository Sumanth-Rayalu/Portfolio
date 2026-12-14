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
    const scale = Math.max(width / frame.width, height / frame.height)
    const w = frame.width * scale
    const h = frame.height * scale
    // Keep the crop centered horizontally and preserve headroom in wide viewports.
    // The poster uses the same object position.
    ctx.drawImage(frame.image, (width - w) / 2, (height - h) * 0.12, w, h)
    canvas.dataset.paintMs = (performance.now() - start).toFixed(2)
    return true
  }
}
