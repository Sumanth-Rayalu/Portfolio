import { useEffect, useRef, useState } from 'react'
import { Awakening } from '../components/Awakening'
import { Identity } from '../components/Identity'
import { Loading } from '../components/Loading'
import { mobileQuery, reducedQuery } from '../config/cinematic'
import { content } from '../config/content'
import { mountScene, poster } from '../engine/scene'
import type { Destination } from '../engine/scene'
import { NextChapter } from './NextChapter'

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

export function HomeAvatar() {
  const rail = useRef<HTMLElement>(null)
  const scene = useRef<ReturnType<typeof mountScene>>(null)
  const mobile = useMedia(mobileQuery)
  const reduced = useMedia(reducedQuery)

  useEffect(() => {
    if (!rail.current) return
    const current = mountScene(rail.current, mobile, reduced)
    scene.current = current
    return () => {
      scene.current = null
      current.destroy()
    }
  }, [mobile, reduced])

  const go = (destination: Destination) => scene.current?.navigate(destination)

  return (
    <main className="rail" ref={rail}>
      <div className="stage" data-phase="loading">
        <header className="masthead">
          <div className="brand"><span className="brand-mark" aria-hidden="true" />{content.wordmark}</div>
          <div className="theme-tag"><span />{content.theme}</div>
          <button className="skip" onClick={() => go('identity')}>Skip intro <span aria-hidden="true">»</span></button>
        </header>
        <div className="viewport-frame" aria-hidden="true">
          <img className="scene-poster" src={poster(reduced ? 'final' : 'opening', mobile)} alt="" fetchPriority="high"
            onError={(event) => { event.currentTarget.dataset.failed = '' }}
            onLoad={(event) => { delete event.currentTarget.dataset.failed }} />
          <canvas />
          <div className="scene-shade" />
          <div className="viewfinder"><i /><i /><i /><i /></div>
        </div>
        <Identity />
        <div className="scene-controls">
          <div className="frame-caption" aria-hidden="true"><span>01</span><i /><span className="stage-name">Genesis</span></div>
          <div className="side-rail" aria-hidden="true"><span className="rail-label">{content.theme} / 01</span><div className="rail-marker" /></div>
          <div className="scene-foot">
            <span className="foot-chapter" aria-hidden="true">CHAPTER 01 <i /> <span>HOME AVATAR</span></span>
            <button className="continue-button" onClick={(event) => go(event.currentTarget.dataset.destination === 'chapter' ? 'chapter' : 'sequence')}>
              <svg width="12" height="16" viewBox="0 0 12 16" fill="none" aria-hidden="true"><path d="M6 1v13m-5-5 5 5 5-5" stroke="currentColor"/></svg>
              <span>Scroll to explore</span>
            </button>
            <span className="foot-progress" aria-hidden="true"><i /><span className="scroll-readout">00%</span></span>
          </div>
        </div>
        <NextChapter onReplay={() => go('opening')} />
        <Awakening />
        <Loading />
      </div>
    </main>
  )
}
