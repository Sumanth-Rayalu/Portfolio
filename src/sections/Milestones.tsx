import { Chapter } from '../components/Chapter'
import { milestones } from '../config/portfolio'

function MilestoneEntry({ item }: { item: typeof milestones[number] }) {
  return <article><h3>{item.name}</h3><p>{item.detail}</p></article>
}
export function Milestones() {
  return <Chapter chapter="milestones"><div className="milestone-list">{milestones.map(item => <MilestoneEntry key={item.name} item={item} />)}</div></Chapter>
}
