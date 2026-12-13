import { content } from '../config/content'

export function Loading() {
  return (
    <div className="loading">
      <div className="loading-shell">
        <div className="loading-emblem" aria-hidden="true"><i /><i /><i /></div>
        <div className="loading-wordmark">{content.wordmark}</div>
        <div className="loading-theme">{content.theme}</div>
        <div className="loading-track" role="progressbar" aria-label="Loading cinematic assets" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
          <span />
        </div>
        <div className="loading-readout"><span>INITIALIZING</span><span data-load-value aria-hidden="true">00%</span></div>
      </div>
    </div>
  )
}
