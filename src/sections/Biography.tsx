import { Chapter } from '../components/Chapter'
import { profile } from '../config/portfolio'

export function Biography() {
  return <Chapter chapter="identity"><div className="bio-layout">
    <div><h3>{profile.identity}</h3><dl>{profile.details.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>
    <div className="bio-copy">{profile.bio.map(p => <p key={p}>{p}</p>)}<p className="closing">{profile.closing}</p></div>
  </div></Chapter>
}
