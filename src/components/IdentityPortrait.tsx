import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../theme'
import HalftoneReveal from './effects/HalftoneReveal/HalftoneReveal'

export function IdentityPortrait() {
  const theme = useTheme()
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
  return <div ref={container} className="identity-portrait" role="img" aria-label="P. Sumanth Rayalu in a black suit">
    <img src="/exhibition/identity-portrait.webp" alt="" width="1122" height="1402" decoding="async" loading="lazy" />
    {entered && !reduced && <HalftoneReveal src="/exhibition/identity-portrait.webp" fit="contain"
      mode="mono" shape="ascii" inkColor={theme.light ? theme.text : '#D4D4D4'} paperColor={theme.light ? theme.white : '#000000'}
      subjectMask="/exhibition/identity-subject-mask.svg" transparentPaper={theme.light} accentColor={theme.light ? '#7BA7D3' : '#E82323'} cellSize={5} dotScale={1} contrast={1.05}
      revealRadius={width * .39} softness={.65} linger={.4}
      intro wander={false} clickBurst={false} />}
  </div>
}
