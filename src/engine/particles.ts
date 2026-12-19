const letters = ['P', 'S', 'R']
export const boundaries = [10, 33, 66, 90]
const font = '650 180px "Space Grotesk Variable"'
const aetherMetal = [[0,'#256D97'],[.35,'#38BDF8'],[.54,'#87CEEB'],[.75,'#64748B'],[1,'#B5E6FA']] as const
const obsidianMetal = [[0,'#f0eff1'],[.35,'#c2c1c8'],[.54,'#e8e8ec'],[.75,'#969198'],[1,'#bdaeb2']] as const
const aetherPalette = ['#64748B', '#7394AA', '#4299C7', '#38BDF8', '#256D97', '#87CEEB']
const palette = ['#58585e', '#828289', '#a6a6ad', '#c6c6cd', '#e8e8ec', '#985861']

function seeded() {
  let state = 13791
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
}
export function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}
export function letterProgress(p: number, index: number) {
  return smooth((p - boundaries[index]) / (boundaries[index + 1] - boundaries[index]))
}

// Sample ink, including counters and curved edges, from the same font used for the solid finish.
function sampleGlyph(letter: string, count: number, random: () => number) {
  const mask = document.createElement('canvas')
  mask.width = mask.height = 220
  const ctx = mask.getContext('2d', { willReadFrequently: true })!
  ctx.font = font
  const metrics = ctx.measureText(letter)
  const baseline = 172
  ctx.fillText(letter, 6, baseline)
  const pixels = ctx.getImageData(0, 0, 220, 220).data
  const points = []
  while (points.length < count) {
    const x = random() * (metrics.width + 8)
    const y = baseline - metrics.actualBoundingBoxAscent - 1 + random() * (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent + 2)
    if (pixels[(Math.floor(y) * 220 + Math.floor(x)) * 4 + 3] < 140) continue
    points.push({ x: x - 6, y: y - baseline, u: random(), v: random(), bend: random() - .5,
      depth: random(), delay: random() * .21, tone: random() < .035 ? 5 : Math.floor(random() * 5) })
  }
  mask.width = mask.height = 0
  return { letter, metrics, points }
}

export function particleSurface(host: HTMLElement) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  canvas.setAttribute('aria-hidden', 'true')
  host.prepend(canvas)
  const width = host.clientWidth
  const count = width <= 600 ? 1440 : width <= 900 ? 2160 : 4200
  const random = seeded()
  const glyphs = letters.map(letter => sampleGlyph(letter, count / 3, random))
  const gap = 10
  const inkLeft = -glyphs[0].metrics.actualBoundingBoxLeft
  const total = glyphs[0].metrics.width + glyphs[1].metrics.width + gap * 2 + glyphs[2].metrics.actualBoundingBoxRight - inkLeft
  let w = 0, h = 0, scale = 1, stride = 1
  function resize() {
    w = host.clientWidth
    h = host.clientHeight
    const dpr = Math.min(devicePixelRatio, w < 700 ? 1.5 : 1.6)
    canvas.width = Math.max(1, Math.round(w * dpr))
    canvas.height = Math.max(1, Math.round(h * dpr))
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    const track = host.querySelector<HTMLElement>('.load-readout')!
    scale = track.getBoundingClientRect().width / .65 / total
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  canvas.dataset.count = String(count)
  return {
    thin() { stride = 2; canvas.dataset.count = String(count / 2) },
    draw(p: number, seconds: number, reflection: number, reduced: boolean) {
      ctx.clearRect(0, 0, w, h)
      ctx.font = font
      let offset = (w - total * scale) / 2 - inkLeft * scale
      const ascent = glyphs[0].metrics.actualBoundingBoxAscent
      const baseline = h / 2 - 20 + ascent * scale / 2
      const solid = smooth((p - 90) / 9)
      const emergence = smooth(p / 9)
      const light = document.documentElement.dataset.theme === 'aether'
      glyphs.forEach(({letter, points, metrics}, index) => {
        const formed = letterProgress(p, index)
        if (!reduced && solid < 1) {
          for (let i = 0; i < points.length; i += stride) {
            const dot = points[i]
            const t = smooth((formed - dot.delay) / (1 - dot.delay))
            const away = 1 - t
            const dx = offset + dot.x * scale
            const dy = baseline + dot.y * scale
            const drift = Math.sin(seconds * (.22 + dot.depth * .21) + dot.u * 30)
            const x = away * (w * dot.u + drift * 8) + t * dx + away * t * dot.bend * w * .48
            const y = away * (h * dot.v + drift * 5) + t * dy + away * t * (dot.u - .52) * h * .46
            const size = (.65 + dot.depth * 1.05) * (1 + t * Math.max(0, scale - 1) * .5)
            ctx.globalAlpha = emergence * (1 - solid) * (.18 + dot.depth * .47 + .32 * t)
            ctx.fillStyle = (light ? aetherPalette : palette)[dot.tone]
            ctx.fillRect(x, y, size, size)
          }
        }
        const ink = reduced ? formed : .36 * smooth((formed - .85) / .15) + solid * .64
        if (ink) {
          ctx.save()
          ctx.translate(offset, baseline)
          ctx.scale(scale, scale)
          const metal = ctx.createLinearGradient(0,-ascent,18,0)
          for (const [stop, color] of light ? aetherMetal : obsidianMetal) metal.addColorStop(stop, color)
          ctx.globalAlpha = ink
          ctx.fillStyle = metal
          ctx.fillText(letter,0,0)
          if (reflection > 0 && reflection < 1) {
            const x = ((w - total * scale) / 2 + (reflection * 1.3 - .15) * total * scale - offset) / scale
            const sheen = ctx.createLinearGradient(x-30,0,x+30,-8)
            sheen.addColorStop(0,'transparent'); sheen.addColorStop(.5,'#ffffffe0'); sheen.addColorStop(1,'transparent')
            ctx.globalAlpha = .42
            ctx.fillStyle = sheen
            ctx.fillText(letter,0,0)
          }
          ctx.restore()
        }
        offset += (metrics.width + gap) * scale
      })
      ctx.globalAlpha = 1
    },
    destroy() { observer.disconnect(); canvas.remove(); canvas.width = canvas.height = 0 }
  }
}
