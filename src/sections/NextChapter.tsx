import { useTheme } from '../theme'
import { useEffect, useRef, useState } from 'react'
import { ChapterHeading, Layers } from '../components/Chapter'
import LaserFlow from '../components/effects/LaserFlow/LaserFlow'
import { IdentityPortrait } from '../components/IdentityPortrait'
import { profile } from '../config/portfolio'
import '../styles/identity.css'

const waterfall = {
  beamPosition: .60, color: '#fc0e54', intensity: 1.8, beamWidth: 1.5,
  flare: 1.5, spread: 1.5, spill: 1, fog: .2, dust: 2, streaks: 1.05,
  dots: 1.05, pulse: 1.25, speed: 1.45, seed: 7, revealRadius: 390,
  revealOpacity: .75, mouseInteraction: true, intro: true, theme: 'dark',
} as const

export function NextChapter({
  onReplay,
  introStartedAt,
  introComplete,
  onIntroStart,
  onIntroComplete,
}: {
  onReplay: () => void
  introStartedAt: number | null
  introComplete: boolean
  onIntroStart: () => void
  onIntroComplete: () => void
}) {
  const theme = useTheme()
  const chapter = useRef<HTMLElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const [entered, setEntered] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const section = chapter.current!
    const stage = document.querySelector('.rail .stage')!
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let activated = false
    const update = () => {
      const ready = stage.getAttribute('data-phase') === 'ready'
      const running = visible && ready && !document.hidden && !preference.matches
      setActive(running)
      if (running) { activated = true; setEntered(true); onIntroStart() }
      if (activated && preference.matches) onIntroComplete()
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRect.height > 0
      update()
    }, { threshold: [0, .01] })
    intersection.observe(section)
    const introduction = new MutationObserver(update)
    introduction.observe(stage, { attributes: true, attributeFilter: ['data-phase'] })
    preference.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      intersection.disconnect()
      introduction.disconnect()
      preference.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [onIntroComplete, onIntroStart])

  return <section ref={chapter} className="chapter ex-chapter identity-spread" id="biography" aria-labelledby="identity-heading">
    <Layers />
    {entered && <div className="identity-laser-effect" data-active={active} aria-hidden="true">
      <LaserFlow {...waterfall} color={theme.energy} theme={theme.light ? 'light' : 'dark'} intro={!introComplete} introStartedAt={introStartedAt} onIntroComplete={onIntroComplete} surfaceRef={surface} paused={!active} dpr={matchMedia('(pointer: coarse)').matches ? .85 : 1} />
    </div>}
    <div className="ex-content identity-laser-surface" ref={surface}>
      <div className="identity-masthead">
        <div><ChapterHeading chapter="identity" /><p className="cover-signature">{profile.name}</p>
          <p className="cover-role">{profile.role}</p></div>
        <div className="identity-portrait-lockup">
          <IdentityPortrait />
          <div data-entered={entered} className="identity-monogram" aria-hidden="true">PSR</div>
        </div>
      </div>
      <div className="bio-layout">
        <div><h3>{profile.identity}</h3><dl>{profile.details.map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>
        <div className="bio-copy">{profile.bio.map(p => <p key={p}>{p}</p>)}<p className="closing">{profile.closing}</p></div>
      </div>
      <footer className="identity-footer">
        <small className="media-credit">Opening cinematic uses AI-generated footage.</small>
        <button className="chapter-return" onClick={onReplay}>Return to start</button>
      </footer>
    </div>
  </section>
}
