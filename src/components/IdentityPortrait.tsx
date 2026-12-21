import { useEffect, useRef, useState } from 'react'
import HalftoneReveal from './effects/HalftoneReveal/HalftoneReveal'

const obsidianPortrait = '/exhibition/identity-portrait.webp'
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
  const src = obsidianPortrait
  useEffect(() => { void preloadPortrait(src).catch(() => {}) }, [src])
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
  return <div ref={container} className="identity-portrait" role="img" aria-label={'P. Sumanth Rayalu in a black suit'}>
    <img src={src} alt="" width="1122" height="1402" decoding="async" loading="lazy" />
    {entered && !reduced && <HalftoneReveal src={src} decodedImage={decoded.get(src)} fit="contain"
      mode="mono" shape="ascii" inkColor={'#D4D4D4'} paperColor={'#000000'}
      accentColor={'#E82323'} cellSize={5} dotScale={1} contrast={1.05}
      revealRadius={width * .39} softness={.65} linger={.4}
      intro wander={false} clickBurst={false} />}
  </div>
}
