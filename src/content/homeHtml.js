export default `
<section class="hero">
    <div class="hero-grid-bg"></div>
    <div class="hero-classification">
      <span>BUILD / v1.0.0</span>
      <div class="classification-stripe"></div>
      <div class="classification-badge">⚠ EVIDENCE RESTORATION</div>
      <div class="classification-stripe"></div>
      <span>MODE::128² · REAL DCT</span>
    </div>
    <h1 class="hero-title">DIGITAL<br><span class="accent">SIGNAL</span><br><span class="glitch" data-text="FORENSICS.">FORENSICS.</span></h1>
    <p class="hero-subtitle">
      <span class="hl">THE SENTINEL</span> is a playable forensic signal-processing lab. Every filter is <span class="hl">real mathematics</span> —
      genuine convolution, a real 8×8 block DCT, a live Web-Audio biquad — and you are graded on
      <span class="em">honestly-computed PSNR &amp; SSIM</span> against a hidden ground truth. Restore corrupted
      evidence across the spatial, compression, and acoustic domains. The metric is the judge, not a scripted answer.
    </p>
    <div class="hero-actions">
      <button class="btn primary" data-route="workbench"><i class="ti ti-player-play"></i> ENTER WORKBENCH</button>
      <button class="btn" data-route="cases"><i class="ti ti-folder"></i> BROWSE CASE FILES</button>
      <button class="btn" data-route="docs"><i class="ti ti-book"></i> READ DOCUMENTATION</button>
    </div>
    <div class="hero-metrics">
      <div class="metric-cell"><div class="metric-label">Modules</div><div class="metric-value">3<span class="sub">domains</span></div></div>
      <div class="metric-cell"><div class="metric-label">Stations</div><div class="metric-value">7<span class="sub">cases</span></div></div>
      <div class="metric-cell"><div class="metric-label">Transform</div><div class="metric-value">128²<span class="sub">8×8 block DCT</span></div></div>
      <div class="metric-cell"><div class="metric-label">Grading</div><div class="metric-value">PSNR<span class="sub">/ SSIM · live</span></div></div>
    </div>
  </section>

  <section class="section">
    <div class="section-header">
      <div class="section-tag">CORE PRINCIPLES</div>
      <h2 class="section-title">A lab, not a simulation.</h2>
      <p class="section-desc">Nothing on screen is faked. Every restoration runs the operation it claims to, on real pixel and sample data, and the score moves only because the math moved.</p>
    </div>
    <div class="features-grid">
      <div class="feature-card"><div class="corner"></div><div class="num">01</div><i class="ti ti-math-function icon"></i><h3>Mathematical Honesty</h3><p>Separable convolution, order-statistic median, gamma point-ops, an 8×8 block DCT and a Web-Audio biquad — all computed live. PSNR and SSIM are measured against a hidden reference frame.</p></div>
      <div class="feature-card"><div class="corner"></div><div class="num">02</div><i class="ti ti-grid-dots icon"></i><h3>Compression Forensics</h3><p>JPEG quantizes the 8×8 DCT blocks until the seams stair-step. An adaptive deblock smooths the false block edges while sparing true detail — the one filter that raises PSNR where any blur lowers it.</p></div>
      <div class="feature-card"><div class="corner"></div><div class="num">03</div><i class="ti ti-wave-sine icon"></i><h3>Live Acoustic Lab</h3><p>A running Web-Audio graph. Click a macro and a real biquad notch retunes on the live signal; the analyser measures the true energy at the interference bin and reports your noise floor.</p></div>
      <div class="feature-card"><div class="corner"></div><div class="num">04</div><i class="ti ti-alert-triangle icon"></i><h3>Consequential Feedback</h3><p>Submitting below the gate throws a full-screen red glitch-shake and logs the failure. The gates are honest thresholds — you cannot bluff a passing PSNR.</p></div>
    </div>
  </section>

  <section class="section loop-section" id="proof">
    <div class="loop-grid">
      <div class="loop-text">
        <h4>// THE GAME LOOP</h4>
        <h2>Pick the right operator, or watch the metric refuse you.</h2>
        <p>Each station hands you a corrupted evidence frame and a bank of forensic macros. Selecting one applies the real DSP operator instantly; the live PSNR/SSIM tells you whether it actually helped. When confident, you <strong style="color:var(--acc-green)">SUBMIT</strong> — and the honestly-computed metric decides if the case is restored.</p>
        <p>The lesson is in the failure modes: a linear blur smears salt-and-pepper instead of removing it; a sharpen kernel amplifies Gaussian grain. The table is the curriculum.</p>
        <table class="loop-table">
          <thead><tr><th>Corruption</th><th>Correct Operator</th></tr></thead>
          <tbody>
            <tr><td>Gaussian sensor grain</td><td>Mean / Gaussian low-pass</td></tr>
            <tr><td>Salt-and-pepper impulses</td><td>Median (order statistic)</td></tr>
            <tr><td>JPEG block quantization</td><td>Adaptive deblock filter</td></tr>
            <tr><td>Gamma-darkened plate</td><td>Inverse gamma point-op</td></tr>
            <tr><td>Tonal carrier / hum</td><td>Web-Audio biquad notch</td></tr>
          </tbody>
        </table>
      </div>
      <div class="demo-visual">
        <div style="font-size:9px;letter-spacing:2px;color:var(--text-dim)">LIVE PROOF // REAL MEDIAN FILTER · 96×96</div>
        <div class="demo-row">
          <div><canvas id="demoIn" class="demo-cv" width="96" height="96"></canvas><div class="demo-cap">Corrupted</div></div>
          <div><canvas id="demoOut" class="demo-cv" width="96" height="96"></canvas><div class="demo-cap">Restored</div></div>
        </div>
        <div class="demo-controls">
          <button class="demo-btn danger" id="demoNoise"><i class="ti ti-grain"></i> RE-CORRUPT</button>
          <button class="demo-btn" id="demoMean">MEAN BLUR</button>
          <button class="demo-btn" id="demoMedian">MEDIAN 3×3</button>
        </div>
        <div class="demo-readout"><span>PSNR vs GROUND TRUTH</span><span><b id="demoPsnr">— dB</b></span></div>
        <div style="font-size:9px;color:var(--text-dim);line-height:1.6">Watch median beat mean on impulse noise — the exact lesson station 0422 teaches. This runs the same code as the Workbench.</div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="section-header">
      <div class="section-tag">UNDER THE HOOD</div>
      <h2 class="section-title">Three honest engines.</h2>
      <p class="section-desc">Pure client-side. No server, no WebGL dependency, no faked numbers — just typed arrays, the Web Audio API, and a hand-rolled DCT/FFT verified to round-trip at machine precision.</p>
    </div>
    <div class="tech-stack">
      <div class="tech-col"><h4><i class="ti ti-photo"></i> IMAGE ENGINE</h4><ul>
        <li>Separable mean blur <span class="tag">O(n·r)</span></li><li>Gaussian convolution <span class="tag">σ kernel</span></li>
        <li>Median filter <span class="tag">non-linear</span></li><li>Unsharp mask <span class="tag">high-boost</span></li>
        <li>Gamma / contrast <span class="tag">point-op</span></li></ul></div>
      <div class="tech-col"><h4><i class="ti ti-grid-4x4"></i> COMPRESSION ENGINE</h4><ul>
        <li>8×8 block DCT <span class="tag">orthonormal</span></li><li>JPEG quant table <span class="tag">luma</span></li>
        <li>Quality scaling <span class="tag">Q=1..100</span></li><li>Adaptive deblock <span class="tag">edge-safe</span></li>
        <li>Inverse reconstruction <span class="tag">live</span></li></ul></div>
      <div class="tech-col"><h4><i class="ti ti-music"></i> AUDIO ENGINE</h4><ul>
        <li>Oscillator + Noise <span class="tag">sources</span></li><li>BiquadFilterNode <span class="tag">notch/LP/HP</span></li>
        <li>AnalyserNode FFT <span class="tag">2048</span></li><li>Live param ramps <span class="tag">setTarget</span></li>
        <li>Measured noise floor <span class="tag">real</span></li></ul></div>
    </div>
  </section>
`;
