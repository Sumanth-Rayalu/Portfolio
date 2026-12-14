import '../styles/loader.css'

export function Loading() {
  return <div className="loading">
    <div className="psr-fallback" aria-hidden="true"><span>P</span><span>S</span><span>R</span></div>
    <div className="load-readout">
      <div className="load-track" role="progressbar" aria-label="Preparing cinematic introduction" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}><i /></div>
      <div className="load-labels" aria-hidden="true"><span>0%</span><span className="load-current">0%</span></div>
      <div className="load-error" hidden><p role="alert">The introduction couldn’t load.</p>
        <button type="button" onClick={() => location.reload()}>Retry</button>
        <button type="button" className="load-continue">Continue to portfolio</button></div>
    </div>
  </div>
}
