import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../theme'
import type { CinematicThemeRequest } from '../config/cinematic'
import HalftoneReveal from './effects/HalftoneReveal/HalftoneReveal'

const obsidianPortrait = '/exhibition/identity-portrait.webp'
const aetherPortrait = '/exhibition/identity-portrait-aether.png'
const portraits = new Map<string, Promise<HTMLImageElement>>()
const decoded = new Map<string, HTMLImageElement>()

function preloadPortrait(src: string) {
  const pending = portraits.get(src)
  if (pending) return pending
  const image = new Image()
  image.src = src
  const load = image.decode().then(() => {
    decoded.set(src, image)
    return image
  }).catch(error => {
    portraits.delete(src)
    throw error
  })
  portraits.set(src, load)
  return load
}

export function IdentityPortrait() {
  const theme = useTheme()
  const src = theme.light ? aetherPortrait : obsidianPortrait
  useEffect(() => {
    // Start the current portrait first, then warm the alternate in idle time.
    const alternate = src === aetherPortrait ? obsidianPortrait : aetherPortrait
    void preloadPortrait(src).catch(() => {})
    const idle = window.setTimeout(() => { void preloadPortrait(alternate).catch(() => {}) }, 500)
    function warmDestination(event: Event) {
      const request = (event as CustomEvent<CinematicThemeRequest>).detail
      request.portraitReady = preloadPortrait(request.light ? aetherPortrait : obsidianPortrait).catch(() => {})
    }
    window.addEventListener('psr:prepare-theme', warmDestination)
    return () => {
      clearTimeout(idle)
      window.removeEventListener('psr:prepare-theme', warmDestination)
    }
  }, [src])
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(300)
  const [entered, setEntered] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(preference.matches)
    preference.addEventListener('change', update)
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    resize.observe(container.current!)
    const intersection = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true)
        intersection.disconnect()
      }
    })
    intersection.observe(container.current!)
    return () => {
      preference.removeEventListener('change', update)
      resize.disconnect()
      intersection.disconnect()
    }
  }, [])
  return <div ref={container} className="identity-portrait" role="img" aria-label={theme.light ? 'P. Sumanth Rayalu in a white suit' : 'P. Sumanth Rayalu in a black suit'}>
    <img src={src} alt="" width="1122" height="1402" decoding="async" loading="lazy" />
    {entered && !reduced && <HalftoneReveal src={src} decodedImage={decoded.get(src)} fit="contain"
      mode="mono" shape="ascii" inkColor={theme.light ? theme.text : '#D4D4D4'} paperColor={theme.light ? theme.white : '#000000'}
      featherPhoto={theme.light} transparentPaper={theme.light} accentColor={theme.light ? '#38BDF8' : '#E82323'} cellSize={5} dotScale={1} contrast={1.05}
      revealRadius={width * .39} softness={.65} linger={.4}
      intro wander={false} clickBurst={false} />}
  </div>
}
