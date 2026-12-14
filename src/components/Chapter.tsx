import type { ReactNode } from 'react'
import { chapters } from '../config/portfolio'

type ChapterKey = keyof typeof chapters

export function Layers({ background, effects }: { background?: ReactNode; effects?: ReactNode }) {
  return <><div className="ex-background" aria-hidden="true">{background}</div><div className="ex-effects" aria-hidden="true">{effects}</div></>
}

export function ChapterHeading({ chapter }: { chapter: ChapterKey }) {
  const [number, label, title, subtitle] = chapters[chapter]
  return <header className="chapter-heading">
    <p className="chapter-label"><span>{number}</span> {label}</p>
    <h2 id={chapter + '-heading'}>{title}</h2>
    {subtitle && <p className="subtitle">{subtitle}</p>}
  </header>
}

export function Chapter({ chapter, children, background, effects }: {
  chapter: ChapterKey; children: ReactNode; background?: ReactNode; effects?: ReactNode
}) {
  return <section id={chapter === 'identity' ? 'biography' : chapter} aria-labelledby={chapter + '-heading'} className={'ex-chapter ' + chapter + '-spread'}>
    <Layers background={background} effects={effects} />
    <div className="ex-content">{chapter !== 'identity' && <ChapterHeading chapter={chapter} />}{children}</div>
    <div className="ex-transition" aria-hidden="true" />
  </section>
}
