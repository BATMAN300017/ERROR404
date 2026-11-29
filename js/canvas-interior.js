/**
 * canvas-interior.js — LIGHTHOUSE INTERIOR (Ground floor)
 *
 * The visitor has just stepped inside. The interior is narrow, circular,
 * cold stone walls. A winding staircase ascends into darkness above.
 * Scratched writing on the walls. A single oil lantern flickers.
 * Rain heard but not seen. The door is shut behind them.
 */

(function () {
  'use strict';

  const canvas = document.getElementById('interiorCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let _stopped = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ── Circular stone-wall room
  function drawRoom() {
    // Floor
    const fg = ctx.createLinearGradient(0, H * .7, 0, H);
    fg.addColorStop(0,   '#131e2c');
    fg.addColorStop(.5,  '#0f1a28');
    fg.addColorStop(1,   '#0a1320');
    ctx.fillStyle = fg;
    ctx.fillRect(0, H * .7, W, H * .3);

    // Stone wall — curved arc (inside of cylinder)
    const wallG = ctx.createRadialGradient(W*.5, H*.5, W*.15, W*.5, H*.5, W*.85);
    wallG.addColorStop(0,   '#1a2535');
    wallG.addColorStop(.55, '#141e2d');
    wallG.addColorStop(.85, '#0e1824');
    wallG.addColorStop(1,   '#080d14');
    ctx.fillStyle = wallG;
    ctx.fillRect(0, 0, W, H * .72);

    // Stone horizontal courses
    for (let i = 0; i < 20; i++) {
      const y = H * .08 + (H * .62) * (i / 20);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.strokeStyle = `rgba(5,10,18,${.25 + (i%2)*.12})`;
      ctx.lineWidth = i % 4 === 0 ? 1.2 : .6;
      ctx.stroke();
    }

    // Vertical mortar lines (curved inside cylinder look)
    for (let j = 0; j < 8; j++) {
      const x = W * (j / 8);
      const curve = Math.sin((j / 8) * Math.PI) * W * .04;
      ctx.beginPath();
      ctx.moveTo(x + curve * .5, 0);
      ctx.quadraticCurveTo(x + curve, H * .35, x + curve * .3, H * .72);
      ctx.strokeStyle = 'rgba(5,10,18,.2)';
      ctx.lineWidth = .6;
      ctx.stroke();
    }

    // Floor boards
    for (let k = 0; k < 10; k++) {
      const y = H * (.72 + k * .028);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.strokeStyle = `rgba(5,10,18,${.3 + k * .02})`;
      ctx.lineWidth = k % 3 === 0 ? 1 : .5;
      ctx.stroke();
    }
  }

  // ── Staircase spiral ascending into dark above
  function drawStairs() {
    const cx = W * .72;
    const baseY = H * .7;
    // Simple perspective staircase on right side
    ctx.save();
    ctx.globalAlpha = .85;
    for (let s = 0; s < 10; s++) {
      const sy = baseY - s * H * .045;
      const sw = W * (.15 - s * .01);
      const sx = cx - sw * .5 + s * W * .015;
      // Tread
      ctx.fillStyle = `rgba(10,18,30,${.9 - s * .05})`;
      ctx.fillRect(sx, sy, sw, 5);
      // Riser
      ctx.fillStyle = `rgba(6,12,22,${.8 - s * .04})`;
      ctx.fillRect(sx, sy + 5, sw, H * .04 - 5);
      // Edge highlight
      ctx.fillStyle = `rgba(100,130,160,${.08 - s * .006})`;
      ctx.fillRect(sx, sy, sw, 1.5);
    }
    // Dark void above stairs
    const vg = ctx.createLinearGradient(cx, H * .3, cx, H * .62);
    vg.addColorStop(0,   '#020406');
    vg.addColorStop(1,   'rgba(2,4,6,0)');
    ctx.fillStyle = vg;
    ctx.fillRect(cx - W * .1, H * .30, W * .25, H * .32);
    ctx.restore();
  }

  // ── Lantern — amber flicker on left side
  function drawLantern() {
    const lx = W * .22;
    const ly = H * .45;
    const flicker = .85 + .15 * Math.sin(t * .08 + Math.sin(t * .13));

    // Lantern body (simple rectangle)
    ctx.fillStyle = 'rgba(60,50,30,.7)';
    ctx.fillRect(lx - 8, ly - 14, 16, 20);
    ctx.strokeStyle = 'rgba(100,80,40,.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - 8, ly - 14, 16, 20);

    // Flame
    const flame = ctx.createRadialGradient(lx, ly - 10, 0, lx, ly - 10, 6);
    flame.addColorStop(0,   `rgba(255,220,100,${flicker})`);
    flame.addColorStop(.5,  `rgba(255,160,50,${flicker * .6})`);
    flame.addColorStop(1,   'rgba(255,120,30,0)');
    ctx.beginPath();
    ctx.ellipse(lx, ly - 10, 4, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = flame;
    ctx.fill();

    // Warm glow radius
    for (let g = 0; g < 4; g++) {
      const gr = 40 + g * 55;
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, gr);
      glow.addColorStop(0,   `rgba(255,180,80,${flicker * (.10 - g * .02)})`);
      glow.addColorStop(1,   'rgba(255,160,60,0)');
      ctx.beginPath();
      ctx.arc(lx, ly, gr, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }
  }

  // ── Door behind (closed now, faint light seam)
  function drawDoorBehind() {
    const dx = W * .5;
    const dy = H * .68;
    const dw = W * .14;
    const dh = H * .18;

    // Door frame
    ctx.fillStyle = '#0d1824';
    ctx.fillRect(dx - dw / 2 - 4, dy - dh - 4, dw + 8, dh + 4);
    // Door surface
    ctx.fillStyle = '#080f1a';
    ctx.fillRect(dx - dw / 2, dy - dh, dw, dh);
    // Arch
    ctx.beginPath();
    ctx.arc(dx, dy - dh, dw / 2, Math.PI, 0);
    ctx.fillStyle = '#080f1a';
    ctx.fill();
    // Hair-thin light crack at bottom (outside glow seeping in)
    const crackG = ctx.createLinearGradient(dx - dw / 2, 0, dx + dw / 2, 0);
    crackG.addColorStop(0,   'rgba(155,200,232,0)');
    crackG.addColorStop(.5,  'rgba(155,200,232,.12)');
    crackG.addColorStop(1,   'rgba(155,200,232,0)');
    ctx.fillStyle = crackG;
    ctx.fillRect(dx - dw / 2, dy - 1.5, dw, 2);
    // Planks
    for (let p = 0; p < 5; p++) {
      ctx.strokeStyle = 'rgba(5,10,18,.35)';
      ctx.lineWidth = .6;
      ctx.beginPath();
      ctx.moveTo(dx - dw / 2, dy - dh + (dh * p / 5));
      ctx.lineTo(dx + dw / 2, dy - dh + (dh * p / 5));
      ctx.stroke();
    }
  }

  // ── Scratched wall inscription on right wall
  function drawWallText() {
    // Rendered as a subtle texture — actual text shown in HTML overlay
    // But we can add scratch marks suggestion
    const wx = W * .62;
    const wy = H * .32;
    for (let s = 0; s < 8; s++) {
      ctx.beginPath();
      ctx.moveTo(wx + s * 3 - 12, wy + s * 2);
      ctx.lineTo(wx + s * 3 + 18, wy + s * 2 + 6);
      ctx.strokeStyle = `rgba(140,160,180,${.04 + s * .005})`;
      ctx.lineWidth = .6;
      ctx.stroke();
    }
  }

  // ── Render loop
  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    // Fill base dark
    ctx.fillStyle = '#080D14';
    ctx.fillRect(0, 0, W, H);

    drawRoom();
    drawDoorBehind();
    drawLantern();
    drawStairs();
    drawWallText();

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
  window.InteriorCanvas = { init, stop };
})();
