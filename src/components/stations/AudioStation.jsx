import { useEffect, useRef, useState, useCallback } from 'react';
import { neon } from '../../lib/dsp.js';
import RightPanel from '../RightPanel.jsx';

export default function AudioStation({ station, onMetric, onSubmit, onNext }) {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const cfgRef = useRef(null);

  const initCfg = { type: 'notch', freq: station.target ? Math.round(station.target / 2) : 500, q: 4 };
  const [engaged, setEngaged] = useState(false);
  const [sel, setSel] = useState(null);
  const [cfg, setCfgState] = useState(initCfg);
  const [m, setM] = useState({ floor: 255, reduction: 0 });

  cfgRef.current = cfg;

  const teardown = useCallback(() => {
    const A = audioRef.current;
    if (!A) return;
    cancelAnimationFrame(A.raf);
    try { A.ctx.close(); } catch (e) { /* already closed */ }
    audioRef.current = null;
    setEngaged(false);
  }, []);

  // Stop audio when the station changes or the component unmounts.
  useEffect(() => {
    setSel(null); setCfgState(initCfg); setM({ floor: 255, reduction: 0 });
    return teardown;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station]);

  const applyLive = useCallback((c) => {
    const A = audioRef.current;
    if (!A) return;
    const t = A.ctx.currentTime;
    A.filter.type = c.type;
    A.filter.frequency.setTargetAtTime(c.freq, t, 0.02);
    A.filter.Q.setTargetAtTime(c.q, t, 0.02);
  }, []);

  const draw = useCallback(() => {
    const cv = canvasRef.current, A = audioRef.current;
    if (!cv || !A) return;
    const ctx2 = cv.getContext('2d'), bins = A.analyser.frequencyBinCount, data = new Uint8Array(bins);
    let frame = 0;
    const loop = () => {
      if (!audioRef.current) return;
      A.analyser.getByteFrequencyData(data);
      const w = cv.width = cv.offsetWidth || 560, h = cv.height = 170;
      const nyq = A.ctx.sampleRate / 2, maxF = 3500, n = Math.floor((maxF / nyq) * bins);
      ctx2.clearRect(0, 0, w, h);
      for (let i = 0; i < n; i++) {
        const v = data[i] / 255, x = (i / n) * w, bh = v * h, c = neon(v);
        ctx2.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
        ctx2.fillRect(x, h - bh, Math.max(1, w / n - 0.5), bh);
      }
      const tx = (A.target / maxF) * w;
      ctx2.strokeStyle = '#f04a4a'; ctx2.setLineDash([4, 4]);
      ctx2.beginPath(); ctx2.moveTo(tx, 0); ctx2.lineTo(tx, h); ctx2.stroke(); ctx2.setLineDash([]);
      const nx = (cfgRef.current.freq / maxF) * w;
      ctx2.strokeStyle = '#4af0b0'; ctx2.beginPath(); ctx2.moveTo(nx, 0); ctx2.lineTo(nx, h); ctx2.stroke();
      const tb = Math.round((A.target / nyq) * bins);
      let floor = 0; for (let k = -2; k <= 2; k++) floor = Math.max(floor, data[tb + k] || 0);
      if (frame % 6 === 0) {
        const reduction = ((255 - floor) / 255) * 100;
        setM({ floor, reduction });
        onMetric({ lbl: 'NOISE CUT', val: reduction, unit: '%', pass: reduction >= 86 && floor < 40, pct: Math.min(100, (reduction / 86) * 100) });
      }
      frame++;
      A.raf = requestAnimationFrame(loop);
    };
    loop();
  }, [onMetric]);

  const ensureAudio = useCallback(() => new Promise((res) => {
    if (audioRef.current) { res(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    ctx.resume().then(() => {
      const c = cfgRef.current;
      const drone = ctx.createOscillator(); drone.type = 'sawtooth'; drone.frequency.value = station.drone;
      const dG = ctx.createGain(); dG.gain.value = 0.10;
      const noise = ctx.createOscillator(); noise.type = 'sine'; noise.frequency.value = station.target;
      const nG = ctx.createGain(); nG.gain.value = 0.30;
      const filter = ctx.createBiquadFilter(); filter.type = c.type; filter.frequency.value = c.freq; filter.Q.value = c.q;
      const analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      const master = ctx.createGain(); master.gain.value = 0.5;
      drone.connect(dG).connect(filter); noise.connect(nG).connect(filter);
      filter.connect(analyser).connect(master).connect(ctx.destination);
      drone.start(); noise.start();
      audioRef.current = { ctx, filter, analyser, raf: 0, target: station.target };
      setEngaged(true);
      draw();
      res();
    });
  }), [station, draw]);

  const pickMacro = (o) => {
    const newCfg = { type: o.type, freq: o.freq, q: o.Q };
    cfgRef.current = newCfg; setCfgState(newCfg); setSel(o.key);
    ensureAudio().then(() => applyLive(newCfg));
  };
  const setFreq = (freq) => { const c = { ...cfgRef.current, freq }; cfgRef.current = c; setCfgState(c); applyLive(c); };
  const setQ = (q) => { const c = { ...cfgRef.current, q }; cfgRef.current = c; setCfgState(c); applyLive(c); };

  const pass = m.reduction >= 86 && m.floor < 40;
  const pct = Math.min(100, (m.reduction / 86) * 100);

  return (
    <>
      <div className="wb-main">
        <div style={{ gridColumn: '1 / -1' }}>
          <div className="wb-panel">
            <div className="wb-panel-header">
              <b>LIVE SPECTRUM · WEB-AUDIO ANALYSER</b>
              <span><span style={{ color: 'var(--acc-red)' }}>red=interference</span> · <span style={{ color: 'var(--acc-green)' }}>cyan=your filter</span></span>
            </div>
            <div className="wb-panel-body">
              <div className="wb-audio-wrap">
                <canvas ref={canvasRef} className="wb-audio-canvas" />
                {!engaged && <div className="wb-audio-idle">press ENGAGE to start the live feed</div>}
              </div>
              <div className="wb-chiprow">
                <button className="wb-engage" onClick={() => (audioRef.current ? teardown() : ensureAudio())}>
                  <i className={'ti ' + (engaged ? 'ti-player-pause' : 'ti-player-play')} /> {engaged ? 'MUTE FEED' : 'ENGAGE FEED'}
                </button>
              </div>
              <div className="wb-tip">Pick a filter macro on the right, then fine-tune. The notch is a real BiquadFilter.</div>
            </div>
          </div>
        </div>
      </div>

      <aside className="wb-right">
        <RightPanel
          lbl="NOISE CUT" unit="%" gate={86} secLbl="NOISE FLOOR"
          value={m.reduction} valClass={pass ? 'ok' : m.reduction > 60 ? 'warn' : 'bad'}
          secValue={Math.round(m.floor) + '/255'} secClass={m.floor < 40 ? 'ok' : 'warn'}
          pass={pass} barPct={pct} barColor={pass ? 'var(--acc-green)' : 'var(--acc-blue)'}
          hint={station.hint} onSubmit={() => onSubmit(pass)} onNext={onNext}
        >
          <div>
            <div className="wb-r-section">FILTER MACROS</div>
            <div className="wb-macros">
              {station.options.map((o) => (
                <button key={o.key} className={'wb-macro' + (sel === o.key ? ' sel' : '')} onClick={() => pickMacro(o)}>
                  <b>{o.key}</b>{o.label}
                </button>
              ))}
            </div>
            <div className="wb-param">
              <div className="wb-param-row"><span className="nm">NOTCH FREQ</span><span className="vl">{Math.round(cfg.freq)} Hz</span></div>
              <input type="range" min={100} max={3200} step={5} value={cfg.freq} onChange={(e) => setFreq(parseFloat(e.target.value))} />
            </div>
            <div className="wb-param">
              <div className="wb-param-row"><span className="nm">Q (sharpness)</span><span className="vl">{cfg.q.toFixed(1)}</span></div>
              <input type="range" min={0.5} max={30} step={0.5} value={cfg.q} onChange={(e) => setQ(parseFloat(e.target.value))} />
            </div>
          </div>
        </RightPanel>
      </aside>
    </>
  );
}
