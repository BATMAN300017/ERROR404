/**
 * canvas-floor2.js — FLOOR 2: THE STAIRCASE
 *
 * Narrow spiral staircase with weathered stone walls:
 *   - Tight vertical curved stone well
 *   - Continuous stone steps spiraling up through the center
 *   - Slit arrow window showing driving rain and sweep of lighthouse beam
 *   - Scratched markings & tally lines on the curving wall
 *   - Floating dust particles and cold blue ambient mist
 */

(function () {
  'use strict';

  const canvas = document.getElementById('floor2Canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let _stopped = false;
  let climbOffset = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth || 800;
    H = canvas.clientHeight || window.innerHeight || 600;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawStairwell() {
    // Deep stone well background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#04070d');
    bg.addColorStop(0.3, '#091018');
    bg.addColorStop(0.7, '#0e1722');
    bg.addColorStop(1, '#05090f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Stone curving cylinder outlines on left & right
    const wallLeft = ctx.createLinearGradient(0, 0, W * 0.35, 0);
    wallLeft.addColorStop(0, '#060b12');
    wallLeft.addColorStop(0.7, '#131e2b');
    wallLeft.addColorStop(1, 'rgba(19, 30, 43, 0)');
    ctx.fillStyle = wallLeft;
    ctx.fillRect(0, 0, W * 0.35, H);

    const wallRight = ctx.createLinearGradient(W, 0, W * 0.65, 0);
    wallRight.addColorStop(0, '#060b12');
    wallRight.addColorStop(0.7, '#131e2b');
    wallRight.addColorStop(1, 'rgba(19, 30, 43, 0)');
    ctx.fillStyle = wallRight;
    ctx.fillRect(W * 0.65, 0, W * 0.35, H);

    // Horizontal curved mortar seams
    for (let i = 0; i < 22; i++) {
      const y = (i * (H / 20) + (climbOffset * 0.5)) % H;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(W * 0.5, y + 15, W, y);
      ctx.strokeStyle = `rgba(5, 10, 18, ${0.4 + (i % 2) * 0.2})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawSlitWindow() {
    // Narrow slit window in the left stone wall
    const wx = W * 0.18;
    const wy = H * 0.32;
    const ww = W * 0.045;
    const wh = H * 0.22;

    // Window recess
    ctx.fillStyle = '#020508';
    ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

    // Sky outside with beam sweep
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, ww, wh);
    ctx.clip();

    // Dark tempest sky
    const skyG = ctx.createLinearGradient(0, wy, 0, wy + wh);
    skyG.addColorStop(0, '#040810');
    skyG.addColorStop(1, '#0e1c2b');
    ctx.fillStyle = skyG;
    ctx.fillRect(wx, wy, ww, wh);

    // Cold blue lighthouse beam rotating past window
    const beamPhase = (t * 0.008) % (Math.PI * 2);
    const beamBrightness = Math.max(0, Math.sin(beamPhase));
    if (beamBrightness > 0.05) {
      const beamG = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      beamG.addColorStop(0, `rgba(155, 200, 232, ${beamBrightness * 0.75})`);
      beamG.addColorStop(1, 'rgba(155, 200, 232, 0)');
      ctx.fillStyle = beamG;
      ctx.fillRect(wx, wy, ww, wh);
    }

    // Driving rain streaks through slit
    for (let r = 0; r < 8; r++) {
      const rx = wx + ((t * 2 + r * 12) % ww);
      const ry = wy + ((t * 4 + r * 18) % wh);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + 10);
      ctx.strokeStyle = 'rgba(184, 210, 232, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.restore();

    // Iron cross-bars
    ctx.strokeStyle = '#101720';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh * 0.5);
    ctx.lineTo(wx + ww, wy + wh * 0.5);
    ctx.stroke();

    // Cold blue spill onto stone floor
    if (beamBrightness > 0.1) {
      const spill = ctx.createRadialGradient(wx + ww, wy + wh * 0.7, 0, wx + ww, wy + wh * 0.7, W * 0.25);
      spill.addColorStop(0, `rgba(155, 200, 232, ${beamBrightness * 0.18})`);
      spill.addColorStop(1, 'rgba(155, 200, 232, 0)');
      ctx.fillStyle = spill;
      ctx.fillRect(wx, wy, W * 0.25, H * 0.4);
    }
  }

  function drawSpiralSteps() {
    // Winding staircase steps through central column
    const stepsCount = 14;
    const centerX = W * 0.52;

    for (let s = 0; s < stepsCount; s++) {
      const normS = s / stepsCount;
      const angle = (normS * Math.PI * 1.8) + (t * 0.001) + (climbOffset * 0.02);
      const y = H * (0.85 - normS * 0.75);

      const stepW = W * 0.32;
      const stepH = 10;
      const stepX = centerX + Math.sin(angle) * (W * 0.14) - stepW * 0.5;

      // Stone tread
      ctx.fillStyle = `rgba(22, 34, 48, ${0.9 - normS * 0.4})`;
      ctx.fillRect(stepX, y, stepW, stepH);

      // Tread highlight edge
      ctx.fillStyle = `rgba(155, 200, 232, ${0.12 - normS * 0.06})`;
      ctx.fillRect(stepX, y, stepW, 1.5);

      // Riser
      ctx.fillStyle = `rgba(9, 15, 23, ${0.9 - normS * 0.35})`;
      ctx.fillRect(stepX, y + stepH, stepW, 16);

      // Central pillar core
      ctx.fillStyle = '#060a10';
      ctx.fillRect(centerX - 8, y - 5, 16, 30);
    }

    // Outer spiral iron rail
    ctx.beginPath();
    for (let s = 0; s < stepsCount; s++) {
      const normS = s / stepsCount;
      const angle = (normS * Math.PI * 1.8) + (t * 0.001) + (climbOffset * 0.02);
      const y = H * (0.85 - normS * 0.75) - 22;
      const rx = centerX + Math.sin(angle) * (W * 0.14) + (W * 0.16);
      if (s === 0) ctx.moveTo(rx, y);
      else ctx.lineTo(rx, y);
    }
    ctx.strokeStyle = 'rgba(90, 105, 118, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Top ascension void (leads to Floor 3)
    const topVoid = ctx.createRadialGradient(W * 0.5, H * 0.08, 0, W * 0.5, H * 0.08, W * 0.28);
    topVoid.addColorStop(0, '#020408');
    topVoid.addColorStop(0.6, '#060b12');
    topVoid.addColorStop(1, 'rgba(6, 11, 18, 0)');
    ctx.fillStyle = topVoid;
    ctx.fillRect(W * 0.2, 0, W * 0.6, H * 0.22);
  }

  function drawWallScratches() {
    // Tally marks and scratched runes on the right stone wall
    const sx = W * 0.78;
    const sy = H * 0.48;

    ctx.save();
    ctx.strokeStyle = 'rgba(184, 193, 200, 0.22)';
    ctx.lineWidth = 1;

    // 4 vertical tallies + 1 diagonal strike
    for (let group = 0; group < 3; group++) {
      const gx = sx + group * 28;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(gx + i * 5, sy);
        ctx.lineTo(gx + i * 5, sy + 18);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(gx - 2, sy + 15);
      ctx.lineTo(gx + 18, sy + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    drawStairwell();
    drawSlitWindow();
    drawSpiralSteps();
    drawWallScratches();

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

  function advanceSteps() {
    climbOffset += 12;
  }

  window.addEventListener('resize', resize);
  window.Floor2Canvas = { init, stop, advanceSteps };
})();
