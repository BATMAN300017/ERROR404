/**
 * canvas-floor5.js — FLOOR 5: THE LANTERN ROOM & THE FINAL VOID
 *
 * Apex circular lantern chamber:
 *   - 360-degree glass panelling with driving storm rain
 *   - Massive revolving Fresnel lens casting sweeping cold-blue beam right inside the room
 *   - Old computer terminal on central metal pedestal
 *   - Final Revelation:
 *       * Lighthouse beam stops rotating
 *       * Ocean becomes unnaturally still and vanishes
 *       * Fog and rain dissolve
 *       * The horizon disappears into an endless dark void
 *       * Subtle, distant floating fragments of broken webpage layouts and text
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

  // Final revelation void transformation parameters
  let voidTransitioning = false;
  let voidProgress = 0.0; // 0.0 (storm) -> 1.0 (abyssal void)
  let beamAngle = -Math.PI * 0.5;
  let beamSpeed = 0.007;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth || 800;
    H = canvas.clientHeight || window.innerHeight || 600;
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

  // Distant floating fragments of broken webpage layouts (for the void)
  const floatingFragments = [
    // Wireframe cards
    { type: 'wireframe', x: 0.12, y: 0.22, w: 90, h: 60, speedX: 0.00008, speedY: -0.00004, rot: 0.08 },
    { type: 'wireframe', x: 0.78, y: 0.35, w: 120, h: 75, speedX: -0.00006, speedY: -0.00005, rot: -0.06 },
    { type: 'wireframe', x: 0.38, y: 0.15, w: 70, h: 45, speedX: 0.00005, speedY: 0.00003, rot: 0.04 },
    { type: 'wireframe', x: 0.88, y: 0.18, w: 85, h: 55, speedX: -0.00007, speedY: 0.00004, rot: -0.05 },

    // Broken image frames
    { type: 'image_box', x: 0.22, y: 0.42, w: 42, h: 36, speedX: 0.00006, speedY: -0.00006, rot: -0.12 },
    { type: 'image_box', x: 0.68, y: 0.20, w: 48, h: 38, speedX: -0.00005, speedY: -0.00004, rot: 0.1 },

    // Broken HTML / text fragments
    { type: 'text', text: '<!DOCTYPE html>', x: 0.08, y: 0.38, speedX: 0.00005, speedY: -0.00003, alpha: 0.35 },
    { type: 'text', text: '404 Not Found', x: 0.82, y: 0.46, speedX: -0.00006, speedY: -0.00005, alpha: 0.4 },
    { type: 'text', text: '<div id="viewport">', x: 0.28, y: 0.18, speedX: 0.00004, speedY: 0.00002, alpha: 0.28 },
    { type: 'text', text: 'GET /requested/page 404', x: 0.62, y: 0.40, speedX: -0.00004, speedY: 0.00003, alpha: 0.3 },
    { type: 'text', text: 'undefined', x: 0.16, y: 0.52, speedX: 0.00003, speedY: -0.00004, alpha: 0.25 },
    { type: 'text', text: 'href="#"', x: 0.74, y: 0.55, speedX: -0.00005, speedY: 0.00002, alpha: 0.25 },
    { type: 'text', text: 'null', x: 0.44, y: 0.12, speedX: 0.00002, speedY: -0.00003, alpha: 0.22 },
    { type: 'text', text: '<!-- lost page -->', x: 0.86, y: 0.28, speedX: -0.00004, speedY: -0.00004, alpha: 0.25 },
  ];

  function drawGlassPanorama() {
    // Interpolate sky between storm clouds and the endless dark void
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    if (voidProgress < 0.99) {
      sky.addColorStop(0, '#020509');
      sky.addColorStop(0.4, voidProgress > 0 ? '#040810' : '#060d16');
      sky.addColorStop(0.8, voidProgress > 0 ? '#050a12' : '#0b1624');
      sky.addColorStop(1, voidProgress > 0 ? '#03060a' : '#08111c');
    } else {
      // Complete deep abyss
      sky.addColorStop(0, '#010204');
      sky.addColorStop(1, '#030508');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.75);

    // Floor deck (cast iron / copper plating)
    const floorG = ctx.createLinearGradient(0, H * 0.72, 0, H);
    floorG.addColorStop(0, '#0d1622');
    floorG.addColorStop(0.5, '#09101a');
    floorG.addColorStop(1, '#050a10');
    ctx.fillStyle = floorG;
    ctx.fillRect(0, H * 0.72, W, H * 0.28);

    // Distant floating webpage fragments in the void outside the windows
    if (voidProgress > 0.05) {
      drawFloatingVoidFragments();
    }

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

  function drawFloatingVoidFragments() {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H * 0.71);
    ctx.clip();

    floatingFragments.forEach((frag, idx) => {
      frag.x += frag.speedX;
      frag.y += frag.speedY;

      if (frag.x < -0.1) frag.x = 1.1;
      if (frag.x > 1.1) frag.x = -0.1;
      if (frag.y < 0.02) frag.y = 0.65;
      if (frag.y > 0.68) frag.y = 0.05;

      const px = frag.x * W;
      const py = frag.y * H;
      const alphaMultiplier = Math.min(1, voidProgress * 1.5);

      ctx.save();
      ctx.translate(px, py);
      if (frag.rot) ctx.rotate(frag.rot);

      if (frag.type === 'wireframe') {
        // Floating broken webpage container wireframe
        ctx.strokeStyle = `rgba(105, 119, 131, ${0.28 * alphaMultiplier})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(-frag.w / 2, -frag.h / 2, frag.w, frag.h);

        // Header bar inside card
        ctx.fillStyle = `rgba(105, 119, 131, ${0.12 * alphaMultiplier})`;
        ctx.fillRect(-frag.w / 2 + 3, -frag.h / 2 + 3, frag.w - 6, 8);

        // Broken paragraph lines
        ctx.fillStyle = `rgba(105, 119, 131, ${0.15 * alphaMultiplier})`;
        ctx.fillRect(-frag.w / 2 + 6, -frag.h / 2 + 16, frag.w * 0.65, 3);
        ctx.fillRect(-frag.w / 2 + 6, -frag.h / 2 + 23, frag.w * 0.45, 3);
      } else if (frag.type === 'image_box') {
        // Broken image placeholder frame
        ctx.strokeStyle = `rgba(184, 193, 200, ${0.25 * alphaMultiplier})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(-frag.w / 2, -frag.h / 2, frag.w, frag.h);

        // Cross inside image
        ctx.beginPath();
        ctx.moveTo(-frag.w / 2 + 4, -frag.h / 2 + 4);
        ctx.lineTo(frag.w / 2 - 4, frag.h / 2 - 4);
        ctx.moveTo(frag.w / 2 - 4, -frag.h / 2 + 4);
        ctx.lineTo(-frag.w / 2 + 4, frag.h / 2 - 4);
        ctx.strokeStyle = `rgba(105, 119, 131, ${0.18 * alphaMultiplier})`;
        ctx.stroke();
      } else if (frag.type === 'text') {
        // Broken HTML / code fragment
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(155, 200, 232, ${frag.alpha * alphaMultiplier})`;
        ctx.fillText(frag.text, 0, 0);
      }

      ctx.restore();
    });

    ctx.restore();
  }

  function drawRainOnGlass() {
    // Rain slowly dissolves away as void phase approaches 1
    const rainAlphaFactor = Math.max(0, 1 - voidProgress * 1.4);
    if (rainAlphaFactor <= 0.01) return;

    glassRain.forEach(r => {
      r.y += r.speed * rainAlphaFactor;
      r.x += 0.0003;
      if (r.y > 1) { r.y = 0; r.x = Math.random(); }
      if (r.x > 1) r.x = 0;

      const px = r.x * W;
      const py = r.y * (H * 0.72);

      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 2, py + r.len * H);
      ctx.strokeStyle = `rgba(184, 210, 232, ${r.alpha * rainAlphaFactor})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });
  }

  function drawFresnelLensAndBeacon() {
    const lx = W * 0.5;
    const ly = H * 0.28;
    const lensR = Math.min(W * 0.18, 120);

    // Beam rotation slows and freezes completely when void transition begins
    beamAngle += beamSpeed;

    // Sweeping beam across room & out into night
    ctx.save();
    for (let side = -1; side <= 1; side += 2) {
      const angle = beamAngle + (side === -1 ? Math.PI : 0);
      const beamLen = W * 1.5;
      const bx1 = lx + Math.cos(angle - 0.12) * beamLen;
      const by1 = ly + Math.sin(angle - 0.12) * beamLen;
      const bx2 = lx + Math.cos(angle + 0.12) * beamLen;
      const by2 = ly + Math.sin(angle + 0.12) * beamLen;

      // When in void, the beam is frozen and softly glowing, not rotating
      const beamAlpha = 1 - voidProgress * 0.5;

      const beamG = ctx.createLinearGradient(lx, ly, (bx1 + bx2) * 0.5, (by1 + by2) * 0.5);
      beamG.addColorStop(0, `rgba(235, 245, 255, ${0.85 * beamAlpha})`);
      beamG.addColorStop(0.18, `rgba(155, 200, 232, ${0.45 * beamAlpha})`);
      beamG.addColorStop(0.65, `rgba(155, 200, 232, ${0.12 * beamAlpha})`);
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

    // Core filament / light source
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
      // Muted green-grey phosphor glow
      const glow = ctx.createRadialGradient(tx, scrY + scrH * 0.5, 5, tx, scrY + scrH * 0.5, scrW * 0.8);
      glow.addColorStop(0, 'rgba(127, 160, 136, 0.35)');
      glow.addColorStop(0.7, 'rgba(90, 120, 100, 0.12)');
      glow.addColorStop(1, 'rgba(60, 90, 75, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(scrX, scrY, scrW, scrH);

      // Scanlines
      for (let sl = 0; sl < scrH; sl += 3) {
        ctx.fillStyle = 'rgba(0, 15, 8, 0.45)';
        ctx.fillRect(scrX, scrY + sl, scrW, 1.2);
      }

      // Blinking cursor
      if (Math.sin(t * 0.1) > 0) {
        ctx.fillStyle = '#8ea896';
        ctx.fillRect(scrX + 14, scrY + 18, 7, 10);
      }

      // Soft ambient light casting on visitor
      const castLight = ctx.createRadialGradient(tx, ty, 10, tx, ty, W * 0.35);
      castLight.addColorStop(0, 'rgba(127, 160, 136, 0.08)');
      castLight.addColorStop(1, 'rgba(127, 160, 136, 0)');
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

  function startVoidTransition() {
    voidTransitioning = true;
  }

  function render() {
    if (_stopped) return;
    t++;

    // Smoothly progress the void transition
    if (voidTransitioning && voidProgress < 1.0) {
      voidProgress = Math.min(1.0, voidProgress + 0.0035);
      // Gradually stop the beam rotation
      beamSpeed = Math.max(0, 0.007 * (1 - voidProgress));
    }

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
  window.Floor5Canvas = { init, stop, setTerminalState, startVoidTransition };
})();
