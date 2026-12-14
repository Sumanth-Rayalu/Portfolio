import { Chapter } from '../components/Chapter'
import { contact } from '../config/portfolio'

function ContactLinks() {
  return <nav className="contact-links" aria-label="Contact profiles">{contact.map(c =>
    <a href={c.href} key={c.href}>{c.label} <span aria-hidden="true">↗</span></a>)}</nav>
}
export function Connection() {
  return <Chapter chapter="connection"><ContactLinks /><footer className="signature"><strong>PSR — ARISE</strong><span>Designed to transcend the ordinary.</span></footer></Chapter>
}
