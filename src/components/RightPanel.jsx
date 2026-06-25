// Shared right-column footer for every station type.
// `children` are the station-specific controls (macros / sliders / notch array).
export default function RightPanel({
  children, lbl, unit, gate, secLbl,
  value, valClass, secValue, secClass,
  pass, barPct, barColor, hint, onSubmit, onNext,
}) {
  return (
    <>
      {children}

      <div className="wb-obj">
        <div className="wb-r-section">OBJECTIVE</div>
        Drive <b>{lbl}</b> ≥ <b>{gate}{unit}</b> with real DSP, then SUBMIT.
      </div>

      <div>
        <div className="wb-r-section">LIVE METRICS</div>
        <div className="wb-metrics">
          <div className="wb-metric">
            <div className="nm">{lbl}</div>
            <div className={'vl ' + valClass}>{value.toFixed(1)}{unit}</div>
          </div>
          <div className="wb-metric">
            <div className="nm">{secLbl}</div>
            <div className={'vl ' + secClass}>{secValue}</div>
          </div>
        </div>
        <div className="wb-bar">
          <div className="f" style={{ width: barPct + '%', background: barColor }} />
        </div>
      </div>

      <button className={'wb-submit' + (pass ? ' ready' : '')} onClick={onSubmit}>
        <i className={'ti ' + (pass ? 'ti-shield-check' : 'ti-activity')} /> SUBMIT ANALYSIS
      </button>
      <button className="wb-next" onClick={onNext}>
        <i className="ti ti-player-track-next" /> NEXT STATION
      </button>

      <div className="wb-hint"><span className="hh">DIAGNOSTIC HINT PROFILE</span>{hint}</div>
    </>
  );
}
