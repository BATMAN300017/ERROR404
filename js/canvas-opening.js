/**
 * canvas-opening.js
 * Renders the animated opening scene on a <canvas>:
 *   – Layered ocean (deep dark waves)
 *   – Rocky shoreline silhouette
 *   – Lighthouse tower silhouette
 *   – Rotating beam (cold blue)
 *   – Layered storm clouds
 *   – Fog wisps drifting across
 *   – Stars barely visible through haze
 */

(function () {
  'use strict';

  const canvas = document.getElementById('openingCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let _stopped = false;

  // ── Palette
  const C = {
    navy:   '#080D14',
    ocean:  '#101C2B',
    storm:  '#697783',
    fog:    '#B8C1C8',
    cold:   '#9BC8E8',
    ivory:  '#E5DFD2',
  };

  // ── Resize handling
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth || 800;
    H = canvas.clientHeight || window.innerHeight || 600;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ── Sky gradient
  function drawSky() {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    sky.addColorStop(0,    '#050810');
    sky.addColorStop(0.35, '#080D14');
    sky.addColorStop(0.65, '#0D1A28');
    sky.addColorStop(1,    '#101C2B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.72);
  }

  // ── Faint stars
  const stars = Array.from({ length: 60 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.5,
    r: Math.random() * .8 + .2,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * .4 + .2,
  }));

  function drawStars() {
    stars.forEach(s => {
      const twinkle = .15 + .12 * Math.sin(t * s.speed + s.phase);
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(229,223,210,${twinkle})`;
      ctx.fill();
    });
  }

  // ── Clouds
  const cloudLayers = [
    { y: .08, speed: .00005, opacity: .55, scale: 1.4 },
    { y: .15, speed: .00009, opacity: .45, scale: 1.1 },
    { y: .22, speed: .00013, opacity: .35, scale: .9  },
    { y: .30, speed: .00006, opacity: .25, scale: 1.6 },
  ];

  function drawCloudLayer(layer) {
    const baseY = layer.y * H;
    const offset = (t * layer.speed * W) % (W * 2);

    ctx.save();
    ctx.globalAlpha = layer.opacity;

    for (let pass = -1; pass <= 1; pass++) {
      const ox = pass * W * 2 - offset;
      _drawCloudShape(ox + W * .05, baseY, layer.scale * 220, layer.scale * 70);
      _drawCloudShape(ox + W * .35, baseY + H * .02, layer.scale * 180, layer.scale * 60);
      _drawCloudShape(ox + W * .6,  baseY - H * .01, layer.scale * 260, layer.scale * 80);
      _drawCloudShape(ox + W * .85, baseY + H * .015, layer.scale * 150, layer.scale * 55);
    }

    ctx.restore();
  }

  function _drawCloudShape(cx, cy, rw, rh) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rw);
    g.addColorStop(0,   'rgba(105,119,131,.65)');
    g.addColorStop(.5,  'rgba(60,75,88,.4)');
    g.addColorStop(1,   'rgba(8,13,20,0)');
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  // ── Lighthouse beam
  let beamAngle = -Math.PI / 2; // starts pointing up

  function drawBeam() {
    beamAngle += 0.004; // slow clockwise rotation
    const lhX = W * 0.5;
    const lhY = H * 0.38; // top of lighthouse (approximate)

    const beamLen = W * 1.4;
    const spread  = 0.045; // radians half-width

    // Two-sided beam
    for (const side of [-1, 1]) {
      const angle1 = beamAngle + side * spread;
      const angle2 = beamAngle + side * spread * .1;

      const x1 = lhX + Math.cos(angle1) * beamLen;
      const y1 = lhY + Math.sin(angle1) * beamLen;
      const x2 = lhX + Math.cos(angle2) * beamLen;
      const y2 = lhY + Math.sin(angle2) * beamLen;

      const g = ctx.createLinearGradient(lhX, lhY, (x1 + x2) / 2, (y1 + y2) / 2);
      g.addColorStop(0,   'rgba(155,200,232,.22)');
      g.addColorStop(.3,  'rgba(155,200,232,.10)');
      g.addColorStop(1,   'rgba(155,200,232,0)');

      ctx.beginPath();
      ctx.moveTo(lhX, lhY);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    }

    // Central bright line
    const cx = lhX + Math.cos(beamAngle) * beamLen * .7;
    const cy = lhY + Math.sin(beamAngle) * beamLen * .7;
    const lineG = ctx.createLinearGradient(lhX, lhY, cx, cy);
    lineG.addColorStop(0,   'rgba(155,200,232,.5)');
    lineG.addColorStop(.5,  'rgba(155,200,232,.2)');
    lineG.addColorStop(1,   'rgba(155,200,232,0)');
    ctx.beginPath();
    ctx.moveTo(lhX, lhY);
    ctx.lineTo(cx, cy);
    ctx.strokeStyle = lineG;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Lens glow
    ctx.beginPath();
    ctx.arc(lhX, lhY, 10, 0, Math.PI * 2);
    const lensG = ctx.createRadialGradient(lhX, lhY, 0, lhX, lhY, 10);
    lensG.addColorStop(0,   'rgba(229,223,210,.9)');
    lensG.addColorStop(.5,  'rgba(155,200,232,.4)');
    lensG.addColorStop(1,   'rgba(155,200,232,0)');
    ctx.fillStyle = lensG;
    ctx.fill();
  }

  // ── Lighthouse silhouette
  function drawLighthouse() {
    const lhX = W * 0.5;
    const groundY = H * 0.72; // horizon

    // Tower body — narrows towards top (with mobile minimums)
    const baseW  = Math.max(W * 0.028, 16);
    const topW   = Math.max(W * 0.016, 9);
    const towerH = Math.max(H * 0.34, 150);
    const topY   = groundY - towerH;

    const gradient = ctx.createLinearGradient(lhX - baseW, topY, lhX + baseW, topY);
    gradient.addColorStop(0,   '#050810');
    gradient.addColorStop(.5,  '#0a1220');
    gradient.addColorStop(1,   '#050810');

    ctx.beginPath();
    ctx.moveTo(lhX - baseW, groundY);
    ctx.lineTo(lhX - topW,  topY);
    ctx.lineTo(lhX + topW,  topY);
    ctx.lineTo(lhX + baseW, groundY);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Horizontal stripe bands (lighthouse marking)
    const stripes = 4;
    for (let i = 1; i < stripes; i++) {
      const fy = topY + (towerH * i) / stripes;
      const fw = topW + (baseW - topW) * (i / stripes);
      ctx.beginPath();
      ctx.rect(lhX - fw, fy - 2, fw * 2, 4);
      ctx.fillStyle = 'rgba(8,13,20,.7)';
      ctx.fill();
    }

    // Lantern room (wider cap at top)
    const capH = H * 0.028;
    const capW = topW * 1.6;
    ctx.beginPath();
    ctx.rect(lhX - capW, topY - capH, capW * 2, capH);
    ctx.fillStyle = '#080D14';
    ctx.fill();

    // Cap roof (small triangle)
    ctx.beginPath();
    ctx.moveTo(lhX - capW * .8, topY - capH);
    ctx.lineTo(lhX, topY - capH - H * 0.022);
    ctx.lineTo(lhX + capW * .8, topY - capH);
    ctx.closePath();
    ctx.fillStyle = '#050810';
    ctx.fill();

    // Windows (faint warm glow)
    for (let i = 0; i < 3; i++) {
      const wy = topY + towerH * (.15 + i * .22);
      const ww = topW * .5 * (1 - i * .05);
      ctx.beginPath();
      ctx.rect(lhX - ww / 2, wy, ww, ww * 1.4);
      const wg = ctx.createRadialGradient(lhX, wy + ww * .7, 0, lhX, wy + ww * .7, ww * 1.5);
      wg.addColorStop(0,   'rgba(229,223,210,.18)');
      wg.addColorStop(1,   'rgba(229,223,210,0)');
      ctx.fillStyle = wg;
      ctx.fill();
    }
  }

  // ── Ocean
  const waveSeeds = Array.from({ length: 8 }, (_, i) => ({
    ampFrac: .008 + i * .002,
    freq:    .003 + i * .0008,
    speed:   .0004 + i * .00015,
    phase:   Math.random() * Math.PI * 2,
    y:       .72 + i * .035,
    alpha:   .15 + i * .06,
  }));

  function drawOcean() {
    const horizonY = H * 0.72;

    // Base ocean fill
    const og = ctx.createLinearGradient(0, horizonY, 0, H);
    og.addColorStop(0,   '#101C2B');
    og.addColorStop(.4,  '#0D1824');
    og.addColorStop(1,   '#080D14');
    ctx.fillStyle = og;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // Wave layers
    waveSeeds.forEach(ws => {
      const baseY = ws.y * H;
      const amp = ws.ampFrac * H;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= W; x += 4) {
        const y = baseY
          + Math.sin(x * ws.freq + t * ws.speed + ws.phase) * amp
          + Math.sin(x * ws.freq * 1.7 + t * ws.speed * .6 + ws.phase * 1.3) * amp * .4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();

      const wg = ctx.createLinearGradient(0, Math.max(0, baseY - amp), 0, baseY + amp * 2);
      wg.addColorStop(0,   `rgba(155,200,232,${ws.alpha * .3})`);
      wg.addColorStop(.5,  `rgba(16,28,43,${ws.alpha})`);
      wg.addColorStop(1,   `rgba(8,13,20,${ws.alpha * 1.2})`);
      ctx.fillStyle = wg;
      ctx.fill();
    });

    // Specular shimmer strips (lighthouse reflection)
    const shimmerX = W * 0.5;
    for (let i = 0; i < 6; i++) {
      const sy = horizonY + H * (.05 + i * .06) + Math.sin(t * .0012 + i) * H * .012;
      const sw = Math.max(4, (6 - i) * 12 + Math.sin(t * .0008 + i * 1.5) * 20);
      const sg = ctx.createLinearGradient(shimmerX - sw, sy, shimmerX + sw, sy + 4);
      sg.addColorStop(0,   'rgba(155,200,232,0)');
      sg.addColorStop(.5,  `rgba(155,200,232,${Math.max(0, .07 - i * .009)})`);
      sg.addColorStop(1,   'rgba(155,200,232,0)');
      ctx.beginPath();
      ctx.rect(shimmerX - sw, sy, sw * 2, 3);
      ctx.fillStyle = sg;
      ctx.fill();
    }
  }

  // ── Rocky shore
  function drawRocks() {
    const hy = H * 0.72;
    const rockPoints = [
      [0, hy + H*.04], [.05, hy + H*.02], [.1, hy - H*.015],
      [.14, hy + H*.005], [.18, hy - H*.02], [.22, hy + H*.01],
      [.27, hy - H*.01], [.32, hy + H*.025], [.36, hy],
      [.4,  hy + H*.015], [.44, hy - H*.005], [.46, hy + H*.03],
      // right side (symmetric with variation)
      [.54, hy + H*.03], [.56, hy - H*.005], [.6, hy + H*.015],
      [.64, hy], [.68, hy + H*.025], [.73, hy - H*.01],
      [.78, hy + H*.01], [.82, hy - H*.02], [.86, hy + H*.005],
      [.9,  hy - H*.015], [.95, hy + H*.02], [1.0, hy + H*.04],
    ];

    ctx.beginPath();
    ctx.moveTo(0, H);
    rockPoints.forEach(([rx, ry]) => ctx.lineTo(rx * W, ry));
    ctx.lineTo(W, H);
    ctx.closePath();

    const rg = ctx.createLinearGradient(0, hy - H*.03, 0, hy + H*.04);
    rg.addColorStop(0,   '#1A2434');
    rg.addColorStop(.5,  '#141E2C');
    rg.addColorStop(1,   '#0D1824');
    ctx.fillStyle = rg;
    ctx.fill();

    // Wet rock sheen
    for (let i = 0; i < 8; i++) {
      const rx = (.08 + i * .12) * W;
      const ry = hy - H * .005 + (i % 3 === 0 ? -H * .012 : H * .005);
      const rw = W * (.02 + Math.random() * .015);
      const rh = H * .004;
      const sg = ctx.createRadialGradient(rx, ry, 0, rx, ry, rw);
      sg.addColorStop(0,   'rgba(155,200,232,.12)');
      sg.addColorStop(1,   'rgba(155,200,232,0)');
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
      ctx.fillStyle = sg;
      ctx.fill();
    }
  }

  // ── Fog wisps
  const fogs = Array.from({ length: 5 }, (_, i) => ({
    x:     Math.random(),
    y:     .5 + Math.random() * .3,
    w:     .3 + Math.random() * .5,
    h:     .06 + Math.random() * .08,
    speed: (.00005 + Math.random() * .00007) * (Math.random() < .5 ? 1 : -1),
    alpha: .05 + Math.random() * .07,
  }));

  function drawFog() {
    fogs.forEach(f => {
      f.x += f.speed;
      if (f.x > 1.5)  f.x = -.5;
      if (f.x < -.5) f.x = 1.5;

      const cx = f.x * W;
      const cy = f.y * H;
      const rw = f.w * W;
      const rh = f.h * H;

      const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rw);
      fg.addColorStop(0,   `rgba(184,193,200,${f.alpha})`);
      fg.addColorStop(.6,  `rgba(184,193,200,${f.alpha * .4})`);
      fg.addColorStop(1,   'rgba(184,193,200,0)');

      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      ctx.fillStyle = fg;
      ctx.fill();
    });
  }

  // ── Horizon haze
  function drawHorizonHaze() {
    const hy = H * 0.72;
    const hg = ctx.createLinearGradient(0, hy - H * .08, 0, hy + H * .04);
    hg.addColorStop(0,   'rgba(184,193,200,0)');
    hg.addColorStop(.4,  'rgba(105,119,131,.12)');
    hg.addColorStop(.7,  'rgba(16,28,43,.4)');
    hg.addColorStop(1,   'rgba(16,28,43,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, hy - H * .08, W, H * .12);
  }

  // ── Main render loop
  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    drawSky();
    drawStars();
    cloudLayers.forEach(drawCloudLayer);
    drawBeam();
    drawOcean();
    drawRocks();
    drawLighthouse();
    drawFog();
    drawHorizonHaze();

    raf = requestAnimationFrame(render);
  }

  // ── Init
  function init() {
    _stopped = false;
    resize();
    render();
  }

  function stop() {
    _stopped = true;
    if (raf) cancelAnimationFrame(raf);
  }

  window.addEventListener('resize', () => {
    resize();
  });

  // Start when DOM is ready (called from app.js)
  window.OpeningCanvas = { init, stop };
})();
