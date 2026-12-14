import { Chapter } from '../components/Chapter'
import { skills } from '../config/portfolio'

function SkillCategory({ group, index }: { group: typeof skills[number]; index: number }) {
  return <li className="skill-row"><span className="figure" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
    <h3>{group.category}</h3><ul className="inline-list">{group.items.map(item => <li key={item}>{item}</li>)}</ul></li>
}
export function Arsenal() {
  return <Chapter chapter="arsenal"><ol className="skill-index">{skills.map((group, index) =>
    <SkillCategory key={group.category} group={group} index={index} />)}</ol></Chapter>
}
