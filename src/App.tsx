import GlobalGlowCursor from './components/effects/GlowCursor/GlobalGlowCursor'
import { useCallback, useRef, useState } from 'react'
import { HomeAvatar } from './sections/HomeAvatar'
import { NextChapter } from './sections/NextChapter'
import { Arsenal } from './sections/Arsenal'
import { Creations } from './sections/Creations'
import { Connection } from './sections/Connection'
import { ExhibitionAtmosphere } from './components/ExhibitionAtmosphere'
import { IgrisAssistant } from './components/IgrisAssistant'
import { useArsenalHandoff } from './engine/arsenal-handoff'
import './styles/exhibition.css'

export default function App() {
  const exhibition = useRef<HTMLDivElement>(null)
  useArsenalHandoff(exhibition)
  const replay = useRef<() => void>(null)
  const [identityIntroStartedAt, setIdentityIntroStartedAt] = useState<number | null>(null)
  const [identityIntroComplete, setIdentityIntroComplete] = useState(false)
  const [igrisOpen, setIgrisOpen] = useState(false)
  const startIdentityIntro = useCallback(
    () => setIdentityIntroStartedAt(startedAt => startedAt ?? performance.now()),
    [],
  )
  const completeIdentityIntro = useCallback(() => setIdentityIntroComplete(true), [])
  return <><main><HomeAvatar replayRef={replay} /><div className="exhibition" ref={exhibition}><ExhibitionAtmosphere /><NextChapter onReplay={() => replay.current?.()} introStartedAt={identityIntroStartedAt} introComplete={identityIntroComplete} onIntroStart={startIdentityIntro} onIntroComplete={completeIdentityIntro} /><Arsenal /><Creations /><Connection /></div></main><GlobalGlowCursor enabled={!igrisOpen} /><IgrisAssistant open={igrisOpen} onOpenChange={setIgrisOpen} /></>
}
