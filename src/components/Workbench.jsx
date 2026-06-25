import { useState, useEffect, useCallback } from 'react';
import { STATIONS } from '../lib/stations.js';
import ImageStation from './stations/ImageStation.jsx';
import AudioStation from './stations/AudioStation.jsx';

const modalityLabel = (mod) => (mod === 'image' ? 'IMAGE' : mod === 'freq' ? 'FREQUENCY' : 'AUDIO');
const toolIcon = (mod) => (mod === 'image' ? 'ti-photo' : mod === 'freq' ? 'ti-grid-4x4' : 'ti-wave-sine');

function groupStations() {
  const groups = {};
  STATIONS.forEach((s, i) => { (groups[s.module] = groups[s.module] || []).push({ s, i }); });
  return groups;
}

export default function Workbench({ current, setCurrent, solved, fails, score, onSubmit }) {
  const station = STATIONS[current];
  const [head, setHead] = useState({ lbl: 'PSNR', val: 0, unit: 'dB', pass: false, pct: 0 });

  // Reset the header readout when switching stations.
  useEffect(() => { setHead({ lbl: station.type === 'audio' ? 'NOISE CUT' : 'PSNR', val: 0, unit: station.type === 'audio' ? '%' : 'dB', pass: false, pct: 0 }); }, [current, station.type]);

  const onMetric = useCallback((h) => setHead(h), []);
  const onNext = useCallback(() => { setCurrent((c) => (c < STATIONS.length - 1 ? c + 1 : c)); }, [setCurrent]);
  const handleSubmit = useCallback((pass) => onSubmit(pass), [onSubmit]);

  const groups = groupStations();
  const cleared = Object.keys(solved).length;

  const StationCmp = station.type === 'audio' ? AudioStation : ImageStation;

  return (
    <>
      <div className="wb-header">
        <div className="wb-case-id">EVIDENCE-{station.ev}</div>
        <div className="wb-case-title">{station.title}</div>
        <div className={'wb-warn ' + station.mod}>{modalityLabel(station.mod)}</div>
        <div className="wb-integrity">
          <span className="lbl">{head.lbl}</span>
          <span className="val" style={{ color: head.pass ? 'var(--acc-green)' : 'var(--text-bright)' }}>{head.val.toFixed(1)}</span>
          <span className="unit">{head.unit}</span>
          <div className="bar"><div className="bar-fill" style={{ width: head.pct + '%' }} /></div>
        </div>
      </div>

      <div className="wb-body">
        <aside className="wb-sidebar">
          {Object.keys(groups).map((g) => (
            <div key={g}>
              <div className="wb-sb-section">{g}</div>
              {groups[g].map(({ s, i }) => (
                <div key={i} className={'wb-tool' + (i === current ? ' active' : '')} onClick={() => setCurrent(i)}>
                  <span className="l"><i className={'ti ' + toolIcon(s.mod)} />{s.title}</span>
                  {solved[i] && <i className="ti ti-circle-check" style={{ color: 'var(--acc-green)' }} />}
                </div>
              ))}
            </div>
          ))}
        </aside>

        <StationCmp
          key={current}
          station={station}
          onMetric={onMetric}
          onSubmit={handleSubmit}
          onNext={onNext}
        />
      </div>

      <div className="wb-footer">
        <span className="wb-stat">SCORE <b className="s-score">{score}</b></span>
        <span className="wb-stat">CLEARED <b className="s-clear">{cleared}/{STATIONS.length}</b></span>
        <span className="wb-stat">FAILS <b className="s-fail">{fails}</b></span>
        <div className="wb-progress">
          {STATIONS.map((s, i) => (
            <div
              key={i}
              className={'wb-dot' + (solved[i] ? ' solved' : '') + (i === current ? ' active' : '')}
              title={s.title}
              onClick={() => setCurrent(i)}
            />
          ))}
        </div>
      </div>
    </>
  );
}
