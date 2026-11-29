/**
 * canvas-floor3.js — FLOOR 3: THE WINDOWS
 *
 * Circular observation chamber with 4 large impossible windows:
 *   - Window 1: A sunny warm beach despite the storm
 *   - Window 2: The same lighthouse viewed from a distance on its rock
 *   - Window 3: A ship floating motionless in the fog
 *   - Window 4: Endless black ocean with no horizon line
 * Light from each window spills across the circular stone chamber floor.
 */

(function () {
  'use strict';

  const canvas = document.getElementById('floor3Canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let _stopped = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth || 800;
    H = canvas.clientHeight || window.innerHeight || 600;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawChamber() {
    // Deep stone ceiling and floor
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.55, W * 0.1, W * 0.5, H * 0.55, W * 0.7);
    bg.addColorStop(0, '#101a26');
    bg.addColorStop(0.6, '#0b121c');
    bg.addColorStop(1, '#05080e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Stone chamber floor
    const fg = ctx.createLinearGradient(0, H * 0.65, 0, H);
    fg.addColorStop(0, '#0c1520');
    fg.addColorStop(1, '#060a10');
    ctx.fillStyle = fg;
    ctx.fillRect(0, H * 0.65, W, H * 0.35);

    // Compass rose or concentric stone rings in floor center
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.82, W * 0.3, H * 0.12, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(155, 200, 232, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function getWindowRects() {
    // 4 large windows spaced across the panorama
    const winW = Math.min(W * 0.19, 210);
    const winH = Math.min(H * 0.44, 320);
    const winY = H * 0.22;
    const spacing = (W - winW * 4) / 5;

    return [
      { x: spacing, y: winY, w: winW, h: winH, id: 1 },
      { x: spacing * 2 + winW, y: winY, w: winW, h: winH, id: 2 },
      { x: spacing * 3 + winW * 2, y: winY, w: winW, h: winH, id: 3 },
      { x: spacing * 4 + winW * 3, y: winY, w: winW, h: winH, id: 4 },
    ];
  }

  // ── WINDOW 1: Sunny beach despite storm
  function drawWindow1(w) {
    ctx.save();
    _clipArchedWindow(w);

    // Warm azure sky & golden sun
    const sky = ctx.createLinearGradient(0, w.y, 0, w.y + w.h * 0.6);
    sky.addColorStop(0, '#4ea8de');
    sky.addColorStop(0.6, '#90e0ef');
    sky.addColorStop(1, '#caf0f8');
    ctx.fillStyle = sky;
    ctx.fillRect(w.x, w.y, w.w, w.h * 0.6);

    // Sun
    const sunX = w.x + w.w * 0.7;
    const sunY = w.y + w.h * 0.2;
    const sunG = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 32);
    sunG.addColorStop(0, '#fff3b0');
    sunG.addColorStop(0.4, 'rgba(255, 225, 120, 0.8)');
    sunG.addColorStop(1, 'rgba(255, 210, 80, 0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fill();

    // Turquoise calm sea
    const sea = ctx.createLinearGradient(0, w.y + w.h * 0.5, 0, w.y + w.h * 0.75);
    sea.addColorStop(0, '#0077b6');
    sea.addColorStop(1, '#0096c7');
    ctx.fillStyle = sea;
    ctx.fillRect(w.x, w.y + w.h * 0.5, w.w, w.h * 0.25);

    // Golden sand beach
    const sand = ctx.createLinearGradient(0, w.y + w.h * 0.72, 0, w.y + w.h);
    sand.addColorStop(0, '#e9d8a6');
    sand.addColorStop(1, '#ee9b00');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y + w.h * 0.72);
    ctx.quadraticCurveTo(w.x + w.w * 0.5, w.y + w.h * 0.76 + Math.sin(t * 0.02) * 2, w.x + w.w, w.y + w.h * 0.7);
    ctx.lineTo(w.x + w.w, w.y + w.h);
    ctx.lineTo(w.x, w.y + w.h);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    _drawWindowFrame(w, 'rgba(240, 210, 120, 0.18)');
  }

  // ── WINDOW 2: Same lighthouse viewed from distance
  function drawWindow2(w) {
    ctx.save();
    _clipArchedWindow(w);

    // Dark tempest sky
    const sky = ctx.createLinearGradient(0, w.y, 0, w.y + w.h * 0.7);
    sky.addColorStop(0, '#050910');
    sky.addColorStop(0.5, '#0b1522');
    sky.addColorStop(1, '#101d2d');
    ctx.fillStyle = sky;
    ctx.fillRect(w.x, w.y, w.w, w.h * 0.7);

    // Distant rocky island
    const rockY = w.y + w.h * 0.72;
    ctx.fillStyle = '#0a121c';
    ctx.beginPath();
    ctx.ellipse(w.x + w.w * 0.5, rockY, w.w * 0.38, w.h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // Distant lighthouse silhouette
    const lhX = w.x + w.w * 0.5;
    const lhBaseY = rockY - 4;
    const lhH = w.h * 0.35;
    const lhTopY = lhBaseY - lhH;

    ctx.fillStyle = '#04070d';
    ctx.beginPath();
    ctx.moveTo(lhX - 10, lhBaseY);
    ctx.lineTo(lhX - 4, lhTopY);
    ctx.lineTo(lhX + 4, lhTopY);
    ctx.lineTo(lhX + 10, lhBaseY);
    ctx.closePath();
    ctx.fill();

    // Lantern room & beam
    ctx.fillStyle = '#08101a';
    ctx.fillRect(lhX - 6, lhTopY - 6, 12, 6);

    // Rotating cold beam cutting through storm
    const beamAngle = t * 0.012;
    const beamLen = w.w * 0.8;
    const bx = lhX + Math.cos(beamAngle) * beamLen;
    const by = lhTopY - 3 + Math.sin(beamAngle) * 30;

    const beamG = ctx.createLinearGradient(lhX, lhTopY - 3, bx, by);
    beamG.addColorStop(0, 'rgba(155, 200, 232, 0.75)');
    beamG.addColorStop(0.5, 'rgba(155, 200, 232, 0.25)');
    beamG.addColorStop(1, 'rgba(155, 200, 232, 0)');

    ctx.beginPath();
    ctx.moveTo(lhX, lhTopY - 3);
    ctx.lineTo(bx - 12, by);
    ctx.lineTo(bx + 12, by);
    ctx.closePath();
    ctx.fillStyle = beamG;
    ctx.fill();

    // Dark water below
    const sea = ctx.createLinearGradient(0, rockY, 0, w.y + w.h);
    sea.addColorStop(0, '#0e1a26');
    sea.addColorStop(1, '#070d14');
    ctx.fillStyle = sea;
    ctx.fillRect(w.x, rockY, w.w, w.h - (rockY - w.y));

    ctx.restore();
    _drawWindowFrame(w, 'rgba(155, 200, 232, 0.2)');
  }

  // ── WINDOW 3: Ghost ship floating motionless in fog
  function drawWindow3(w) {
    ctx.save();
    _clipArchedWindow(w);

    // Misty grey/cold fog gradient
    const fogG = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    fogG.addColorStop(0, '#3a4754');
    fogG.addColorStop(0.5, '#566675');
    fogG.addColorStop(1, '#2b3642');
    ctx.fillStyle = fogG;
    ctx.fillRect(w.x, w.y, w.w, w.h);

    // Motionless 19th-century sailing vessel
    const shipX = w.x + w.w * 0.48;
    const shipY = w.y + w.h * 0.62;

    // Hull
    ctx.fillStyle = 'rgba(14, 22, 32, 0.85)';
    ctx.beginPath();
    ctx.moveTo(shipX - 32, shipY);
    ctx.lineTo(shipX + 38, shipY - 3);
    ctx.lineTo(shipX + 26, shipY + 12);
    ctx.lineTo(shipX - 22, shipY + 12);
    ctx.closePath();
    ctx.fill();

    // 3 Masts & spars
    ctx.strokeStyle = 'rgba(14, 22, 32, 0.85)';
    ctx.lineWidth = 1.8;
    for (let m = -1; m <= 1; m++) {
      const mx = shipX + m * 20;
      const my = shipY - 42 - (m === 0 ? 8 : 0);
      ctx.beginPath();
      ctx.moveTo(mx, shipY);
      ctx.lineTo(mx, my);
      ctx.stroke();

      // Furled sails (horizontal ghost rectangles)
      ctx.fillStyle = 'rgba(229, 223, 210, 0.25)';
      ctx.fillRect(mx - 10, my + 10, 20, 4);
      ctx.fillRect(mx - 8, my + 22, 16, 4);
    }

    // Drifting fog blankets across ship
    for (let f = 0; f < 3; f++) {
      const fogY = w.y + w.h * (0.45 + f * 0.14);
      const fogX = w.x + ((t * 0.2 + f * 40) % (w.w * 1.5)) - w.w * 0.25;
      const fg = ctx.createRadialGradient(fogX, fogY, 5, fogX, fogY, w.w * 0.4);
      fg.addColorStop(0, 'rgba(184, 193, 200, 0.45)');
      fg.addColorStop(1, 'rgba(184, 193, 200, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fogX, fogY, w.w * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    _drawWindowFrame(w, 'rgba(184, 193, 200, 0.2)');
  }

  // ── WINDOW 4: Endless dark ocean with no horizon
  function drawWindow4(w) {
    ctx.save();
    _clipArchedWindow(w);

    // Absolute seamless abyssal dark
    const abyss = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    abyss.addColorStop(0, '#020406');
    abyss.addColorStop(0.5, '#04070b');
    abyss.addColorStop(1, '#060a10');
    ctx.fillStyle = abyss;
    ctx.fillRect(w.x, w.y, w.w, w.h);

    // Slow dark swell waves with zero horizon
    for (let i = 0; i < 6; i++) {
      const wy = w.y + w.h * (0.35 + i * 0.11);
      ctx.beginPath();
      ctx.moveTo(w.x, wy);
      for (let x = w.x; x <= w.x + w.w; x += 4) {
        const dy = Math.sin((x - w.x) * 0.05 + t * 0.008 + i) * 3;
        ctx.lineTo(x, wy + dy);
      }
      ctx.strokeStyle = `rgba(155, 200, 232, ${0.04 + i * 0.015})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
    _drawWindowFrame(w, 'rgba(105, 119, 131, 0.25)');
  }

  function _clipArchedWindow(w) {
    ctx.beginPath();
    ctx.moveTo(w.x, w.y + w.w * 0.5);
    ctx.arc(w.x + w.w * 0.5, w.y + w.w * 0.5, w.w * 0.5, Math.PI, 0);
    ctx.lineTo(w.x + w.w, w.y + w.h);
    ctx.lineTo(w.x, w.y + w.h);
    ctx.closePath();
    ctx.clip();
  }

  function _drawWindowFrame(w, spillColor) {
    // Heavy stone window sill & arch
    ctx.beginPath();
    ctx.moveTo(w.x, w.y + w.w * 0.5);
    ctx.arc(w.x + w.w * 0.5, w.y + w.w * 0.5, w.w * 0.5, Math.PI, 0);
    ctx.lineTo(w.x + w.w, w.y + w.h);
    ctx.lineTo(w.x, w.y + w.h);
    ctx.closePath();
    ctx.strokeStyle = '#091018';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Mullion cross bars
    ctx.strokeStyle = 'rgba(10, 16, 24, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w.x + w.w * 0.5, w.y);
    ctx.lineTo(w.x + w.w * 0.5, w.y + w.h);
    ctx.moveTo(w.x, w.y + w.h * 0.55);
    ctx.lineTo(w.x + w.w, w.y + w.h * 0.55);
    ctx.stroke();

    // Light spill onto stone floor
    const spill = ctx.createLinearGradient(0, w.y + w.h, 0, H);
    spill.addColorStop(0, spillColor);
    spill.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(w.x - 10, w.y + w.h);
    ctx.lineTo(w.x + w.w + 10, w.y + w.h);
    ctx.lineTo(w.x + w.w + 40, H);
    ctx.lineTo(w.x - 40, H);
    ctx.closePath();
    ctx.fill();
  }

  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    drawChamber();
    const rects = getWindowRects();
    drawWindow1(rects[0]);
    drawWindow2(rects[1]);
    drawWindow3(rects[2]);
    drawWindow4(rects[3]);

    raf = requestAnimationFrame(render);
  }

  function init() {
    _stopped = false;
    resize();
    render();
  }

  function stop() {
    _stopped = true;
    if (raf) cancelAnimationFrame(raf);
  }

  window.addEventListener('resize', resize);
  window.Floor3Canvas = { init, stop, getWindowRects };
})();
