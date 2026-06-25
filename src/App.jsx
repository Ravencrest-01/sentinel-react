import { useState, useEffect, useRef, useCallback } from 'react';
import Nav from './components/Nav.jsx';
import Home from './components/Home.jsx';
import Workbench from './components/Workbench.jsx';
import Cases from './components/Cases.jsx';
import Docs from './components/Docs.jsx';

export default function App() {
  const [view, setView] = useState('home');
  const [current, setCurrent] = useState(0);
  const [solved, setSolved] = useState({});
  const [fails, setFails] = useState(0);

  const redRef = useRef(null);
  const greenRef = useRef(null);

  const navigate = useCallback((route) => setView(route), []);

  const openStation = useCallback((i) => {
    setCurrent(i);
    setView('workbench');
  }, []);

  const flash = useCallback((kind) => {
    const el = kind === 'red' ? redRef.current : greenRef.current;
    if (!el) return;
    el.classList.remove('on');
    // force reflow so the animation restarts
    void el.offsetWidth;
    el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), kind === 'red' ? 620 : 920);
  }, []);

  // Called by the Workbench when an analysis is submitted.
  const handleSubmit = useCallback((pass) => {
    if (pass) {
      setSolved((s) => ({ ...s, [current]: true }));
      flash('green');
    } else {
      setFails((f) => f + 1);
      flash('red');
      document.body.classList.add('sentinel-shake');
      setTimeout(() => document.body.classList.remove('sentinel-shake'), 560);
    }
  }, [current, flash]);

  // Scroll to top on view change (matches the single-file SPA behaviour).
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [view]);

  const score = Object.keys(solved).length * 1000 - fails * 100;

  return (
    <>
      <Nav view={view} onNavigate={navigate} />

      <div className={'view' + (view === 'home' ? ' active' : '')}>
        {view === 'home' && <Home onNavigate={navigate} />}
      </div>

      <div className={'view workbench-page' + (view === 'workbench' ? ' active' : '')}>
        {view === 'workbench' && (
          <Workbench
            current={current}
            setCurrent={setCurrent}
            solved={solved}
            fails={fails}
            score={score}
            onSubmit={handleSubmit}
          />
        )}
      </div>

      <div className={'view' + (view === 'cases' ? ' active' : '')}>
        {view === 'cases' && <Cases solved={solved} onOpen={openStation} />}
      </div>

      <div className={'view' + (view === 'docs' ? ' active' : '')}>
        {view === 'docs' && <Docs active />}
      </div>

      <div id="redflash" ref={redRef} />
      <div id="greenflash" ref={greenRef} />
    </>
  );
}
