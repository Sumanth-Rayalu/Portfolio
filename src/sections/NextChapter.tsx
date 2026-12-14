import { ChapterHeading, Layers } from '../components/Chapter'
import { profile } from '../config/portfolio'

export function NextChapter({ onReplay }: { onReplay: () => void }) {
  return <section className="chapter identity-cover" aria-labelledby="identity-heading" tabIndex={-1}>
    <Layers />
    <div className="cover-layout ex-content">
      <div><ChapterHeading chapter="identity" /><p className="cover-signature">{profile.name}</p>
        <p className="cover-role">{profile.role}</p>
        <footer className="media-credit">Opening cinematic uses AI-generated footage.</footer>
      </div>
      <div className="portrait-niche" aria-hidden="true"><i>p</i><i>s</i><i>r</i></div>
    </div>
    <button className="chapter-return" onClick={onReplay}>Return to start</button>
    <div className="ex-transition" aria-hidden="true" />
  </section>
}
