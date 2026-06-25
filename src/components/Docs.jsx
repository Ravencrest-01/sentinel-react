import { useEffect, useRef, useState } from 'react';
import DOCS_HTML from '../content/docsHtml.js';

const TOC = [
  ['d1', '01. Overview'],
  ['d2', '02. Design Philosophy'],
  ['d3', '03. How To Play'],
  ['d4', '04. Modules & Stations'],
  ['d5', '05. DSP — Spatial'],
  ['d6', '06. DSP — Compression'],
  ['d7', '07. DSP — Audio'],
  ['d8', '08. Quality Metrics'],
  ['d9', '09. Scoring'],
  ['d10', '10. Evidence Images'],
  ['d11', '11. Architecture'],
  ['d12', '12. Extending'],
  ['d13', '13. Roadmap'],
];

export default function Docs() {
  const articleRef = useRef(null);
  const [current, setCurrent] = useState('d1');

  useEffect(() => {
    const onScroll = () => {
      const heads = articleRef.current ? [...articleRef.current.querySelectorAll('h2')] : [];
      let cur = heads[0] && heads[0].id;
      for (const h of heads) if (h.getBoundingClientRect().top < 120) cur = h.id;
      if (cur) setCurrent(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="docs-layout">
      <aside className="docs-toc">
        <h4>SECTIONS</h4>
        {TOC.map(([id, label]) => (
          <a key={id} href={'#' + id} className={current === id ? 'current' : ''}>{label}</a>
        ))}
      </aside>
      <div className="docs-content" ref={articleRef} dangerouslySetInnerHTML={{ __html: DOCS_HTML }} />
    </div>
  );
}
