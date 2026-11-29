/**
 * canvas-floor4.js — FLOOR 4: THE SIGNAL ROOM
 *
 * Paranormal radio transmission room:
 *   - Vintage maritime radio racks with vacuum tubes and dials
 *   - Circular green-phosphor radar display with rotating sweep
 *   - Oscilloscope waveform with static jitter
 *   - Tangled wires hanging from stone ceiling
 *   - Atmospheric green/amber cathode ray glow
 */

(function () {
  'use strict';

  const canvas = document.getElementById('floor4Canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let _stopped = false;
  let radarAngle = 0;
  let signalTuning = 404.0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth || 800;
    H = canvas.clientHeight || window.innerHeight || 600;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawRoom() {
    // Room background with warm amber & green cathode glow
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#04070d');
    bg.addColorStop(0.5, '#081018');
    bg.addColorStop(1, '#050a12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Stone walls
    for (let i = 0; i < 16; i++) {
      const y = H * (0.05 + i * 0.04);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.strokeStyle = `rgba(5, 10, 18, ${0.4 + (i % 2) * 0.15})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawRadioRacks() {
    // Left equipment rack
    const rx = W * 0.18;
    const ry = H * 0.28;
    const rw = W * 0.24;
    const rh = H * 0.48;

    ctx.fillStyle = '#0a131e';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = '#1a2838';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, rw, rh);

    // Rack panels
    for (let p = 0; p < 4; p++) {
      const py = ry + p * (rh / 4);
      ctx.strokeStyle = '#14202e';
      ctx.strokeRect(rx + 4, py + 4, rw - 8, (rh / 4) - 8);

      // Vacuum tubes glowing on top rack
      if (p === 0) {
        for (let tube = 0; tube < 4; tube++) {
          const tx = rx + 24 + tube * (rw * 0.22);
          const ty = py + 22;
          const tubeFlicker = 0.7 + 0.3 * Math.sin(t * 0.05 + tube * 2);

          // Glass dome
          ctx.fillStyle = 'rgba(30, 40, 50, 0.6)';
          ctx.fillRect(tx - 6, ty - 14, 12, 18);

          // Filament glow
          const fil = ctx.createRadialGradient(tx, ty - 5, 1, tx, ty - 5, 14);
          fil.addColorStop(0, `rgba(255, 160, 60, ${tubeFlicker})`);
          fil.addColorStop(0.5, `rgba(255, 120, 30, ${tubeFlicker * 0.4})`);
          fil.addColorStop(1, 'rgba(255, 120, 30, 0)');
          ctx.fillStyle = fil;
          ctx.beginPath();
          ctx.arc(tx, ty - 5, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawRadar() {
    // Circular green radar screen on right equipment desk
    const rX = W * 0.78;
    const rY = H * 0.45;
    const radius = Math.min(W * 0.12, 85);

    radarAngle += 0.02;

    // Bezel
    ctx.beginPath();
    ctx.arc(rX, rY, radius + 8, 0, Math.PI * 2);
    ctx.fillStyle = '#081016';
    ctx.fill();
    ctx.strokeStyle = '#1a2c3a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Phosphor screen
    ctx.save();
    ctx.beginPath();
    ctx.arc(rX, rY, radius, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#02150a';
    ctx.fillRect(rX - radius, rY - radius, radius * 2, radius * 2);

    // Range rings
    ctx.strokeStyle = 'rgba(70, 200, 110, 0.25)';
    ctx.lineWidth = 1;
    for (let ring = 1; ring <= 3; ring++) {
      ctx.beginPath();
      ctx.arc(rX, rY, (radius / 3) * ring, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(rX - radius, rY);
    ctx.lineTo(rX + radius, rY);
    ctx.moveTo(rX, rY - radius);
    ctx.lineTo(rX, rY + radius);
    ctx.stroke();

    // Rotating sweep wedge
    const sweepG = ctx.createConicGradient(radarAngle, rX, rY);
    sweepG.addColorStop(0, 'rgba(100, 255, 140, 0.55)');
    sweepG.addColorStop(0.12, 'rgba(100, 255, 140, 0.08)');
    sweepG.addColorStop(0.3, 'rgba(100, 255, 140, 0)');
    sweepG.addColorStop(1, 'rgba(100, 255, 140, 0)');
    ctx.fillStyle = sweepG;
    ctx.beginPath();
    ctx.arc(rX, rY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Radar blip (e.g. unknown target at 404 degrees)
    const blipDist = radius * 0.65;
    const blipAngle = 2.4;
    const blipX = rX + Math.cos(blipAngle) * blipDist;
    const blipY = rY + Math.sin(blipAngle) * blipDist;

    const angleDiff = Math.abs((radarAngle % (Math.PI * 2)) - blipAngle);
    if (angleDiff < 0.8) {
      const blipAlpha = 1 - (angleDiff / 0.8);
      ctx.beginPath();
      ctx.arc(blipX, blipY, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(160, 255, 180, ${blipAlpha})`;
      ctx.fill();
    }

    ctx.restore();
  }

  function drawOscilloscope() {
    // Oscilloscope in center-right
    const ox = W * 0.48;
    const oy = H * 0.32;
    const ow = W * 0.22;
    const oh = H * 0.16;

    ctx.fillStyle = '#061016';
    ctx.fillRect(ox, oy, ow, oh);
    ctx.strokeStyle = '#182b3a';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, ow, oh);

    // Green sine/static waveform
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 4, oy + 4, ow - 8, oh - 8);
    ctx.clip();

    ctx.strokeStyle = 'rgba(120, 240, 160, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();

    const freqDiff = Math.abs(signalTuning - 404.5);
    const isTuned = freqDiff < 0.2;

    for (let x = ox + 4; x < ox + ow - 4; x += 3) {
      const progress = (x - ox) / ow;
      let yVal = 0;
      if (isTuned) {
        // Clean modulated voice wave
        yVal = Math.sin(progress * 25 + t * 0.15) * 16 * Math.sin(progress * 4);
      } else {
        // Static erratic noise
        yVal = (Math.random() - 0.5) * 22 + Math.sin(progress * 60 + t * 0.2) * 6;
      }
      const y = oy + oh * 0.5 + yVal;
      if (x === ox + 4) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.restore();
  }

  function drawHangingWires() {
    // Tangled copper wires hanging from stone ceiling
    ctx.save();
    ctx.strokeStyle = 'rgba(25, 38, 52, 0.85)';
    ctx.lineWidth = 1.5;

    for (let w = 0; w < 6; w++) {
      const startX = W * (0.15 + w * 0.14);
      const endX = startX + (Math.sin(w) * 35);
      const endY = H * (0.35 + (w % 3) * 0.1);

      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.quadraticCurveTo(startX + (w % 2 === 0 ? 30 : -25), endY * 0.6, endX, endY);
      ctx.stroke();
    }
    ctx.restore();
  }

  function setFrequency(freq) {
    signalTuning = freq;
  }

  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    drawRoom();
    drawHangingWires();
    drawRadioRacks();
    drawRadar();
    drawOscilloscope();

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
  window.Floor4Canvas = { init, stop, setFrequency };
})();
