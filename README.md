# THE SENTINEL — Forensic Signal-Processing Lab

A gamified, browser-based lab that teaches **digital signal processing** through
scenario-driven play. Every filter is real mathematics — genuine spatial
convolution, an 8×8 block DCT, and a live Web-Audio biquad — and you are graded on
**honestly computed PSNR / SSIM** (or analyser-measured noise floor) against a
hidden ground truth. The metric is the judge; there is no scripted answer.

This is the full **React** application (Vite). It contains the landing page, the
documentation, and the fully playable Workbench — all in one app.

## Run it

```bash
npm install
npm run dev        # start the dev server (http://localhost:5173)
npm run build      # production build → dist/
npm run preview    # serve the production build
```

Requires Node 18+. Fonts (JetBrains Mono, Space Grotesk) and the Tabler icon set
load from CDNs declared in `index.html`, so the first load needs a connection.

## How to play

1. Open the app and click **Workbench** (or open a tile from **Case Files**).
2. Read the case warning and the diagnostic hint.
3. Click a **forensic macro** — the real DSP operator applies live and the
   PSNR / SSIM (or noise-cut) readout updates.
4. Fine-tune with the sliders to find the metric sweet spot.
5. For compression cases, the only filter that helps is **DEBLOCK** — generic
   blurring trades blocking for lost detail and *lowers* the score; tune the
   deblock strength to clear the gate.
6. When you clear the gate, press **SUBMIT ANALYSIS**. Pass → green flash and a
   restored case. Fall short → a red glitch-shake and a logged failure.

## Project layout

```
src/
  main.jsx                 React entry
  index.css                full design system (phosphor-green forensic terminal)
  App.jsx                  routing, global score, flash/shake overlays
  lib/
    dsp.js                 real DSP engine (convolution, median, DCT/JPEG, deblock, FFT, PSNR/SSIM)
    evidence.js            baked-in public-domain test images (data-URIs)
    stations.js            declarative case-file configs
  content/
    homeHtml.js            landing-page markup
    docsHtml.js            documentation article markup
  components/
    Nav.jsx                top nav + live UTC clock
    Home.jsx               landing page + live denoise demo
    Cases.jsx              case-file grid
    Docs.jsx               documentation + sticky-TOC scrollspy
    Workbench.jsx          header / sidebar / footer shell
    RightPanel.jsx         shared objective + live metrics + submit
    stations/
      ImageStation.jsx     spatial + compression filters (mean/gauss/median/gamma/deblock)
      AudioStation.jsx     live Web-Audio biquad
```

## Adding a station

Append one object to `src/lib/stations.js` — corruption spec, target metric,
gate, hint, and macro options. The Workbench builds the UI from the config.

## Evidence images

The four test images (cameraman, coins, moon, astronaut) are public-domain
classics, downscaled to 128×128 grayscale and embedded as data-URIs so there is
no cross-origin canvas tainting and no runtime network dependency.
