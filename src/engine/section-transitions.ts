import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useSectionTransitions() {
  const exhibition = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = exhibition.current!
    const media = gsap.matchMedia()
    media.add({ motion: '(prefers-reduced-motion: no-preference)', narrow: '(max-width: 820px)' }, context => {
      if (!context.conditions?.motion) return
      const travel = context.conditions.narrow ? 12 : 36
      const sections = Array.from(root.querySelectorAll<HTMLElement>('.ex-chapter'))
      sections.slice(1).forEach((section, i) => {
        const previous = sections[i]
        const outgoing = previous.querySelector('.ex-content')
        const incoming = section.querySelector('.ex-content')
        const layer = section.querySelector('.ex-transition')
        const tl = gsap.timeline({defaults: {ease: 'none'}, scrollTrigger: {
          trigger: section, start: 'top bottom', end: 'top 25%', scrub: true
        }})
        switch (section.id) {
          case 'arsenal':
            tl.to(previous, { '--identity-light': 0 }, 0)
            tl.from(layer, { scaleX: 0 }, 0).from(section.querySelector('.ex-background'), { opacity: 0 }, 0)
            break
          case 'creations':
            tl.to(outgoing, { x: -travel, opacity: .82 }, 0).from(incoming, { x: travel }, 0)
            break
          case 'journey':
            tl.to(outgoing, { scale: .985, transformOrigin: 'center bottom' }, 0).from(incoming, { y: travel }, 0)
            break
          case 'milestones':
            tl.from(layer, { scaleY: 0 }, 0).from(incoming, { y: travel / 2 }, 0)
            break
          case 'connection':
            tl.to(outgoing, { opacity: .45 }, 0).from(incoming, { opacity: .6 }, 0)
        }
      })
    }, root)
    // Native details can reflow the archive above several trigger positions.
    const size = new ResizeObserver(() => ScrollTrigger.refresh())
    size.observe(root)
    return () => { size.disconnect(); media.revert() }
  }, [])
  return exhibition
}
