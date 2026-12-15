import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ParticleField } from './ParticleField'

export function ExhibitionAtmosphere() {
  const layer = useRef<HTMLDivElement>(null)
  const [entered, setEntered] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const element = layer.current!
    const root = element.parentElement!
    const surface = root.querySelector('.identity-laser-surface')!
    const stage = document.querySelector('#arrival .stage')!
    const probe = document.createElement('canvas').getContext('webgl2')
    if (!probe) return
    probe.getExtension('WEBGL_lose_context')?.loseContext()
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => {
      const running =
        visible &&
        !document.hidden &&
        !preference.matches &&
        stage.getAttribute('data-phase') === 'ready'
      if (running) setEntered(true)
      setActive(running)
      element.hidden = preference.matches
    }
    const measure = () => {
      const top =
        surface.getBoundingClientRect().top - root.getBoundingClientRect().top
      element.style.top = top + 'px'
    }
    const resize = new ResizeObserver(measure)
    resize.observe(root)
    resize.observe(surface)
    resize.observe(surface.parentElement!)
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRect.height > 0
      sync()
    })
    intersection.observe(element)
    const intro = new MutationObserver(sync)
    intro.observe(stage, { attributes: true, attributeFilter: ['data-phase'] })
    preference.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('resize', measure)
    measure()
    sync()
    return () => {
      resize.disconnect()
      intersection.disconnect()
      intro.disconnect()
      preference.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('resize', measure)
    }
  }, [])

  return (
    <div className="exhibition-atmosphere" ref={layer} aria-hidden="true">
      <div className="exhibition-atmosphere-viewport">
        {entered && (
          <Canvas
            dpr={[0.7, 1]}
            camera={{ position: [0, 0, 11], fov: 43 }}
            frameloop={active ? 'always' : 'never'}
            gl={{ alpha: true, antialias: false }}
            fallback={null}
          >
            <ParticleField />
          </Canvas>
        )}
      </div>
    </div>
  )
}
