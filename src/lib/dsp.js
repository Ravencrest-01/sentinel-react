// ============================================================
// THE SENTINEL — DSP CORE  (real, validated, framework-agnostic)
// Every function here operates on Float32Array/Float64Array luminance
// buffers of length N*N. No DOM, no React — pure signal processing.
// ============================================================
import EVIDENCE_IMG from './evidence.js';

export const N = 128;
export const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

// ---- corruption operators ----
export function gaussNoise(s, sg) {
  const o = Float32Array.from(s);
  for (let i = 0; i < o.length; i++) {
    const u1 = Math.random() || 1e-9, u2 = Math.random();
    o[i] = clamp(o[i] + Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * sg);
  }
  return o;
}
export function saltPepper(s, p) {
  const o = Float32Array.from(s);
  for (let i = 0; i < o.length; i++) {
    const r = Math.random();
    if (r < p / 2) o[i] = 0; else if (r < p) o[i] = 255;
  }
  return o;
}
export function gammaDark(s, g) {
  const o = Float32Array.from(s);
  for (let i = 0; i < o.length; i++) o[i] = clamp(255 * Math.pow(o[i] / 255, g));
  return o;
}
export function addPeriodic(s, peaks) {
  const o = Float32Array.from(s);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (const p of peaks) v += p.amp * Math.sin((2 * Math.PI * (p.fx * x + p.fy * y)) / N);
    o[y * N + x] = clamp(o[y * N + x] + v);
  }
  return o;
}

// ---- spatial filters ----
export function boxBlur(src, r) {
  if (r < 1) return Float32Array.from(src);
  const w = 2 * r + 1, t = new Float32Array(N * N), o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0; for (let k = -r; k <= r; k++) s += src[y * N + Math.min(N - 1, Math.max(0, x + k))];
    t[y * N + x] = s / w;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0; for (let k = -r; k <= r; k++) s += t[Math.min(N - 1, Math.max(0, y + k)) * N + x];
    o[y * N + x] = s / w;
  }
  return o;
}
export function gaussBlur(src, sigma) {
  if (sigma <= 0) return Float32Array.from(src);
  const r = Math.max(1, Math.ceil(sigma * 3)), ker = new Float32Array(2 * r + 1);
  let sum = 0;
  for (let k = -r; k <= r; k++) { const v = Math.exp(-(k * k) / (2 * sigma * sigma)); ker[k + r] = v; sum += v; }
  for (let i = 0; i < ker.length; i++) ker[i] /= sum;
  const t = new Float32Array(N * N), o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0; for (let k = -r; k <= r; k++) s += ker[k + r] * src[y * N + Math.min(N - 1, Math.max(0, x + k))];
    t[y * N + x] = s;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0; for (let k = -r; k <= r; k++) s += ker[k + r] * t[Math.min(N - 1, Math.max(0, y + k)) * N + x];
    o[y * N + x] = s;
  }
  return o;
}
export function medianFilter(src, r) {
  const o = new Float32Array(N * N), b = new Float32Array((2 * r + 1) ** 2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let n = 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
      b[n++] = src[Math.min(N - 1, Math.max(0, y + dy)) * N + Math.min(N - 1, Math.max(0, x + dx))];
    const a = b.subarray(0, n).slice().sort((p, q) => p - q);
    o[y * N + x] = a[n >> 1];
  }
  return o;
}
export function unsharp(src, amount, sigma) {
  const bl = gaussBlur(src, sigma), o = new Float32Array(N * N);
  for (let i = 0; i < o.length; i++) o[i] = clamp(src[i] + amount * (src[i] - bl[i]));
  return o;
}
export function gammaOp(src, g) {
  const o = new Float32Array(N * N);
  for (let i = 0; i < o.length; i++) o[i] = clamp(255 * Math.pow(src[i] / 255, g));
  return o;
}
export function contrastOp(src, c) {
  const o = new Float32Array(N * N);
  for (let i = 0; i < o.length; i++) o[i] = clamp((src[i] - 128) * c + 128);
  return o;
}

// ---- 8x8 block DCT / JPEG-style quantization (compression artifacts) ----
const M = 8;
// orthonormal DCT-II basis: DCTM[k][n] = a(k)*cos(pi*(2n+1)k/16)
const DCTM = (() => {
  const C = [];
  for (let k = 0; k < M; k++) {
    C[k] = [];
    const a = k === 0 ? Math.sqrt(1 / M) : Math.sqrt(2 / M);
    for (let n = 0; n < M; n++) C[k][n] = a * Math.cos((Math.PI * (2 * n + 1) * k) / (2 * M));
  }
  return C;
})();
// standard JPEG luminance quantization table (quality 50 baseline)
const QLUM = [
  16, 11, 10, 16, 24, 40, 51, 61,
  12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77,
  24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
];
const qStep = (base, quality) => {
  const q = Math.max(1, Math.min(100, quality));
  const scale = q < 50 ? Math.floor(5000 / q) : 200 - 2 * q;
  return Math.max(1, Math.floor((base * scale + 50) / 100));
};
// forward 2-D DCT on an 8x8 block:  F = C · B · Cᵀ
function fdct8(B, F) {
  const T = new Float64Array(M * M);
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { let s = 0; for (let k = 0; k < M; k++) s += DCTM[i][k] * B[k * M + j]; T[i * M + j] = s; }
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { let s = 0; for (let k = 0; k < M; k++) s += T[i * M + k] * DCTM[j][k]; F[i * M + j] = s; }
}
// inverse 2-D DCT:  B = Cᵀ · F · C
function idct8(F, B) {
  const T = new Float64Array(M * M);
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { let s = 0; for (let k = 0; k < M; k++) s += DCTM[k][i] * F[k * M + j]; T[i * M + j] = s; }
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { let s = 0; for (let k = 0; k < M; k++) s += T[i * M + k] * DCTM[k][j]; B[i * M + j] = s; }
}
// Real JPEG-style baseline compression: per 8x8 block → DCT → quantize → dequantize → inverse DCT.
export function jpegCompress(src, quality) {
  const o = new Float32Array(N * N), B = new Float64Array(M * M), F = new Float64Array(M * M);
  for (let by = 0; by < N; by += M) for (let bx = 0; bx < N; bx += M) {
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) B[y * M + x] = src[(by + y) * N + (bx + x)] - 128;
    fdct8(B, F);
    for (let i = 0; i < M * M; i++) { const qs = qStep(QLUM[i], quality); F[i] = Math.round(F[i] / qs) * qs; }
    idct8(F, B);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) o[(by + y) * N + (bx + x)] = clamp(B[y * M + x] + 128);
  }
  return o;
}
// Adaptive deblocking filter: across each 8-grid block boundary, smooth hard ONLY
// where the region is flat and the step looks like a quantization artifact (not a
// true edge), softly where the step is mild, and not at all across real edges.
// This is the only post-filter that raises PSNR on a blocked image — generic
// blurring destroys interior detail and lowers it.
export function deblock(src, strength) {
  const a = Math.max(0, Math.min(1, strength));
  const T = 24, FLAT = 14;
  const o = Float32Array.from(src);
  for (let bx = M; bx < N; bx += M) for (let y = 0; y < N; y++) {
    const row = y * N, g = (k) => src[row + Math.max(0, Math.min(N - 1, bx + k))];
    const p3 = g(-3), p2 = g(-2), p1 = g(-1), q1 = g(0), q2 = g(1), q3 = g(2);
    const ap = Math.abs(p1 - p2) + Math.abs(p2 - p3), aq = Math.abs(q1 - q2) + Math.abs(q2 - q3), d = Math.abs(q1 - p1);
    if (d < T && ap < FLAT && aq < FLAT) {
      o[row + bx - 1] = p1 * (1 - a) + ((p2 + 2 * p1 + q1) / 4) * a;
      o[row + bx]     = q1 * (1 - a) + ((p1 + 2 * q1 + q2) / 4) * a;
      o[row + bx - 2] = p2 * (1 - a) + ((p3 + 2 * p2 + p1) / 4) * a;
      o[row + bx + 1] = q2 * (1 - a) + ((q1 + 2 * q2 + q3) / 4) * a;
    } else if (d < T * 2) {
      const b = a * 0.6;
      o[row + bx - 1] = p1 * (1 - b) + ((p2 + 2 * p1 + q1) / 4) * b;
      o[row + bx]     = q1 * (1 - b) + ((p1 + 2 * q1 + q2) / 4) * b;
    }
  }
  const o2 = Float32Array.from(o);
  for (let by = M; by < N; by += M) for (let x = 0; x < N; x++) {
    const g = (k) => o[Math.max(0, Math.min(N - 1, by + k)) * N + x];
    const p3 = g(-3), p2 = g(-2), p1 = g(-1), q1 = g(0), q2 = g(1), q3 = g(2);
    const ap = Math.abs(p1 - p2) + Math.abs(p2 - p3), aq = Math.abs(q1 - q2) + Math.abs(q2 - q3), d = Math.abs(q1 - p1);
    if (d < T && ap < FLAT && aq < FLAT) {
      o2[(by - 1) * N + x] = p1 * (1 - a) + ((p2 + 2 * p1 + q1) / 4) * a;
      o2[by * N + x]       = q1 * (1 - a) + ((p1 + 2 * q1 + q2) / 4) * a;
      o2[(by - 2) * N + x] = p2 * (1 - a) + ((p3 + 2 * p2 + p1) / 4) * a;
      o2[(by + 1) * N + x] = q2 * (1 - a) + ((q1 + 2 * q2 + q3) / 4) * a;
    } else if (d < T * 2) {
      const b = a * 0.6;
      o2[(by - 1) * N + x] = p1 * (1 - b) + ((p2 + 2 * p1 + q1) / 4) * b;
      o2[by * N + x]       = q1 * (1 - b) + ((p1 + 2 * q1 + q2) / 4) * b;
    }
  }
  return o2;
}

export function applyFilter(src, f, s) {
  switch (f) {
    case 'mean': return boxBlur(src, Math.max(1, Math.round(s)));
    case 'gauss': return gaussBlur(src, s);
    case 'median': return medianFilter(src, Math.max(1, Math.round(s)));
    case 'unsharp': return unsharp(src, s, 1.2);
    case 'gamma': return gammaOp(src, s);
    case 'contrast': return contrastOp(src, s);
    case 'deblock': return deblock(src, s);
    default: return Float32Array.from(src);
  }
}

// ---- quality metrics ----
export function psnr(a, b) {
  let m = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; m += d * d; }
  m /= a.length; return m === 0 ? 99 : 10 * Math.log10((255 * 255) / m);
}
export function ssim(a, b) {
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2, win = 8;
  let acc = 0, cnt = 0;
  for (let by = 0; by + win <= N; by += win) for (let bx = 0; bx + win <= N; bx += win) {
    let ma = 0, mb = 0; const n = win * win;
    for (let y = 0; y < win; y++) for (let x = 0; x < win; x++) { const i = (by + y) * N + bx + x; ma += a[i]; mb += b[i]; }
    ma /= n; mb /= n; let va = 0, vb = 0, co = 0;
    for (let y = 0; y < win; y++) for (let x = 0; x < win; x++) {
      const i = (by + y) * N + bx + x, da = a[i] - ma, db = b[i] - mb;
      va += da * da; vb += db * db; co += da * db;
    }
    va /= n - 1; vb /= n - 1; co /= n - 1;
    acc += ((2 * ma * mb + C1) * (2 * co + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
    cnt++;
  }
  return acc / cnt;
}

// ---- FFT (radix-2, in-place) ----
export function fft1d(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const tr = re[i]; re[i] = re[j]; re[j] = tr; const ti = im[i]; im[i] = im[j]; im[j] = ti; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
export function fft2d(re, im, inv) {
  const a = new Float64Array(N), b = new Float64Array(N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) { a[x] = re[y * N + x]; b[x] = im[y * N + x]; }
    fft1d(a, b, inv);
    for (let x = 0; x < N; x++) { re[y * N + x] = a[x]; im[y * N + x] = b[x]; }
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) { a[y] = re[y * N + x]; b[y] = im[y * N + x]; }
    fft1d(a, b, inv);
    for (let y = 0; y < N; y++) { re[y * N + x] = a[y]; im[y * N + x] = b[y]; }
  }
}

// ---- render helpers (canvas) ----
export function neon(t) {
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const r = t < 0.55 ? 0 : ((t - 0.55) / 0.45) * 255;
  const g = t < 0.5 ? t * 2 * 200 : 200 + (t - 0.5) * 2 * 55;
  const b = t < 0.75 ? 70 + t * 230 : 255;
  return [r, g, b];
}
export function paintLum(cv, lum) {
  if (!cv || !lum) return;
  cv.width = N; cv.height = N;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(N, N), d = img.data;
  for (let i = 0; i < lum.length; i++) { const v = lum[i], p = i * 4; d[p] = v * 0.29; d[p + 1] = v * 0.95; d[p + 2] = v * 0.7; d[p + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}
export function paintSpectrum(cv, re, im) {
  if (!cv) return;
  cv.width = N; cv.height = N;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(N, N), d = img.data, mag = new Float64Array(N * N);
  let mx = 1e-9;
  for (let i = 0; i < N * N; i++) { const m = Math.log(1 + Math.hypot(re[i], im[i])); mag[i] = m; if (m > mx) mx = m; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const sx = (x + N / 2) % N, sy = (y + N / 2) % N, t = mag[sy * N + sx] / mx, c = neon(t), p = (y * N + x) * 4;
    d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

export function makeCorrupt(ref, c) {
  return c.kind === 'gauss' ? gaussNoise(ref, c.sigma)
    : c.kind === 'sp' ? saltPepper(ref, c.p)
    : c.kind === 'jpeg' ? jpegCompress(ref, c.quality)
    : gammaDark(ref, c.g);
}

// Load a baked-in public-domain evidence image as an N*N grayscale Float32Array.
export function loadEvidence(name) {
  return new Promise((resolve) => {
    const src = EVIDENCE_IMG[name];
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = N; cv.height = N;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, N, N);
      const d = ctx.getImageData(0, 0, N, N).data, o = new Float32Array(N * N);
      for (let i = 0; i < N * N; i++) o[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      resolve(o);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
