import { content } from '../config/content'

export function NextChapter({ onReplay }: { onReplay: () => void }) {
  return (
    <section className="chapter" aria-labelledby="chapter" tabIndex={-1}>
      <div className="chapter-content">
        <h2 id="chapter">{content.next.title}</h2>
        <p className="chapter-description">{content.next.description}</p>
        <footer className="media-credit">Opening cinematic uses AI-generated footage.</footer>
      </div>
      <button className="chapter-return" onClick={onReplay}>Return to start</button>
    </section>
  )
}
