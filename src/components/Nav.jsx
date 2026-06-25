import { useState, useEffect } from 'react';

const LINKS = [
  ['home', 'Overview'],
  ['workbench', 'Workbench'],
  ['cases', 'Case Files'],
  ['docs', 'Documentation'],
];

function useUtcClock() {
  const [t, setT] = useState('00:00:00');
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setT([d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()]
        .map((n) => String(n).padStart(2, '0')).join(':') + ' UTC');
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export default function Nav({ view, onNavigate }) {
  const clock = useUtcClock();
  return (
    <nav className="topnav">
      <div className="brand" onClick={() => onNavigate('home')}>
        <div className="pulse" />THE<span className="sep">::</span>SENTINEL
      </div>
      <div className="nav-links">
        {LINKS.map(([route, label]) => (
          <button
            key={route}
            className={'nav-link' + (view === route ? ' active' : '')}
            onClick={() => onNavigate(route)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="nav-meta">
        <span className="status-dot" />
        <span>ENGINE::REAL-DSP</span>
        <span className="clock">{clock}</span>
      </div>
    </nav>
  );
}
