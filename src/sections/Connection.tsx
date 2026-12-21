import { Chapter } from '../components/Chapter'
import StarBorder from '../components/StarBorder'
import { contact } from '../config/portfolio'

export function Connection() {
  return <Chapter chapter="connection">
    <nav className="contact-links" aria-label="Contact profiles">
      {contact.map(({ label, href }) => <StarBorder
        key={href}
        as="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        color={'#ffffff'}
        trailColor={'#ffffff'}
        duration={4}
        direction="clockwise"
        stars={1}
        trailLength={0.3}
        thickness={1}
        radius={12}
        glow={0.6}
        hover="lap"
        sparkle={false}
        clickPulse
        theme={'dark'}
      >{label}</StarBorder>)}
    </nav>
  </Chapter>
}
