import { useEffect, useRef } from 'react';
import HOME_HTML from '../content/homeHtml.js';

// The home page is marketing content (the validated SENTINEL landing markup),
// rendered as-is. The only interactive parts are the data-route CTA buttons and
// the live denoise demo, both wired below against the mounted DOM.
export default function Home({ onNavigate }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    // ---- CTA routing (delegated) ----
    const onClick = (e) => {
      const el = e.target.closest('[data-route]');
      if (el) { e.preventDefault(); onNavigate(el.getAttribute('data-route')); }
    };
    root.addEventListener('click', onClick);

    // ---- live demo: real median vs mean on salt-and-pepper noise ----
    const DN = 96;
    const $ = (id) => root.querySelector('#' + id);
    const scene = () => {
      const a = new Float32Array(DN * DN);
      for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) {
        const dx = x - DN / 2, dy = y - DN / 2, r = Math.hypot(dx, dy);
        let v = 120 + 80 * Math.sin(r * 0.45) + (x / DN) * 30;
        if (Math.abs(dx) < 3 || Math.abs(dy) < 3) v = 235;
        a[y * DN + x] = Math.max(0, Math.min(255, v));
      }
      return a;
    };
    const refImg = scene();
    let cor = null;
    const sp = (s, p) => {
      const o = Float32Array.from(s);
      for (let i = 0; i < o.length; i++) { const r = Math.random(); if (r < p / 2) o[i] = 0; else if (r < p) o[i] = 255; }
      return o;
    };
    const box = (s, r) => {
      const w = 2 * r + 1, t = new Float32Array(DN * DN), o = new Float32Array(DN * DN);
      for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) { let q = 0; for (let k = -r; k <= r; k++) q += s[y * DN + Math.min(DN - 1, Math.max(0, x + k))]; t[y * DN + x] = q / w; }
      for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) { let q = 0; for (let k = -r; k <= r; k++) q += t[Math.min(DN - 1, Math.max(0, y + k)) * DN + x]; o[y * DN + x] = q / w; }
      return o;
    };
    const med = (s, r) => {
      const o = new Float32Array(DN * DN), b = new Float32Array((2 * r + 1) ** 2);
      for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) {
        let n = 0;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) b[n++] = s[Math.min(DN - 1, Math.max(0, y + dy)) * DN + Math.min(DN - 1, Math.max(0, x + dx))];
        const a = b.subarray(0, n).slice().sort((p, q) => p - q); o[y * DN + x] = a[n >> 1];
      }
      return o;
    };
    const dp = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; m += d * d; } m /= a.length; return m === 0 ? 99 : 10 * Math.log10(255 * 255 / m); };
    const paint = (id, l) => {
      const cv = $(id); if (!cv) return;
      const ctx = cv.getContext('2d'), img = ctx.createImageData(DN, DN), d = img.data;
      for (let i = 0; i < l.length; i++) { const v = l[i], p = i * 4; d[p] = v * 0.29; d[p + 1] = v * 0.94; d[p + 2] = v * 0.69; d[p + 3] = 255; }
      ctx.putImageData(img, 0, 0);
    };
    const setp = (o) => { const e = $('demoPsnr'); if (e) e.textContent = dp(o, refImg).toFixed(1) + ' dB'; };
    const reset = () => { cor = sp(refImg, 0.10); paint('demoIn', cor); paint('demoOut', cor); setp(cor); };
    const ap = (fn) => { if (!cor) reset(); const o = fn(cor, 1); paint('demoOut', o); setp(o); };

    const bNoise = $('demoNoise'), bMean = $('demoMean'), bMed = $('demoMedian');
    const hNoise = () => reset(), hMean = () => ap((s) => box(s, 1)), hMed = () => ap((s) => med(s, 1));
    bNoise && bNoise.addEventListener('click', hNoise);
    bMean && bMean.addEventListener('click', hMean);
    bMed && bMed.addEventListener('click', hMed);
    reset();

    return () => {
      root.removeEventListener('click', onClick);
      bNoise && bNoise.removeEventListener('click', hNoise);
      bMean && bMean.removeEventListener('click', hMean);
      bMed && bMed.removeEventListener('click', hMed);
    };
  }, [onNavigate]);

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: HOME_HTML }} />;
}
