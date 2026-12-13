import { content } from '../config/content'

export function NextChapter({ onReplay }: { onReplay: () => void }) {
  return (
    <section className="chapter" aria-labelledby="chapter" tabIndex={-1}>
      <div className="chapter-geometry" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="chapter-content">
        <p className="eyebrow chapter-kicker"><span />{content.next.label}</p>
        <h2 id="chapter">{content.next.title}</h2>
        <p className="chapter-description">{content.next.description}</p>
      </div>
      <button className="chapter-return" onClick={onReplay}>Return to start</button>
    </section>
  )
}
