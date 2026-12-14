import { HomeAvatar } from './sections/HomeAvatar'
import { Biography } from './sections/Biography'
import { Arsenal } from './sections/Arsenal'
import { Creations } from './sections/Creations'
import { Journey } from './sections/Journey'
import { Milestones } from './sections/Milestones'
import { Connection } from './sections/Connection'
import { useSectionTransitions } from './engine/section-transitions'
import './styles/exhibition.css'

export default function App() {
  const exhibition = useSectionTransitions()
  return <main><HomeAvatar /><div ref={exhibition}><Biography /><Arsenal /><Creations /><Journey /><Milestones /><Connection /></div></main>
}
