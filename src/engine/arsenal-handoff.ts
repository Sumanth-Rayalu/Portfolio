import { useLayoutEffect, type RefObject } from 'react'

function fade(progress: number) {
  const amount = Math.max(0, Math.min(1, progress))
  return amount * amount * (3 - 2 * amount)
}

export function useArsenalHandoff(exhibition: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const root = exhibition.current!
    const creations = root.querySelector<HTMLElement>('#creations')!
    const update = () => {
      const top = creations.getBoundingClientRect().top
      const height = Math.max(1, innerHeight)
      const position = top / height
      root.style.setProperty('--arsenal-exit', String(fade((position - .53) / .42)))
      root.style.setProperty('--creations-entry', String(fade((.49 - position) / .37)))
      root.style.setProperty('--creations-entry-feather', Math.max(0, Math.min(top, 110)) + 'px')
    }
    const resize = new ResizeObserver(update)
    resize.observe(root)
    resize.observe(creations)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    return () => {
      resize.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [exhibition])
}
