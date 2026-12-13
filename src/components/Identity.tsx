import { content } from '../config/content'

export function Identity() {
  const { identity } = content
  return (
    <section className="identity" aria-labelledby="identity">
      <div className="identity-left">
        <p className="eyebrow identity-label" data-reveal><span />{identity.label}</p>
        <h1 id="identity" tabIndex={-1}>
          {identity.name.map((line) => <span key={line} className="identity-line"><span data-reveal>{line}</span></span>)}
        </h1>
        <p className="identity-role" data-reveal>{identity.role}</p>
      </div>
      <div className="identity-right">
        <p className="identity-headline" data-reveal>{identity.headline.map((line) => <span key={line}>{line}</span>)}</p>
        <p className="identity-description" data-reveal>{identity.description}</p>
      </div>
    </section>
  )
}
