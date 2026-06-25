import { useEffect, useRef, useState } from 'react';
import { loadEvidence, makeCorrupt, applyFilter, paintLum, psnr, ssim } from '../../lib/dsp.js';
import RightPanel from '../RightPanel.jsx';

const RANGES = {
  mean: [1, 5, 1, 'radius'], gauss: [0.4, 4, 0.1, 'σ'], median: [1, 3, 1, 'radius'],
  unsharp: [0, 3, 0.1, 'amount'], gamma: [0.2, 3, 0.05, 'γ'], contrast: [0.5, 3, 0.05, '×'],
  deblock: [0, 1, 0.05, 'strength'],
};

function corruptSub(c) {
  return c.kind === 'gauss' ? 'σ=' + c.sigma
    : c.kind === 'sp' ? (c.p * 100) + '%'
    : c.kind === 'jpeg' ? 'Q=' + c.quality
    : 'γ=' + c.g;
}

export default function ImageStation({ station, onMetric, onSubmit, onNext }) {
  const inRef = useRef(null), outRef = useRef(null), refRef = useRef(null);
  const refImg = useRef(null), corrupt = useRef(null);

  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState(null);
  const [filter, setFilter] = useState('none');
  const [strength, setStrength] = useState(1);
  const [m, setM] = useState({ psnr: 0, ssim: 0 });

  // Load evidence + build the corrupted frame once per station.
  useEffect(() => {
    let alive = true;
    setLoaded(false); setSel(null); setFilter('none'); setStrength(1);
    loadEvidence(station.img).then((lum) => {
      if (!alive || !lum) return;
      refImg.current = lum;
      corrupt.current = makeCorrupt(lum, station.corrupt);
      paintLum(inRef.current, corrupt.current);
      paintLum(refRef.current, lum);
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [station]);

  // Recompute the restoration whenever the operator or strength changes.
  useEffect(() => {
    if (!loaded || !corrupt.current) return;
    const out = filter === 'none' ? Float32Array.from(corrupt.current) : applyFilter(corrupt.current, filter, strength);
    paintLum(outRef.current, out);
    const mm = { psnr: psnr(out, refImg.current), ssim: ssim(out, refImg.current) };
    setM(mm);
    const pass = mm.psnr >= station.goal;
    onMetric({ lbl: 'PSNR', val: mm.psnr, unit: 'dB', pass, pct: Math.min(100, (mm.psnr / station.goal) * 100) });
  }, [loaded, filter, strength, station, onMetric]);

  const pickMacro = (o) => { setSel(o.key); setFilter(o.f); setStrength(o.s); };

  const pass = m.psnr >= station.goal;
  const pct = Math.min(100, (m.psnr / station.goal) * 100);
  const rng = RANGES[filter];
  const selOpt = station.options.find((o) => o.key === sel);
  const strFixed = (filter === 'mean' || filter === 'median') ? 0 : 2;

  return (
    <>
      <div className="wb-main">
        <div className="wb-grid3">
          <div className="wb-panel">
            <div className="wb-panel-header"><b>CORRUPTED EVIDENCE</b><span>{corruptSub(station.corrupt)}</span></div>
            <div className="wb-panel-body"><canvas ref={inRef} className="wb-canvas" /></div>
          </div>
          <div className="wb-panel">
            <div className="wb-panel-header"><b>LIVE RESTORATION</b><span style={{ color: 'var(--acc-green)' }}>{selOpt ? selOpt.label : ''}</span></div>
            <div className="wb-panel-body"><canvas ref={outRef} className="wb-canvas" /></div>
          </div>
          <div className="wb-panel">
            <div className="wb-panel-header"><b>GROUND TRUTH</b><span>reference</span></div>
            <div className="wb-panel-body"><canvas ref={refRef} className="wb-canvas" /></div>
          </div>
        </div>
      </div>

      <aside className="wb-right">
        <RightPanel
          lbl="PSNR" unit=" dB" gate={station.goal} secLbl="SSIM"
          value={m.psnr} valClass={pass ? 'ok' : m.psnr > station.goal * 0.6 ? 'warn' : 'bad'}
          secValue={m.ssim.toFixed(3)} secClass={m.ssim > 0.9 ? 'ok' : 'warn'}
          pass={pass} barPct={pct} barColor={pass ? 'var(--acc-green)' : 'var(--acc-blue)'}
          hint={station.hint} onSubmit={() => onSubmit(pass)} onNext={onNext}
        >
          <div>
            <div className="wb-r-section">FORENSIC MACROS</div>
            <div className="wb-macros">
              {station.options.map((o) => (
                <button key={o.key} className={'wb-macro' + (sel === o.key ? ' sel' : '')} onClick={() => pickMacro(o)}>
                  <b>{o.key}</b>{o.label}
                </button>
              ))}
            </div>
          </div>
          {sel && rng && (
            <div className="wb-param">
              <div className="wb-param-row">
                <span className="nm">FINE-TUNE ({rng[3]})</span>
                <span className="vl">{strength.toFixed(strFixed)}</span>
              </div>
              <input type="range" min={rng[0]} max={rng[1]} step={rng[2]} value={strength}
                onChange={(e) => setStrength(parseFloat(e.target.value))} />
            </div>
          )}
        </RightPanel>
      </aside>
    </>
  );
}
