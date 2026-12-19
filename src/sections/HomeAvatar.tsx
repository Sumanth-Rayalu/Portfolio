import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { mountIntroduction } from '../engine/introduction'
import { Awakening } from '../components/Awakening'
import { Identity } from '../components/Identity'
import { Loading } from '../components/Loading'
import { useTheme } from '../theme'
import { mobileQuery, reducedQuery, type CinematicThemeRequest } from '../config/cinematic'
import { content } from '../config/content'
import { mountScene, poster } from '../engine/scene'
import type { Destination } from '../engine/scene'

function useMedia(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const change = () => setMatches(media.matches)
    media.addEventListener('change', change)
    change()
    return () => media.removeEventListener('change', change)
  }, [query])
  return matches
}

export function HomeAvatar({ replayRef }: { replayRef: Ref<() => void> }) {
  const { light } = useTheme()
  const replayed = useRef(false)
  const rail = useRef<HTMLDivElement>(null)
  const intro = useRef<ReturnType<typeof mountIntroduction>>(null)
  const scene = useRef<ReturnType<typeof mountScene>>(null)
  const mobile = useMedia(mobileQuery)
  const reduced = useMedia(reducedQuery)

  useEffect(() => {
    if (!rail.current) return
    const controller = mountIntroduction(rail.current)
    intro.current = controller
    return () => { controller.destroy(); intro.current = null }
  }, [])

  useEffect(() => {
    if (!rail.current || !intro.current) return
    const current = mountScene(rail.current, mobile, reduced, intro.current)
    scene.current = current
    return () => {
      scene.current = null
      current.destroy()
    }
  }, [mobile, reduced])

  useEffect(() => {
    function prepare(event: Event) {
      const request = (event as CustomEvent<CinematicThemeRequest>).detail
      const current = scene.current
      const controller = intro.current
      const element = rail.current
      if (!current || !controller || !element) return
      const bounds = element.getBoundingClientRect()
      const replay = !replayed.current && !reduced && bounds.top <= 1 && bounds.bottom > innerHeight + 1
      request.ready = current.prepareTheme(request.light, replay).then(apply => () => {
        apply()
        if (replay) {
          replayed.current = true
          controller.replayDoors()
        }
      })
    }
    window.addEventListener('psr:prepare-theme', prepare)
    return () => window.removeEventListener('psr:prepare-theme', prepare)
  }, [reduced])

  const go = (destination: Destination) => scene.current?.navigate(destination)

  useImperativeHandle(replayRef, () => () => scene.current?.navigate('opening'), [])

  return (
    <div id="arrival" className="rail" ref={rail}>
      <div className="stage" data-phase="loading">
        <button className="skip visually-hidden" onClick={() => go('identity')}>Skip intro</button>
        <section aria-label="The Arrival" className="opening">
          <div className="ex-effects" aria-hidden="true" />
          <img className="scene-poster" src={poster(reduced ? 'final' : 'opening', mobile, light)} alt="" fetchPriority="high"
            onError={(event) => { event.currentTarget.dataset.failed = '' }}
            onLoad={(event) => { delete event.currentTarget.dataset.failed }} />
          <canvas className="cinematic-canvas" aria-hidden="true" />
          <p className="brand">{content.wordmark}</p>
          <Identity />
          <Awakening />
          <Loading />
        </section>
      </div>
    </div>
  )
}
