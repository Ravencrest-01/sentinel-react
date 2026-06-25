import { STATIONS } from '../lib/stations.js';

function groupStations() {
  const groups = {};
  STATIONS.forEach((s, i) => { (groups[s.module] = groups[s.module] || []).push({ s, i }); });
  return groups;
}

const modalityLabel = (mod) => (mod === 'image' ? 'IMAGE' : mod === 'freq' ? 'FREQUENCY' : 'AUDIO');

export default function Cases({ solved, onOpen }) {
  const groups = groupStations();
  return (
    <section className="section">
      <div className="section-header">
        <div className="section-tag">EVIDENCE QUEUE</div>
        <h2 className="section-title">Case files.</h2>
        <p className="section-desc">
          Seven sequential stations across three domains. Each maps to a chapter of a multimedia
          signal-processing syllabus and is graded by a real metric gate. Open one to load it into the Workbench.
        </p>
      </div>

      <div>
        {Object.keys(groups).map((g) => (
          <div key={g} style={{ marginBottom: 40 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, color: 'var(--text-mid)', fontSize: 11, letterSpacing: 2 }}>
              <span style={{ width: 18, height: 1, background: 'var(--acc-green)' }} />
              {g}<span style={{ color: 'var(--text-dim)' }}>// {groups[g].length} STATIONS</span>
            </div>
            <div className="cases-grid">
              {groups[g].map(({ s, i }) => (
                <div key={i} className="case-tile" onClick={() => onOpen(i)}>
                  <div className={'status-tag ' + (solved[i] ? 'solved' : 'open')}>{solved[i] ? 'SOLVED' : 'OPEN'}</div>
                  <div className="cls-id">EVIDENCE-{s.ev}</div>
                  <span className={'ct-modality ' + s.mod}>{modalityLabel(s.mod)}</span>
                  <h3>{s.title}</h3>
                  <div className="ct-brief">{s.hint.slice(0, 110)}…</div>
                  <div className="ct-meta">
                    <span>GATE {s.metric === 'floor' ? s.goal + '% cut' : s.goal + ' dB'}</span>
                    <span>OPEN CASE →</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
