// ============================================================
// THE SENTINEL — STATION CONFIG
// Declarative case files. Add a station by appending one object.
// ============================================================
export const STATIONS = [
  {
    ev: '0421-G', module: 'SPATIAL DOMAIN', mod: 'image', type: 'image', title: 'Sensor Grain',
    img: 'cameraman', corrupt: { kind: 'gauss', sigma: 30 }, metric: 'psnr', goal: 24,
    hint: 'Zero-mean Gaussian sensor grain. A linear low-pass (MEAN/GAUSSIAN) averages independent noise toward zero. Over-blurring crashes SSIM.',
    options: [
      { key: 'A', label: 'MEAN r2', f: 'mean', s: 2 },
      { key: 'B', label: 'GAUSS σ1.2', f: 'gauss', s: 1.2 },
      { key: 'C', label: 'MEDIAN r1', f: 'median', s: 1 },
      { key: 'D', label: 'UNSHARP+1', f: 'unsharp', s: 1 },
    ],
  },
  {
    ev: '0422-S', module: 'SPATIAL DOMAIN', mod: 'image', type: 'image', title: 'Impulse Strike',
    img: 'coins', corrupt: { kind: 'sp', p: 0.09 }, metric: 'psnr', goal: 26,
    hint: 'Salt-and-pepper impulses. Linear blur only smears the spikes — a MEDIAN rejects outliers while keeping edges. Try Gaussian first to watch it fail.',
    options: [
      { key: 'A', label: 'MEAN r2', f: 'mean', s: 2 },
      { key: 'B', label: 'GAUSS σ1.2', f: 'gauss', s: 1.2 },
      { key: 'C', label: 'MEDIAN r1', f: 'median', s: 1 },
      { key: 'D', label: 'UNSHARP+1', f: 'unsharp', s: 1 },
    ],
  },
  {
    ev: '0423-P', module: 'SPATIAL DOMAIN', mod: 'image', type: 'image', title: 'Underexposed Plate',
    img: 'moon', corrupt: { kind: 'gammaDark', g: 2.2 }, metric: 'psnr', goal: 30,
    hint: 'No noise — the plate was gamma-darkened. A point operation, inverse GAMMA (γ<1), remaps the tone curve back to the reference. Blur cannot fix a tonal warp.',
    options: [
      { key: 'A', label: 'GAMMA 0.45', f: 'gamma', s: 0.45 },
      { key: 'B', label: 'CONTR 1.6', f: 'contrast', s: 1.6 },
      { key: 'C', label: 'GAUSS σ1', f: 'gauss', s: 1 },
      { key: 'D', label: 'MEAN r2', f: 'mean', s: 2 },
    ],
  },
  {
    ev: '0424-C', module: 'COMPRESSION DOMAIN', mod: 'image', type: 'image', title: 'Block Quantization',
    img: 'cameraman', corrupt: { kind: 'jpeg', quality: 10 }, metric: 'psnr', goal: 26,
    hint: 'JPEG quantized the 8×8 DCT blocks until the boundaries stair-stepped. Generic blur (MEAN/GAUSS/MEDIAN) only trades blocking for lost detail — PSNR drops. A boundary-aware DEBLOCK smooths the false steps while sparing real edges; it is the only macro that lifts the meter. Fine-tune its strength.',
    options: [
      { key: 'A', label: 'DEBLOCK 0.85', f: 'deblock', s: 0.85 },
      { key: 'B', label: 'GAUSS σ0.8', f: 'gauss', s: 0.8 },
      { key: 'C', label: 'MEDIAN r1', f: 'median', s: 1 },
      { key: 'D', label: 'MEAN r1', f: 'mean', s: 1 },
    ],
  },
  {
    ev: '0425-C', module: 'COMPRESSION DOMAIN', mod: 'image', type: 'image', title: 'Macroblock Collapse',
    img: 'astronaut', corrupt: { kind: 'jpeg', quality: 10 }, metric: 'psnr', goal: 24.2,
    hint: 'Heavier bit-starvation: most AC coefficients were zeroed, so each 8×8 tile flattened toward its DC value and the seams are blunt. Reach for DEBLOCK again — push the strength until the seams melt without smearing the suit. Any whole-image blur will sink the score.',
    options: [
      { key: 'A', label: 'DEBLOCK 0.85', f: 'deblock', s: 0.85 },
      { key: 'B', label: 'GAUSS σ0.8', f: 'gauss', s: 0.8 },
      { key: 'C', label: 'MEDIAN r1', f: 'median', s: 1 },
      { key: 'D', label: 'MEAN r1', f: 'mean', s: 1 },
    ],
  },
  {
    ev: '0426-A', module: 'SPECTRAL AUDIO', mod: 'audio', type: 'audio', title: 'Carrier Whine',
    target: 880, drone: 220, metric: 'floor', goal: 86,
    hint: 'An 880 Hz tone masks the intercept. Click the macro that drops a real biquad NOTCH on the spike — you will hear and see it collapse on the live analyser. Fine-tune frequency/Q.',
    options: [
      { key: 'A', label: 'NOTCH 880', type: 'notch', freq: 880, Q: 12 },
      { key: 'B', label: 'NOTCH 440', type: 'notch', freq: 440, Q: 10 },
      { key: 'C', label: 'LOW-PASS 1k', type: 'lowpass', freq: 1000, Q: 1 },
      { key: 'D', label: 'HIGH-P 1.5k', type: 'highpass', freq: 1500, Q: 1 },
    ],
  },
  {
    ev: '0427-A', module: 'SPECTRAL AUDIO', mod: 'audio', type: 'audio', title: 'High Interference',
    target: 2200, drone: 330, metric: 'floor', goal: 86,
    hint: 'Higher carrier at 2.2 kHz over a 330 Hz drone. Park the notch on the spike — a LOW-PASS below it can also work; the meter is the judge.',
    options: [
      { key: 'A', label: 'NOTCH 1.1k', type: 'notch', freq: 1100, Q: 10 },
      { key: 'B', label: 'NOTCH 2.2k', type: 'notch', freq: 2200, Q: 14 },
      { key: 'C', label: 'LOW-P 1.5k', type: 'lowpass', freq: 1500, Q: 1 },
      { key: 'D', label: 'BAND 330', type: 'bandpass', freq: 330, Q: 4 },
    ],
  },
];
