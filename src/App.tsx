import GlobalGlowCursor from './components/effects/GlowCursor/GlobalGlowCursor'
import { useCallback, useRef, useState } from 'react'
import { HomeAvatar } from './sections/HomeAvatar'
import { NextChapter } from './sections/NextChapter'
import { Arsenal } from './sections/Arsenal'
import { Creations } from './sections/Creations'
import { Journey } from './sections/Journey'
import { Milestones } from './sections/Milestones'
import { Connection } from './sections/Connection'
import { useSectionTransitions } from './engine/section-transitions'
import './styles/exhibition.css'

export default function App() {
  const exhibition = useSectionTransitions()
  const replay = useRef<() => void>(null)
  const [identityIntroStartedAt, setIdentityIntroStartedAt] = useState<number | null>(null)
  const [identityIntroComplete, setIdentityIntroComplete] = useState(false)
  const startIdentityIntro = useCallback(
    () => setIdentityIntroStartedAt(startedAt => startedAt ?? performance.now()),
    [],
  )
  const completeIdentityIntro = useCallback(() => setIdentityIntroComplete(true), [])
  return <><main><HomeAvatar replayRef={replay} /><div ref={exhibition}><NextChapter onReplay={() => replay.current?.()} introStartedAt={identityIntroStartedAt} introComplete={identityIntroComplete} onIntroStart={startIdentityIntro} onIntroComplete={completeIdentityIntro} /><Arsenal /><Creations /><Journey /><Milestones /><Connection /></div></main><GlobalGlowCursor /></>
}
