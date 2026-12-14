import { Chapter } from '../components/Chapter'
import { education as e } from '../config/portfolio'

export function AcademicTimeline() {
  return <div className="academic-axis"><div className="years" aria-label={e.start + ' to ' + e.end}><span>{e.start}</span><span>{e.end}</span></div>
    <div className="degree"><h3>{e.degree}</h3><p className="programme">{e.programme}</p><p>{e.institution}<br />{e.location}</p><p>{e.status}</p>
      <h4>Academic areas</h4><ul>{e.subjects.map(s => <li key={s}>{s}</li>)}</ul></div></div>
}
export function Journey() { return <Chapter chapter="journey"><AcademicTimeline /></Chapter> }
