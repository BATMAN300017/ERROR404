/**
 * canvas-floor1.js — FLOOR 1: THE ENTRANCE
 *
 * Abandoned circular entrance room:
 *   - Heavy cylindrical stone walls
 *   - Arched doorway to the outside behind
 *   - Spiral stone staircase ascending on the right
 *   - Table with interactive objects: Compass, 4:04 Clock, Frame, Bottle
 *   - Flickering lantern and dust motes
 */

(function () {
  'use strict';

  const canvas = document.getElementById('floor1Canvas');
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

  // Floating dust motes
  const motes = Array.from({ length: 45 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.5 + 0.5,
    speedY: -0.0003 - Math.random() * 0.0004,
    speedX: (Math.random() - 0.5) * 0.0002,
    alpha: Math.random() * 0.4 + 0.1,
  }));

  function drawRoom() {
    // Floor gradient
    const fg = ctx.createLinearGradient(0, H * 0.65, 0, H);
    fg.addColorStop(0, '#101924');
    fg.addColorStop(0.4, '#0d1520');
    fg.addColorStop(1, '#070c14');
    ctx.fillStyle = fg;
    ctx.fillRect(0, H * 0.65, W, H * 0.35);

    // Flagstone floor lines
    for (let k = 0; k < 9; k++) {
      const y = H * (0.65 + k * 0.04);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.strokeStyle = `rgba(5, 10, 18, ${0.45 + k * 0.04})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Cylindrical curved stone walls
    const wallG = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.1, W * 0.5, H * 0.45, W * 0.85);
    wallG.addColorStop(0, '#162230');
    wallG.addColorStop(0.5, '#111a26');
    wallG.addColorStop(0.85, '#0b121c');
    wallG.addColorStop(1, '#060a10');
    ctx.fillStyle = wallG;
    ctx.fillRect(0, 0, W, H * 0.68);

    // Horizontal stone mortar courses
    for (let i = 0; i < 18; i++) {
      const y = H * 0.04 + (H * 0.62) * (i / 18);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.strokeStyle = `rgba(4, 8, 14, ${0.35 + (i % 2) * 0.15})`;
      ctx.lineWidth = i % 3 === 0 ? 1.5 : 0.8;
      ctx.stroke();
    }
  }

  function drawDoor() {
    // Heavy closed door behind in center-left
    const dx = W * 0.35;
    const dy = H * 0.66;
    const dw = W * 0.18;
    const dh = H * 0.32;

    // Arched door alcove
    ctx.fillStyle = '#0a121c';
    ctx.beginPath();
    ctx.moveTo(dx - dw / 2, dy);
    ctx.lineTo(dx - dw / 2, dy - dh + dw / 2);
    ctx.arc(dx, dy - dh + dw / 2, dw / 2, Math.PI, 0);
    ctx.lineTo(dx + dw / 2, dy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(155, 200, 232, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Cold seam of light leaking beneath the door
    const seam = ctx.createLinearGradient(dx - dw / 2, 0, dx + dw / 2, 0);
    seam.addColorStop(0, 'rgba(155, 200, 232, 0)');
    seam.addColorStop(0.5, 'rgba(155, 200, 232, 0.3)');
    seam.addColorStop(1, 'rgba(155, 200, 232, 0)');
    ctx.fillStyle = seam;
    ctx.fillRect(dx - dw / 2, dy - 2, dw, 3);
  }

  function drawSpiralStairs() {
    // Spiral stairs rising up the right curve of the room
    const cx = W * 0.82;
    const baseY = H * 0.66;
    ctx.save();

    for (let s = 0; s < 12; s++) {
      const stepY = baseY - s * (H * 0.038);
      const stepW = W * (0.16 - s * 0.008);
      const stepX = cx - stepW * 0.5 - s * (W * 0.008);

      // Tread
      ctx.fillStyle = `rgba(18, 28, 40, ${0.95 - s * 0.04})`;
      ctx.fillRect(stepX, stepY, stepW, 6);
      ctx.fillStyle = 'rgba(155, 200, 232, 0.08)';
      ctx.fillRect(stepX, stepY, stepW, 1.5);

      // Riser
      ctx.fillStyle = `rgba(8, 14, 22, ${0.9 - s * 0.04})`;
      ctx.fillRect(stepX, stepY + 6, stepW, (H * 0.038) - 6);
    }

    // Wrought iron handrail
    ctx.beginPath();
    for (let s = 0; s < 12; s++) {
      const rx = cx - s * (W * 0.008) + W * 0.05;
      const ry = baseY - s * (H * 0.038) - 20;
      if (s === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.strokeStyle = 'rgba(105, 119, 131, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dark ascension portal at top of stairs
    const voidG = ctx.createLinearGradient(cx, H * 0.15, cx, H * 0.35);
    voidG.addColorStop(0, '#04070d');
    voidG.addColorStop(1, 'rgba(4, 7, 13, 0)');
    ctx.fillStyle = voidG;
    ctx.fillRect(cx - W * 0.12, H * 0.15, W * 0.22, H * 0.25);

    ctx.restore();
  }

  function drawTableAndObjects() {
    // Wooden salvage table in foreground left
    const tx = W * 0.24;
    const ty = H * 0.68;
    const tw = W * 0.32;
    const th = H * 0.14;

    // Table top
    ctx.fillStyle = '#111a24';
    ctx.fillRect(tx - tw / 2, ty, tw, 12);
    ctx.fillStyle = 'rgba(155, 200, 232, 0.06)';
    ctx.fillRect(tx - tw / 2, ty, tw, 2);

    // Table legs
    ctx.fillStyle = '#0a1018';
    ctx.fillRect(tx - tw / 2 + 10, ty + 12, 10, th);
    ctx.fillRect(tx + tw / 2 - 20, ty + 12, 10, th);

    // 1. Compass on table
    const compX = tx - tw * 0.32;
    const compY = ty - 8;
    ctx.beginPath();
    ctx.arc(compX, compY, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#1c2838';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 223, 210, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Compass jitter needle
    const needleAngle = t * 0.015 + Math.sin(t * 0.08) * 0.4;
    ctx.beginPath();
    ctx.moveTo(compX - Math.cos(needleAngle) * 10, compY - Math.sin(needleAngle) * 10);
    ctx.lineTo(compX + Math.cos(needleAngle) * 10, compY + Math.sin(needleAngle) * 10);
    ctx.strokeStyle = 'rgba(240, 140, 100, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 2. Clock stopped at 4:04 on mantel shelf above table
    const clockX = tx;
    const clockY = ty - H * 0.22;
    ctx.beginPath();
    ctx.arc(clockX, clockY, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#0f1622';
    ctx.fill();
    ctx.strokeStyle = 'rgba(184, 193, 200, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 4:04 hands
    // Hour hand at 4 (approx 120 deg = 2.09 rad)
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(clockX + Math.cos(2.1) * 12, clockY + Math.sin(2.1) * 12);
    ctx.strokeStyle = '#e5dfd2';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Minute hand at 4 mins (approx 24 deg = 0.42 rad)
    ctx.beginPath();
    ctx.moveTo(clockX, clockY);
    ctx.lineTo(clockX + Math.cos(-Math.PI / 2 + 0.42) * 18, clockY + Math.sin(-Math.PI / 2 + 0.42) * 18);
    ctx.strokeStyle = '#9bc8e8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crack across clock glass
    ctx.beginPath();
    ctx.moveTo(clockX - 16, clockY - 14);
    ctx.lineTo(clockX + 4, clockY + 2);
    ctx.lineTo(clockX + 18, clockY + 12);
    ctx.strokeStyle = 'rgba(155, 200, 232, 0.3)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 3. Empty photograph frame
    const frameX = tx - tw * 0.05;
    const frameY = ty - 22;
    ctx.fillStyle = '#141c26';
    ctx.fillRect(frameX, frameY, 26, 32);
    ctx.strokeStyle = 'rgba(105, 119, 131, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(frameX, frameY, 26, 32);
    // Dark void inside frame
    ctx.fillStyle = '#080d14';
    ctx.fillRect(frameX + 3, frameY + 3, 20, 26);

    // 4. Old bottle with note
    const botX = tx + tw * 0.28;
    const botY = ty - 24;
    // Glass body
    ctx.fillStyle = 'rgba(70, 110, 120, 0.45)';
    ctx.fillRect(botX - 6, botY + 8, 12, 20);
    ctx.fillRect(botX - 3, botY, 6, 8);
    // Cork
    ctx.fillStyle = 'rgba(180, 140, 90, 0.8)';
    ctx.fillRect(botX - 2.5, botY - 3, 5, 3);
    // Parchment scroll inside
    ctx.fillStyle = 'rgba(229, 223, 210, 0.6)';
    ctx.fillRect(botX - 3, botY + 12, 6, 12);

    // Soft warm lantern illumination on table
    const tableGlow = ctx.createRadialGradient(tx, ty, 5, tx, ty, tw * 0.8);
    tableGlow.addColorStop(0, 'rgba(240, 200, 120, 0.12)');
    tableGlow.addColorStop(1, 'rgba(240, 200, 120, 0)');
    ctx.fillStyle = tableGlow;
    ctx.beginPath();
    ctx.arc(tx, ty, tw * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDustMotes() {
    motes.forEach(m => {
      m.y += m.speedY;
      m.x += m.speedX;
      if (m.y < 0) { m.y = 1; m.x = Math.random(); }
      if (m.x < 0) m.x = 1;
      if (m.x > 1) m.x = 0;

      const px = m.x * W;
      const py = m.y * H;
      const alpha = m.alpha * (0.6 + 0.4 * Math.sin(t * 0.02 + m.x * 10));

      ctx.beginPath();
      ctx.arc(px, py, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(184, 193, 200, ${alpha})`;
      ctx.fill();
    });
  }

  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#080D14';
    ctx.fillRect(0, 0, W, H);

    drawRoom();
    drawDoor();
    drawSpiralStairs();
    drawTableAndObjects();
    drawDustMotes();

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
  window.Floor1Canvas = { init, stop };
})();
