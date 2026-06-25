import { useEffect, useRef, useState } from 'react';
import { N, loadEvidence, addPeriodic, fft2d, paintLum, paintSpectrum, psnr, ssim, clamp } from '../../lib/dsp.js';
import RightPanel from '../RightPanel.jsx';

export default function FreqStation({ station, onMetric, onSubmit, onNext }) {
  const outRef = useRef(null), specRef = useRef(null), refRef = useRef(null);
  const refImg = useRef(null), re0 = useRef(null), im0 = useRef(null);

  const [loaded, setLoaded] = useState(false);
  const [notches, setNotches] = useState([]);
  const [radius, setRadius] = useState(2);
  const [m, setM] = useState({ psnr: 0, ssim: 0 });

  // Load evidence, inject periodic interference, cache its forward transform.
  useEffect(() => {
    let alive = true;
    setLoaded(false); setNotches([]); setRadius(2);
    loadEvidence(station.img).then((lum) => {
      if (!alive || !lum) return;
      refImg.current = lum;
      const corrupt = addPeriodic(lum, station.corrupt.peaks);
      const re = new Float64Array(N * N), im = new Float64Array(N * N);
      for (let i = 0; i < N * N; i++) re[i] = corrupt[i];
      fft2d(re, im, false);
      re0.current = re; im0.current = im;
      paintLum(refRef.current, lum);
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [station]);

  // Re-notch + inverse-transform whenever the notch set or radius changes.
  useEffect(() => {
    if (!loaded || !re0.current) return;
    const re = Float64Array.from(re0.current), im = Float64Array.from(im0.current), R = radius;
    const zero = (u, v) => {
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R + 1) continue;
        const uu = ((u + dx) % N + N) % N, vv = ((v + dy) % N + N) % N;
        re[vv * N + uu] = 0; im[vv * N + uu] = 0;
      }
    };
    for (const n of notches) { zero(n.u, n.v); zero((N - n.u) % N, (N - n.v) % N); }
    paintSpectrum(specRef.current, re, im);
    fft2d(re, im, true);
    const out = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) out[i] = clamp(re[i]);
    paintLum(outRef.current, out);
    const mm = { psnr: psnr(out, refImg.current), ssim: ssim(out, refImg.current) };
    setM(mm);
    const pass = mm.psnr >= station.goal;
    onMetric({ lbl: 'PSNR', val: mm.psnr, unit: 'dB', pass, pct: Math.min(100, (mm.psnr / station.goal) * 100) });
  }, [loaded, notches, radius, station, onMetric]);

  const onSpecClick = (e) => {
    if (!re0.current || !im0.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const clientX = e.nativeEvent.offsetX;
    const clientY = e.nativeEvent.offsetY;
    const cw = e.currentTarget.clientWidth || r.width || 1;
    const ch = e.currentTarget.clientHeight || r.height || 1;
    const clickX = Math.floor((clientX / cw) * N);
    const clickY = Math.floor((clientY / ch) * N);

    let maxVal = -1;
    let snapX = clickX;
    let snapY = clickY;

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = clickX + dx;
        const y = clickY + dy;
        if (x < 0 || x >= N || y < 0 || y >= N) continue;

        const u = (x + N / 2) % N;
        const v = (y + N / 2) % N;
        const val = Math.hypot(re0.current[v * N + u], im0.current[v * N + u]);
        if (val > maxVal) {
          maxVal = val;
          snapX = x;
          snapY = y;
        }
      }
    }

    if (Math.hypot(snapX - N / 2, snapY - N / 2) < 5) return;

    const u_snap = (snapX + N / 2) % N;
    const v_snap = (snapY + N / 2) % N;

    const exists = notches.some(
      (n) =>
        (n.u === u_snap && n.v === v_snap) ||
        (n.u === (N - u_snap) % N && n.v === (N - v_snap) % N)
    );
    if (!exists) {
      setNotches((prev) => [...prev, { u: u_snap, v: v_snap }]);
    }
  };

  const autoDenoise = () => {
    if (!re0.current || !im0.current || !station.corrupt?.peaks) return;
    const numPairs = station.corrupt.peaks.length;

    const mag = new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) {
      mag[i] = Math.hypot(re0.current[i], im0.current[i]);
    }

    const candidates = [];
    const R_local = 2;
    for (let v = 0; v < N; v++) {
      for (let u = 0; u < N; u++) {
        const u_centered = u < N / 2 ? u : u - N;
        const v_centered = v < N / 2 ? v : v - N;
        if (Math.hypot(u_centered, v_centered) < 8) continue;

        const val = mag[v * N + u];
        let isMax = true;
        for (let dy = -R_local; dy <= R_local; dy++) {
          for (let dx = -R_local; dx <= R_local; dx++) {
            if (dx === 0 && dy === 0) continue;
            const uu = (u + dx + N) % N;
            const vv = (v + dy + N) % N;
            if (mag[vv * N + uu] > val) {
              isMax = false;
              break;
            }
          }
          if (!isMax) break;
        }
        if (isMax && val > 0) {
          candidates.push({ u, v, val });
        }
      }
    }

    candidates.sort((a, b) => b.val - a.val);

    const newNotches = [];
    for (let i = 0; i < candidates.length; i++) {
      if (newNotches.length >= numPairs) break;
      const { u, v } = candidates[i];
      const exists = newNotches.some(
        (n) =>
          (n.u === u && n.v === v) ||
          (n.u === (N - u) % N && n.v === (N - v) % N)
      );
      if (!exists) {
        newNotches.push({ u, v });
      }
    }

    setNotches(newNotches);
  };

  const pass = m.psnr >= station.goal;
  const pct = Math.min(100, (m.psnr / station.goal) * 100);

  return (
    <>
      <div className="wb-main">
        <div className="wb-grid3">
          <div className="wb-panel">
            <div className="wb-panel-header"><b>RECONSTRUCTION</b><span>inverse FFT</span></div>
            <div className="wb-panel-body"><canvas ref={outRef} className="wb-canvas" /></div>
          </div>
          <div className="wb-panel">
            <div className="wb-panel-header"><b>FFT MAGNITUDE</b><span style={{ color: 'var(--acc-amber)' }}>CLICK SPIKES</span></div>
            <div className="wb-panel-body">
              <canvas ref={specRef} className="wb-canvas spec" onClick={onSpecClick} />
              <div className="wb-tip">log |F| · DC centred</div>
            </div>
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
            <div className="wb-r-section">NOTCH ARRAY <span style={{ color: 'var(--acc-green)' }}>{notches.length}</span></div>
            <div className="wb-chiprow" style={{ justifyContent: 'flex-start' }}>
              <button className="wb-chip" onClick={() => setNotches((p) => p.slice(0, -1))}><i className="ti ti-arrow-back-up" />UNDO</button>
              <button className="wb-chip" onClick={() => setNotches([])}><i className="ti ti-trash" />CLEAR</button>
              <button className="wb-chip" onClick={autoDenoise} style={{ color: 'var(--acc-amber)' }}><i className="ti ti-wand" />AUTO-DETECT</button>
            </div>
            <div className="wb-param">
              <div className="wb-param-row"><span className="nm">NOTCH RADIUS</span><span className="vl">{radius}</span></div>
              <input type="range" min={1} max={5} step={1} value={radius} onChange={(e) => setRadius(parseInt(e.target.value, 10))} />
            </div>
          </div>
        </RightPanel>
      </aside>
    </>
  );
}
