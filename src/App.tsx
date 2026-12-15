import GlobalGlowCursor from './components/effects/GlowCursor/GlobalGlowCursor'
import { useRef } from 'react'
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
  return <><main><HomeAvatar replayRef={replay} /><div ref={exhibition}><NextChapter onReplay={() => replay.current?.()} /><Arsenal /><Creations /><Journey /><Milestones /><Connection /></div></main><GlobalGlowCursor /></>
}
