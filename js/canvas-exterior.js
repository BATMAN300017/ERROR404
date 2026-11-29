/**
 * canvas-exterior.js
 * Renders the exterior scene canvas — a closer view of the lighthouse.
 * Camera effect: lighthouse appears bigger / closer after transition.
 */

(function () {
  'use strict';

  const canvas = document.getElementById('exteriorCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let zoom = 1; // animated zoom on scene entry

  const C = {
    navy:  '#080D14',
    ocean: '#101C2B',
    storm: '#697783',
    fog:   '#B8C1C8',
    cold:  '#9BC8E8',
    ivory: '#E5DFD2',
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ── Sky
  function drawSky() {
    const sg = ctx.createLinearGradient(0, 0, 0, H * .68);
    sg.addColorStop(0,    '#030508');
    sg.addColorStop(.3,   '#060B12');
    sg.addColorStop(.7,   '#0a1520');
    sg.addColorStop(1,    '#101C2B');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H * .68);
  }

  // ── Dense storm clouds (closer / larger in exterior scene)
  function drawStormClouds() {
    const layers = [
      { y: .04, speed: .00007, opacity: .7, scale: 1.8 },
      { y: .12, speed: .00011, opacity: .6, scale: 1.5 },
      { y: .20, speed: .00015, opacity: .5, scale: 1.2 },
      { y: .28, speed: .00008, opacity: .38, scale: 2 },
      { y: .38, speed: .00005, opacity: .25, scale: 2.4 },
    ];

    layers.forEach(layer => {
      const baseY = layer.y * H;
      const offset = (t * layer.speed * W) % (W * 2);

      ctx.save();
      ctx.globalAlpha = layer.opacity;

      for (let pass = -1; pass <= 1; pass++) {
        const ox = pass * W * 2 - offset;
        _cloud(ox + W * .05, baseY, layer.scale * 300, layer.scale * 90);
        _cloud(ox + W * .3,  baseY + H * .025, layer.scale * 240, layer.scale * 75);
        _cloud(ox + W * .6,  baseY - H * .01, layer.scale * 320, layer.scale * 100);
        _cloud(ox + W * .88, baseY + H * .02, layer.scale * 200, layer.scale * 70);
      }

      ctx.restore();
    });
  }

  function _cloud(cx, cy, rw, rh) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rw);
    g.addColorStop(0,   'rgba(85,100,112,.75)');
    g.addColorStop(.45, 'rgba(50,65,78,.5)');
    g.addColorStop(1,   'rgba(8,13,20,0)');
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  // ── Lighthouse beam
  let beamAngle = -Math.PI / 2;

  function drawBeam() {
    beamAngle += 0.004;
    const lhX = W * 0.5;
    const lhY = H * 0.28;
    const beamLen = W * 1.6;
    const spread = 0.055;

    for (const side of [-1, 1]) {
      const a1 = beamAngle + side * spread;
      const a2 = beamAngle + side * spread * .05;
      const x1 = lhX + Math.cos(a1) * beamLen;
      const y1 = lhY + Math.sin(a1) * beamLen;
      const x2 = lhX + Math.cos(a2) * beamLen;
      const y2 = lhY + Math.sin(a2) * beamLen;
      const g = ctx.createLinearGradient(lhX, lhY, (x1+x2)/2, (y1+y2)/2);
      g.addColorStop(0,   'rgba(155,200,232,.30)');
      g.addColorStop(.25, 'rgba(155,200,232,.14)');
      g.addColorStop(1,   'rgba(155,200,232,0)');
      ctx.beginPath();
      ctx.moveTo(lhX, lhY);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    }

    // Central line
    const cx = lhX + Math.cos(beamAngle) * beamLen * .65;
    const cy = lhY + Math.sin(beamAngle) * beamLen * .65;
    const lineG = ctx.createLinearGradient(lhX, lhY, cx, cy);
    lineG.addColorStop(0,   'rgba(229,223,210,.65)');
    lineG.addColorStop(.4,  'rgba(155,200,232,.30)');
    lineG.addColorStop(1,   'rgba(155,200,232,0)');
    ctx.beginPath();
    ctx.moveTo(lhX, lhY);
    ctx.lineTo(cx, cy);
    ctx.strokeStyle = lineG;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Halo glow
    const halo = ctx.createRadialGradient(lhX, lhY, 0, lhX, lhY, 40);
    halo.addColorStop(0,   'rgba(229,223,210,.35)');
    halo.addColorStop(.3,  'rgba(155,200,232,.15)');
    halo.addColorStop(1,   'rgba(155,200,232,0)');
    ctx.beginPath();
    ctx.arc(lhX, lhY, 40, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();
  }

  // ── Lighthouse — larger, closer
  function drawLighthouse() {
    const lhX = W * 0.5;
    const groundY = H * .68;

    const baseW  = W * .055;
    const topW   = W * .028;
    const towerH = H * .44;
    const topY   = groundY - towerH;

    // Tower body
    ctx.beginPath();
    ctx.moveTo(lhX - baseW, groundY);
    ctx.lineTo(lhX - topW,  topY);
    ctx.lineTo(lhX + topW,  topY);
    ctx.lineTo(lhX + baseW, groundY);
    ctx.closePath();

    const tg = ctx.createLinearGradient(lhX - baseW, 0, lhX + baseW, 0);
    tg.addColorStop(0,   '#050810');
    tg.addColorStop(.3,  '#0d1520');
    tg.addColorStop(.7,  '#0a1218');
    tg.addColorStop(1,   '#050810');
    ctx.fillStyle = tg;
    ctx.fill();

    // Bands
    const bands = 6;
    for (let i = 1; i < bands; i++) {
      const fy  = topY + (towerH * i) / bands;
      const fwt = topW + (baseW - topW) * (i / bands);
      ctx.beginPath();
      ctx.rect(lhX - fwt, fy - 1.5, fwt * 2, 3);
      ctx.fillStyle = 'rgba(5,8,16,.85)';
      ctx.fill();
    }

    // Windows — faint amber glow
    for (let i = 0; i < 5; i++) {
      const wy = topY + towerH * (.12 + i * .15);
      const ww = topW * .6 - i * 1;
      const wh = ww * 1.6;
      ctx.beginPath();
      ctx.rect(lhX - ww / 2, wy, ww, wh);
      const wg = ctx.createRadialGradient(lhX, wy + wh / 2, 0, lhX, wy + wh / 2, ww * 2.5);
      wg.addColorStop(0,   'rgba(229,210,160,.22)');
      wg.addColorStop(.5,  'rgba(229,200,120,.08)');
      wg.addColorStop(1,   'rgba(229,200,120,0)');
      ctx.fillStyle = wg;
      ctx.fill();
      // window outline
      ctx.strokeStyle = 'rgba(229,210,160,.18)';
      ctx.lineWidth = .5;
      ctx.strokeRect(lhX - ww / 2, wy, ww, wh);
    }

    // Lantern room
    const capH = H * .038;
    const capW = topW * 1.75;
    ctx.beginPath();
    ctx.rect(lhX - capW, topY - capH, capW * 2, capH);
    ctx.fillStyle = '#070C14';
    ctx.fill();
    ctx.strokeStyle = 'rgba(155,200,232,.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(lhX - capW, topY - capH, capW * 2, capH);

    // Roof
    ctx.beginPath();
    ctx.moveTo(lhX - capW * .9, topY - capH);
    ctx.lineTo(lhX, topY - capH - H * .035);
    ctx.lineTo(lhX + capW * .9, topY - capH);
    ctx.closePath();
    ctx.fillStyle = '#040710';
    ctx.fill();

    // Railing
    ctx.beginPath();
    ctx.rect(lhX - capW * 1.1, topY - capH + 2, capW * 2.2, 3);
    ctx.fillStyle = 'rgba(100,120,140,.4)';
    ctx.fill();

    // Door at base
    const doorW = topW * .8;
    const doorH = towerH * .08;
    const doorY = groundY - doorH;
    ctx.beginPath();
    // arched door
    ctx.moveTo(lhX - doorW / 2, groundY);
    ctx.lineTo(lhX - doorW / 2, doorY + doorW / 4);
    ctx.quadraticCurveTo(lhX - doorW / 2, doorY, lhX, doorY);
    ctx.quadraticCurveTo(lhX + doorW / 2, doorY, lhX + doorW / 2, doorY + doorW / 4);
    ctx.lineTo(lhX + doorW / 2, groundY);
    ctx.closePath();
    ctx.fillStyle = '#030609';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229,210,160,.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Door keyhole glow
    const dg = ctx.createRadialGradient(lhX, doorY + doorH * .4, 0, lhX, doorY + doorH * .4, doorW);
    dg.addColorStop(0,   'rgba(229,210,140,.20)');
    dg.addColorStop(1,   'rgba(229,210,140,0)');
    ctx.beginPath();
    ctx.arc(lhX, doorY + doorH * .4, doorW, 0, Math.PI * 2);
    ctx.fillStyle = dg;
    ctx.fill();
  }

  // ── Ocean (closer / darker)
  function drawOcean() {
    const hy = H * .68;
    const og = ctx.createLinearGradient(0, hy, 0, H);
    og.addColorStop(0,   '#0D1824');
    og.addColorStop(.5,  '#0a1420');
    og.addColorStop(1,   '#080D14');
    ctx.fillStyle = og;
    ctx.fillRect(0, hy, W, H - hy);

    for (let i = 0; i < 7; i++) {
      const wy = hy + (H - hy) * (i / 8);
      const freq = .004 + i * .001;
      const amp = H * (.005 + i * .002);
      ctx.beginPath();
      ctx.moveTo(0, wy);
      for (let x = 0; x <= W; x += 4) {
        const y = wy
          + Math.sin(x * freq + t * .0005 + i * 1.2) * amp
          + Math.sin(x * freq * 1.8 + t * .0003 + i) * amp * .3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      const wg = ctx.createLinearGradient(0, wy - amp, 0, wy + amp * 2);
      wg.addColorStop(0,   `rgba(155,200,232,${.08 - i * .007})`);
      wg.addColorStop(1,   `rgba(16,28,43,${.1 + i * .04})`);
      ctx.fillStyle = wg;
      ctx.fill();
    }

    // Lighthouse reflection strip
    const rx = W * .5;
    const rLen = H * .28;
    const rg = ctx.createLinearGradient(rx, hy, rx, hy + rLen);
    rg.addColorStop(0,   'rgba(155,200,232,.12)');
    rg.addColorStop(.5,  'rgba(155,200,232,.05)');
    rg.addColorStop(1,   'rgba(155,200,232,0)');
    for (let j = 0; j < 8; j++) {
      const jy = hy + rLen * (j / 8) + Math.sin(t * .0012 + j) * H * .01;
      const jw = (8 - j) * 10 + Math.sin(t * .0008 + j * 2) * 15;
      ctx.beginPath();
      ctx.rect(rx - jw, jy, jw * 2, 2.5);
      ctx.fillStyle = `rgba(155,200,232,${.07 - j * .007})`;
      ctx.fill();
    }
  }

  // ── Rocks (closer, more detailed)
  function drawRocks() {
    const hy = H * .68;
    ctx.beginPath();
    ctx.moveTo(0, H);
    const pts = [
      [0, hy+H*.06], [.03, hy+H*.02], [.07, hy-H*.025],
      [.11, hy+H*.01], [.15, hy-H*.03], [.2, hy],
      [.24, hy-H*.015], [.28, hy+H*.02], [.32, hy-H*.01],
      [.36, hy+H*.03], [.4, hy-H*.005], [.44, hy+H*.015],
      [.46, hy - H*.02], // foreground rock
      [.5, hy - H*.05],  // near lighthouse base
      [.54, hy - H*.02],
      [.56, hy+H*.015], [.6, hy-H*.005], [.64, hy+H*.03],
      [.68, hy-H*.01], [.72, hy+H*.02], [.76, hy-H*.015],
      [.80, hy], [.85, hy-H*.03], [.89, hy+H*.01],
      [.93, hy-H*.025], [.97, hy+H*.02], [1.0, hy+H*.06],
    ];
    pts.forEach(([rx, ry]) => ctx.lineTo(rx * W, ry));
    ctx.lineTo(W, H);
    ctx.closePath();

    const rg = ctx.createLinearGradient(0, hy - H*.05, 0, hy + H*.06);
    rg.addColorStop(0,   '#1D2B3A');
    rg.addColorStop(.4,  '#152030');
    rg.addColorStop(1,   '#0D1824');
    ctx.fillStyle = rg;
    ctx.fill();

    // Wet shine patches
    for (let i = 0; i < 12; i++) {
      const rx = (.04 + i * .085) * W;
      const ry = hy + (i % 2 === 0 ? -H*.018 : H*.008);
      const rw = W * .025;
      const sg = ctx.createRadialGradient(rx, ry, 0, rx, ry, rw);
      sg.addColorStop(0,   'rgba(155,200,232,.14)');
      sg.addColorStop(1,   'rgba(155,200,232,0)');
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, H * .004, 0, 0, Math.PI * 2);
      ctx.fillStyle = sg;
      ctx.fill();
    }
  }

  // ── Dense fog
  const fogBanks = Array.from({ length: 8 }, (_, i) => ({
    x:     Math.random(),
    y:     .4 + Math.random() * .4,
    w:     .4 + Math.random() * .6,
    h:     .08 + Math.random() * .1,
    speed: (.00006 + Math.random() * .00008) * (i % 2 ? 1 : -1),
    alpha: .07 + Math.random() * .09,
  }));

  function drawFog() {
    fogBanks.forEach(f => {
      f.x += f.speed;
      if (f.x > 1.5)  f.x = -.5;
      if (f.x < -.5) f.x = 1.5;
      const fg = ctx.createRadialGradient(f.x*W, f.y*H, 0, f.x*W, f.y*H, f.w*W);
      fg.addColorStop(0,   `rgba(184,193,200,${f.alpha})`);
      fg.addColorStop(.5,  `rgba(184,193,200,${f.alpha*.4})`);
      fg.addColorStop(1,   'rgba(184,193,200,0)');
      ctx.beginPath();
      ctx.ellipse(f.x*W, f.y*H, f.w*W, f.h*H, 0, 0, Math.PI*2);
      ctx.fillStyle = fg;
      ctx.fill();
    });
  }

  function drawHaze() {
    const hy = H * .68;
    const hg = ctx.createLinearGradient(0, hy - H*.1, 0, hy + H*.05);
    hg.addColorStop(0,   'rgba(184,193,200,0)');
    hg.addColorStop(.4,  'rgba(105,119,131,.15)');
    hg.addColorStop(.8,  'rgba(16,28,43,.5)');
    hg.addColorStop(1,   'rgba(16,28,43,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, hy - H*.1, W, H * .15);
  }

  // Rain streaks (subtle)
  const rainDrops = Array.from({ length: 60 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: .015 + Math.random() * .02,
    speed: .002 + Math.random() * .002,
    alpha: .04 + Math.random() * .06,
  }));

  function drawRain() {
    rainDrops.forEach(r => {
      r.y += r.speed;
      if (r.y > 1) { r.y = 0; r.x = Math.random(); }
      ctx.beginPath();
      ctx.moveTo(r.x * W, r.y * H);
      ctx.lineTo(r.x * W + W*.003, r.y * H + r.len * H);
      ctx.strokeStyle = `rgba(155,200,232,${r.alpha})`;
      ctx.lineWidth = .5;
      ctx.stroke();
    });
  }

  // ── Render
  function render() {
    t++;
    ctx.clearRect(0, 0, W, H);
    drawSky();
    drawStormClouds();
    drawBeam();
    drawOcean();
    drawRocks();
    drawLighthouse();
    drawFog();
    drawHaze();
    drawRain();
    raf = requestAnimationFrame(render);
  }

  function init() {
    resize();
    render();
  }

  window.addEventListener('resize', resize);
  window.ExteriorCanvas = { init, stop: () => cancelAnimationFrame(raf) };
})();
