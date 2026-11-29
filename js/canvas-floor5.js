/**
 * canvas-floor5.js — FLOOR 5: THE LANTERN ROOM
 *
 * Apex circular lantern chamber:
 *   - 360-degree glass panelling with driving storm rain
 *   - Massive revolving Fresnel lens casting sweeping cold-blue beam right inside the room
 *   - Old computer terminal on central metal pedestal
 *   - Terminal screen stays inactive until activated by the visitor
 *   - Eerie phosphor illumination when active
 */

(function () {
  'use strict';

  const canvas = document.getElementById('floor5Canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let _stopped = false;
  let terminalActive = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Rain streaks on glass
  const glassRain = Array.from({ length: 65 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: 0.02 + Math.random() * 0.03,
    speed: 0.003 + Math.random() * 0.004,
    alpha: 0.15 + Math.random() * 0.25,
  }));

  function drawGlassPanorama() {
    // Panoramic storm sky outside 360 glass
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    sky.addColorStop(0, '#020509');
    sky.addColorStop(0.4, '#060d16');
    sky.addColorStop(0.8, '#0b1624');
    sky.addColorStop(1, '#08111c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.75);

    // Floor deck (cast iron / copper plating)
    const floorG = ctx.createLinearGradient(0, H * 0.72, 0, H);
    floorG.addColorStop(0, '#0d1622');
    floorG.addColorStop(0.5, '#09101a');
    floorG.addColorStop(1, '#050a10');
    ctx.fillStyle = floorG;
    ctx.fillRect(0, H * 0.72, W, H * 0.28);

    // Vertical bronze mullions separating glass panes
    const panes = 8;
    for (let p = 0; p <= panes; p++) {
      const px = p * (W / panes);
      ctx.fillStyle = '#050a12';
      ctx.fillRect(px - 4, 0, 8, H * 0.73);
      ctx.fillStyle = 'rgba(155, 200, 232, 0.08)';
      ctx.fillRect(px - 1, 0, 2, H * 0.73);
    }

    // Heavy iron railing ring
    ctx.fillStyle = '#08111a';
    ctx.fillRect(0, H * 0.71, W, 10);
    ctx.fillStyle = 'rgba(155, 200, 232, 0.12)';
    ctx.fillRect(0, H * 0.71, W, 2);
  }

  function drawRainOnGlass() {
    glassRain.forEach(r => {
      r.y += r.speed;
      r.x += 0.0003;
      if (r.y > 1) { r.y = 0; r.x = Math.random(); }
      if (r.x > 1) r.x = 0;

      const px = r.x * W;
      const py = r.y * (H * 0.72);

      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 2, py + r.len * H);
      ctx.strokeStyle = `rgba(184, 210, 232, ${r.alpha})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });
  }

  function drawFresnelLensAndBeacon() {
    // Massive rotating Fresnel lens assembly above center
    const lx = W * 0.5;
    const ly = H * 0.28;
    const lensR = Math.min(W * 0.18, 120);

    // Beam rotation
    const beamAngle = t * 0.007;

    // Sweeping beam across room & out into night
    ctx.save();
    for (let side = -1; side <= 1; side += 2) {
      const angle = beamAngle + (side === -1 ? Math.PI : 0);
      const beamLen = W * 1.5;
      const bx1 = lx + Math.cos(angle - 0.12) * beamLen;
      const by1 = ly + Math.sin(angle - 0.12) * beamLen;
      const bx2 = lx + Math.cos(angle + 0.12) * beamLen;
      const by2 = ly + Math.sin(angle + 0.12) * beamLen;

      const beamG = ctx.createLinearGradient(lx, ly, (bx1 + bx2) * 0.5, (by1 + by2) * 0.5);
      beamG.addColorStop(0, 'rgba(235, 245, 255, 0.85)');
      beamG.addColorStop(0.18, 'rgba(155, 200, 232, 0.45)');
      beamG.addColorStop(0.65, 'rgba(155, 200, 232, 0.12)');
      beamG.addColorStop(1, 'rgba(155, 200, 232, 0)');

      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(bx1, by1);
      ctx.lineTo(bx2, by2);
      ctx.closePath();
      ctx.fillStyle = beamG;
      ctx.fill();
    }
    ctx.restore();

    // Concentric brass rings of Fresnel lens
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, lensR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 20, 32, 0.65)';
    ctx.fill();

    for (let ring = 1; ring <= 6; ring++) {
      const r = (lensR / 6) * ring;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(155, 200, 232, ${0.15 + (ring % 2) * 0.2})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Core filament / intense light source
    const coreG = ctx.createRadialGradient(lx, ly, 2, lx, ly, 45);
    coreG.addColorStop(0, '#ffffff');
    coreG.addColorStop(0.3, 'rgba(220, 240, 255, 0.9)');
    coreG.addColorStop(0.7, 'rgba(155, 200, 232, 0.35)');
    coreG.addColorStop(1, 'rgba(155, 200, 232, 0)');
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(lx, ly, 45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCentralTerminalPedestal() {
    // Pedestal supporting terminal in center foreground
    const tx = W * 0.5;
    const ty = H * 0.72;
    const tw = W * 0.18;
    const th = H * 0.18;

    // Metal pedestal column
    ctx.fillStyle = '#060b12';
    ctx.fillRect(tx - tw * 0.25, ty, tw * 0.5, th);
    ctx.strokeStyle = '#142232';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx - tw * 0.25, ty, tw * 0.5, th);

    // Terminal housing
    const boxW = Math.min(W * 0.28, 220);
    const boxH = Math.min(H * 0.22, 140);
    const boxX = tx - boxW * 0.5;
    const boxY = ty - boxH + 8;

    ctx.fillStyle = '#0a1420';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#1d3248';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // CRT screen bezel
    const scrW = boxW * 0.75;
    const scrH = boxH * 0.65;
    const scrX = tx - scrW * 0.5;
    const scrY = boxY + 12;

    ctx.fillStyle = '#020408';
    ctx.fillRect(scrX, scrY, scrW, scrH);
    ctx.strokeStyle = '#101e2c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(scrX, scrY, scrW, scrH);

    // CRT screen display state
    if (terminalActive) {
      // Active phosphor amber/green glow
      const glow = ctx.createRadialGradient(tx, scrY + scrH * 0.5, 5, tx, scrY + scrH * 0.5, scrW * 0.8);
      glow.addColorStop(0, 'rgba(100, 255, 160, 0.35)');
      glow.addColorStop(0.7, 'rgba(60, 180, 110, 0.12)');
      glow.addColorStop(1, 'rgba(60, 180, 110, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(scrX, scrY, scrW, scrH);

      // Scanlines
      for (let sl = 0; sl < scrH; sl += 3) {
        ctx.fillStyle = 'rgba(0, 20, 10, 0.4)';
        ctx.fillRect(scrX, scrY + sl, scrW, 1.2);
      }

      // Blinking cursor
      if (Math.sin(t * 0.1) > 0) {
        ctx.fillStyle = '#78f0a0';
        ctx.fillRect(scrX + 14, scrY + 18, 7, 10);
      }

      // Soft ambient light casting on visitor
      const castLight = ctx.createRadialGradient(tx, ty, 10, tx, ty, W * 0.35);
      castLight.addColorStop(0, 'rgba(80, 230, 140, 0.08)');
      castLight.addColorStop(1, 'rgba(80, 230, 140, 0)');
      ctx.fillStyle = castLight;
      ctx.beginPath();
      ctx.arc(tx, ty, W * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Inactive dark screen with solitary pulsing standby LED
      const ledX = scrX + scrW - 12;
      const ledY = scrY + scrH + 12;
      const ledPulse = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.03));
      ctx.beginPath();
      ctx.arc(ledX, ledY, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 100, 80, ${ledPulse})`;
      ctx.fill();
    }
  }

  function setTerminalState(isActive) {
    terminalActive = isActive;
  }

  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    drawGlassPanorama();
    drawRainOnGlass();
    drawFresnelLensAndBeacon();
    drawCentralTerminalPedestal();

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
  window.Floor5Canvas = { init, stop, setTerminalState };
})();
