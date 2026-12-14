import { content } from '../config/content'

export function Loading() {
  return (
    <div className="loading">
      <div className="loading-wordmark">{content.wordmark}</div>
      <div className="visually-hidden" role="progressbar" aria-label="Loading cinematic assets" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} />
    </div>
  )
}
