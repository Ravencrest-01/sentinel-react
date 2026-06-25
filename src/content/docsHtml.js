export default `
<h1>THE SENTINEL</h1>
      <div class="meta-line">v1.0.0 · TECHNICAL DESIGN DOCUMENT · MULTIMEDIA SIGNAL PROCESSING · CLASSIFICATION: PUBLIC</div>

      <h2 id="d1">01 — Overview</h2>
      <p>The Sentinel is a browser-based, client-side <strong>forensic signal-processing lab</strong> that teaches digital signal processing through scenario-driven play. Each station presents a corrupted piece of "evidence" — an image or an audio intercept — and asks the analyst to restore it using mathematically faithful DSP operators.</p>
      <p>Its defining property is honesty: the Signal Integrity score is a true Peak Signal-to-Noise Ratio measured against a hidden ground-truth reference, and the compression module runs a real 8×8 block DCT, the same transform at the heart of JPEG. There is no scripted "correct answer" — only whether your restoration genuinely clears the metric gate.</p>
      <div class="callout"><i class="ti ti-info-circle"></i>This single file is the whole product: Overview, the playable Workbench, the Case Files, and these docs — no build step, no server.</div>

      <h2 id="d2">02 — Design Philosophy</h2>
      <h3>Mathematical honesty</h3>
      <p>Every indicator is derived from real math on real data. If a filter improves the image, the PSNR rises because the mean-squared error genuinely fell — not because a flag was flipped.</p>
      <h3>Learn by failing</h3>
      <p>The curriculum lives in the failure modes. Applying a linear low-pass to salt-and-pepper noise visibly smears the impulses while the metric stalls; switching to a median filter clears it. The contrast is the lesson.</p>
      <h3>Consequential feedback</h3>
      <p>Submitting an analysis that does not clear the gate triggers a full-screen red glitch-shake and increments a failure counter. Feedback is dramatic but non-destructive — progress is never wiped.</p>

      <h2 id="d3">03 — How To Play</h2>
      <ol>
        <li>Open <strong>Workbench</strong> (or pick a tile in <strong>Case Files</strong>).</li>
        <li>Study the corrupted evidence and the diagnostic hint.</li>
        <li><strong>Image stations:</strong> click a forensic macro to apply a real filter, then fine-tune its strength. <strong>Compression stations:</strong> choose the DEBLOCK macro and tune its strength to lift the block-quantized plate back over the gate. <strong>Audio stations:</strong> press ENGAGE, then click a filter macro and tune the notch frequency/Q.</li>
        <li>Watch the live integrity readout climb toward the gate.</li>
        <li>Press <strong>SUBMIT</strong>. Clear the gate and the case is restored; fall short and the deck shakes red.</li>
      </ol>

      <h2 id="d4">04 — Modules &amp; Stations</h2>
      <table>
        <thead><tr><th>Module</th><th>Station</th><th>Corruption</th><th>Gate</th></tr></thead>
        <tbody>
          <tr><td>Spatial</td><td>Sensor Grain</td><td>Gaussian σ=30</td><td>PSNR ≥ 24 dB</td></tr>
          <tr><td>Spatial</td><td>Impulse Strike</td><td>Salt-and-pepper 9%</td><td>PSNR ≥ 26 dB</td></tr>
          <tr><td>Spatial</td><td>Underexposed Plate</td><td>Gamma γ=2.2</td><td>PSNR ≥ 30 dB</td></tr>
          <tr><td>Compression</td><td>Block Quantization</td><td>JPEG DCT, Q=10</td><td>PSNR ≥ 26 dB</td></tr>
          <tr><td>Compression</td><td>Macroblock Collapse</td><td>JPEG DCT, Q=10</td><td>PSNR ≥ 24.2 dB</td></tr>
          <tr><td>Audio</td><td>Carrier Whine</td><td>880 Hz tone</td><td>Noise cut ≥ 86%</td></tr>
          <tr><td>Audio</td><td>High Interference</td><td>2.2 kHz tone</td><td>Noise cut ≥ 86%</td></tr>
        </tbody>
      </table>

      <h2 id="d5">05 — DSP Reference: Spatial Domain</h2>
      <p>Spatial operators run directly on luminance arrays extracted from the evidence canvas. A general separable convolution applies a 1D kernel horizontally then vertically with edge clamping:</p>
      <pre><code>out(x,y) = Σ_k Σ_j  K(j)·K(k) · clamp(in(x+j, y+k))</code></pre>
      <ul>
        <li><strong>Mean / Box</strong> — uniform kernel; cheap low-pass for zero-mean noise.</li>
        <li><strong>Gaussian</strong> — weighted low-pass; edge-aware smoothing, σ-controlled radius.</li>
        <li><strong>Median</strong> — non-linear rank-order filter; rejects impulse outliers while preserving edges.</li>
        <li><strong>Unsharp</strong> — <code>out = in + amount·(in − blur)</code>; high-boost sharpening.</li>
        <li><strong>Gamma / Contrast</strong> — point operations remapping the tone curve.</li>
      </ul>

      <h2 id="d6">06 — DSP Reference: Compression Domain</h2>
      <p>The compression module reproduces baseline JPEG. Each 8×8 tile is level-shifted, run through a real orthonormal 2D DCT, divided by a quality-scaled luminance quantization table, rounded, then dequantized and inverse-transformed. Low quality zeroes most AC coefficients, so tiles flatten toward their DC value and the block seams stair-step:</p>
      <pre><code>F   = DCT8( block − 128 )
F'  = round( F / Q(quality) ) · Q(quality)
out = IDCT8( F' ) + 128</code></pre>
      <p>You cannot un-round the quantizer, so this is an enhancement task, not exact inversion. The adaptive <strong>deblock</strong> filter low-passes only the pixels straddling the 8-grid seams — and only where the region is flat and the step looks like an artifact rather than a true edge. That removes the false steps while sparing real detail, which is why it is the single macro that raises PSNR; any whole-image blur trades blocking for lost sharpness and the meter falls.</p>
      <div class="callout"><i class="ti ti-circle-check"></i>Verified: the DCT forward→inverse round-trip returns a block to ~1e-13, and on Q=10 evidence the adaptive deblock is the only post-filter that lifts PSNR over the gate while every Gaussian/mean/median pass lowers it.</div>

      <h2 id="d7">07 — DSP Reference: Acoustic Domain</h2>
      <p>Audio stations build a live Web Audio graph. A synthesized drone (wanted signal) and an interference source are summed, passed through a tunable <code>BiquadFilterNode</code>, analysed, and routed to output:</p>
      <pre><code>[Drone Osc] ┐
            ├─→ [BiquadFilter] ─→ [Analyser] ─→ [Master] ─→ [Out]
[Noise Src] ┘</code></pre>
      <p>Selecting a macro retunes the filter on the running graph via <code>setTargetAtTime</code>, so the change is heard and seen immediately. Success is the real energy measured by the AnalyserNode at the interference bin — when the notch lands, that bin collapses.</p>

      <h2 id="d8">08 — Quality Metrics</h2>
      <h3>PSNR</h3>
      <pre><code>PSNR = 10 · log₁₀ ( 255² / MSE )</code></pre>
      <p>Above ~30 dB the difference from the reference is near-imperceptible; below ~20 dB degradation is severe.</p>
      <h3>SSIM</h3>
      <p>A windowed Structural Similarity index (8×8 blocks) supplements PSNR, capturing edge/structure fidelity that MSE misses — which is why over-blurring crashes SSIM even as PSNR nudges up.</p>

      <h2 id="d9">09 — Scoring</h2>
      <ul>
        <li>Clearing a station: <strong>+1000</strong>.</li>
        <li>A failed submit: <strong>−100</strong> and a logged failure; the deck shakes red.</li>
        <li>Score = <code>1000 × cleared − 100 × fails</code>. Progress is never wiped.</li>
      </ul>

      <h2 id="d10">10 — Evidence Images</h2>
      <p>Evidence frames are genuine public-domain test images, downscaled to 128×128 grayscale and embedded as data-URIs (no cross-origin canvas tainting, no runtime network dependency):</p>
      <table>
        <thead><tr><th>Image</th><th>Source</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td>Cameraman</td><td>Classic DSP test image (scikit-image)</td><td>Public domain</td></tr>
          <tr><td>Coins</td><td>scikit-image sample data</td><td>Public domain</td></tr>
          <tr><td>Moon</td><td>scikit-image sample data</td><td>Public domain</td></tr>
          <tr><td>Astronaut</td><td>NASA (Eileen Collins)</td><td>Public domain</td></tr>
        </tbody>
      </table>

      <h2 id="d11">11 — Architecture</h2>
      <p>Fully client-side. The image/compression engines operate on <code>Float32Array</code> luminance buffers and render via Canvas 2D; the audio engine uses the native Web Audio API. No build assets, no server, no WebGL requirement.</p>
      <pre><code>the-sentinel.html
 ├─ DSP core      (convolution, median, DCT/JPEG, FFT, metrics)
 ├─ Workbench     (per-module UI: image / freq / audio)
 ├─ Case Files    (station queue → loads workbench)
 └─ App shell     (routing, submit, shake, scoring)</code></pre>

      <h2 id="d12">12 — Extending</h2>
      <p>Stations are declarative — one config object adds a case:</p>
      <pre><code>{
  ev:"0431-X", title:"Compression Blocking",
  module:"SPATIAL DOMAIN", type:"image", img:"coins",
  corrupt:{ kind:"jpeg", quality:30 },
  metric:"psnr", goal:27, hint:"8×8 DCT blocking...",
  options:[ {key:"A",label:"DEBLOCK",f:"gauss",s:0.8}, ... ]
}</code></pre>

      <h2 id="d13">13 — Roadmap</h2>
      <table>
        <thead><tr><th>Phase</th><th>Scope</th><th>Target</th></tr></thead>
        <tbody>
          <tr><td>1.0 — Lab</td><td>3 modules · 7 stations · real engines</td><td>Current</td></tr>
          <tr><td>1.2 — DCT</td><td>JPEG-block module · adaptive deblock</td><td>Shipped</td></tr>
          <tr><td>1.4 — Restore</td><td>Wiener deconvolution · motion deblur</td><td>Stretch</td></tr>
          <tr><td>1.6 — STFT</td><td>Spectrogram audio denoising</td><td>Stretch</td></tr>
        </tbody>
      </table>
`;
