/**
 * canvas-exterior.js — ARRIVAL AT THE LIGHTHOUSE
 *
 * The visitor stands on a rocky shoreline, looking almost straight up.
 * The lighthouse DOMINATES the frame — it fills most of the vertical space.
 * Visual elements:
 *   – Massive lighthouse tower filling ~60% of frame height
 *   – Arched wooden door, visibly ajar with warm amber glow leaking out
 *   – Stone path leading from bottom-centre toward the door
 *   – Rough foreground boulders / wet rocks
 *   – Crashing surf at the base of the rocks (animated foam)
 *   – Rotating cold-blue beacon at top
 *   – Dense layered storm clouds
 *   – Fog banks drifting between viewer and lighthouse
 *   – Rain streaks
 *   – Warm window glow from several floors up
 */

(function () {
  'use strict';

  const canvas = document.getElementById('exteriorCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let raf;
  let t = 0;
  let _stopped = false;

  // ── Resize
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth || 800;
    H = canvas.clientHeight || window.innerHeight || 600;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ══════════════════════════════════════════════════
  // SKY — very dark, oppressive
  // ══════════════════════════════════════════════════
  function drawSky() {
    const sg = ctx.createLinearGradient(0, 0, 0, H * .62);
    sg.addColorStop(0,   '#020406');
    sg.addColorStop(.25, '#050a10');
    sg.addColorStop(.6,  '#080f1a');
    sg.addColorStop(1,   '#0d1824');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H * .62);
  }

  // ══════════════════════════════════════════════════
  // STORM CLOUDS — massive, low, pressing down
  // ══════════════════════════════════════════════════
  const cloudSeeds = [
    { y:.02, spd:.00006, op:.85, sx:1.9 },
    { y:.10, spd:.00010, op:.75, sx:1.6 },
    { y:.18, spd:.00014, op:.65, sx:1.3 },
    { y:.26, spd:.00007, op:.55, sx:2.1 },
    { y:.34, spd:.00005, op:.42, sx:2.6 },
    { y:.42, spd:.00009, op:.30, sx:1.8 },
  ];

  function drawClouds() {
    cloudSeeds.forEach(layer => {
      const offset = (t * layer.spd * W) % (W * 2);
      ctx.save();
      ctx.globalAlpha = layer.op;
      for (let p = -1; p <= 1; p++) {
        const ox = p * W * 2 - offset;
        _cloud(ox + W * .05, layer.y * H, layer.sx * 310, layer.sx * 95);
        _cloud(ox + W * .32, layer.y * H + H*.025, layer.sx * 260, layer.sx * 80);
        _cloud(ox + W * .62, layer.y * H - H*.01,  layer.sx * 340, layer.sx * 105);
        _cloud(ox + W * .9,  layer.y * H + H*.02,  layer.sx * 220, layer.sx * 75);
      }
      ctx.restore();
    });
  }

  function _cloud(cx, cy, rw, rh) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rw);
    g.addColorStop(0,   'rgba(70,85,98,.85)');
    g.addColorStop(.4,  'rgba(45,58,70,.55)');
    g.addColorStop(1,   'rgba(8,13,20,0)');
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  // ══════════════════════════════════════════════════
  // LIGHTHOUSE — DOMINANT. Fills ~65% of frame height.
  // ══════════════════════════════════════════════════
  let beamAngle = -Math.PI * .5;

  function drawLighthouse() {
    beamAngle += 0.004;

    const lhX    = W * .50;
    const groundY = H * .62;   // horizon / rock base level

    // Tower proportions — very tall, narrowing sharply (with mobile minimums)
    const baseW  = Math.max(W * .085, 38);   // wide base
    const topW   = Math.max(W * .030, 16);   // narrow top
    const towerH = Math.max(H * .65, 260);    // tall!
    const topY   = groundY - towerH;

    // ── BEAM (draw first so tower silhouette sits over its base)
    _drawBeam(lhX, topY + H * .028, beamAngle);

    // ── TOWER BODY
    ctx.save();
    // Slight texture: dark gradient across width
    const tg = ctx.createLinearGradient(lhX - baseW, 0, lhX + baseW, 0);
    tg.addColorStop(0,   '#040710');
    tg.addColorStop(.18, '#0c1420');
    tg.addColorStop(.5,  '#111d2a');
    tg.addColorStop(.82, '#0c1420');
    tg.addColorStop(1,   '#040710');
    ctx.beginPath();
    ctx.moveTo(lhX - baseW, groundY);
    ctx.lineTo(lhX - topW,  topY);
    ctx.lineTo(lhX + topW,  topY);
    ctx.lineTo(lhX + baseW, groundY);
    ctx.closePath();
    ctx.fillStyle = tg;
    ctx.fill();

    // Stone-texture horizontal lines
    for (let i = 0; i < 28; i++) {
      const fy = topY + (towerH * i) / 28;
      const fw = topW + (baseW - topW) * (i / 28);
      ctx.beginPath();
      ctx.moveTo(lhX - fw, fy);
      ctx.lineTo(lhX + fw, fy);
      ctx.strokeStyle = `rgba(4,7,16,${.35 + (i % 2) * .15})`;
      ctx.lineWidth = i % 3 === 0 ? 1.5 : .7;
      ctx.stroke();
    }
    ctx.restore();

    // ── WINDOWS (5 visible floors, warm amber glow)
    for (let i = 0; i < 5; i++) {
      const wy = topY + towerH * (.12 + i * .14);
      const frac = i / 28;
      const fw = topW + (baseW - topW) * ((towerH * (.12 + i*.14)) / towerH);
      const ww = fw * .55;
      const wh = ww * 1.7;

      // Window frame
      ctx.strokeStyle = 'rgba(60,50,30,.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(lhX - ww / 2, wy, ww, wh);

      // Amber glow from within
      const pulse = .18 + .06 * Math.sin(t * .006 + i * 1.4);
      const wg = ctx.createRadialGradient(lhX, wy + wh * .5, 0, lhX, wy + wh * .5, fw * 2.5);
      wg.addColorStop(0,   `rgba(240,200,120,${pulse})`);
      wg.addColorStop(.4,  `rgba(220,170,80,${pulse * .4})`);
      wg.addColorStop(1,   'rgba(220,170,80,0)');
      ctx.beginPath();
      ctx.ellipse(lhX, wy + wh * .5, fw * 2.5, wh * 1.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = wg;
      ctx.fill();
    }

    // ── LANTERN ROOM
    const capH = H * .042;
    const capW = topW * 1.85;
    // Cap box
    ctx.fillStyle = '#060b15';
    ctx.fillRect(lhX - capW, topY - capH, capW * 2, capH);
    // Railing
    ctx.fillStyle = 'rgba(90,110,130,.5)';
    ctx.fillRect(lhX - capW * 1.15, topY - capH - 2, capW * 2.3, 4);
    // Railing posts
    for (let p = -4; p <= 4; p++) {
      ctx.fillStyle = 'rgba(70,90,110,.4)';
      ctx.fillRect(lhX + p * (capW / 4) - 1, topY - capH - H * .02, 2, H * .02);
    }
    // Roof cone
    ctx.beginPath();
    ctx.moveTo(lhX - capW * .95, topY - capH);
    ctx.lineTo(lhX, topY - capH - H * .04);
    ctx.lineTo(lhX + capW * .95, topY - capH);
    ctx.closePath();
    ctx.fillStyle = '#040810';
    ctx.fill();
    // Cap border glow
    ctx.strokeStyle = 'rgba(155,200,232,.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(lhX - capW, topY - capH, capW * 2, capH);

    // ── DOOR (arched, ajar — lower portion of tower)
    _drawDoor(lhX, groundY, topW, towerH);
  }

  function _drawBeam(lhX, lhY, angle) {
    const beamLen = W * 1.8;
    const spread  = 0.06;

    for (const side of [-1, 1]) {
      const a1 = angle + side * spread;
      const a2 = angle + side * spread * .04;
      const x1 = lhX + Math.cos(a1) * beamLen;
      const y1 = lhY + Math.sin(a1) * beamLen;
      const x2 = lhX + Math.cos(a2) * beamLen;
      const y2 = lhY + Math.sin(a2) * beamLen;
      const g = ctx.createLinearGradient(lhX, lhY, (x1+x2)/2, (y1+y2)/2);
      g.addColorStop(0,   'rgba(155,200,232,.34)');
      g.addColorStop(.2,  'rgba(155,200,232,.16)');
      g.addColorStop(.6,  'rgba(155,200,232,.06)');
      g.addColorStop(1,   'rgba(155,200,232,0)');
      ctx.beginPath();
      ctx.moveTo(lhX, lhY);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    }

    // Core beam line
    const cx = lhX + Math.cos(angle) * beamLen * .7;
    const cy = lhY + Math.sin(angle) * beamLen * .7;
    const lineG = ctx.createLinearGradient(lhX, lhY, cx, cy);
    lineG.addColorStop(0,   'rgba(240,250,255,.75)');
    lineG.addColorStop(.3,  'rgba(155,200,232,.35)');
    lineG.addColorStop(1,   'rgba(155,200,232,0)');
    ctx.beginPath();
    ctx.moveTo(lhX, lhY);
    ctx.lineTo(cx, cy);
    ctx.strokeStyle = lineG;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Lens halo
    const haloR = 24 + 6 * Math.abs(Math.sin(t * .05));
    const halo = ctx.createRadialGradient(lhX, lhY, 0, lhX, lhY, haloR * 2.5);
    halo.addColorStop(0,   'rgba(240,250,255,.55)');
    halo.addColorStop(.3,  'rgba(155,200,232,.22)');
    halo.addColorStop(1,   'rgba(155,200,232,0)');
    ctx.beginPath();
    ctx.arc(lhX, lhY, haloR * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();
  }

  function _drawDoor(lhX, groundY, topW, towerH) {
    // Door proportions — lower 10% of tower
    const doorW = topW * 1.05;
    const doorH = towerH * .10;
    const doorY = groundY - doorH;
    const archR = doorW * .5;

    // ── Door frame / stone arch (slightly wider)
    ctx.beginPath();
    ctx.moveTo(lhX - doorW * .58, groundY);
    ctx.lineTo(lhX - doorW * .58, doorY + archR);
    ctx.quadraticCurveTo(lhX - doorW * .58, doorY - archR * .2, lhX, doorY - archR * .2);
    ctx.quadraticCurveTo(lhX + doorW * .58, doorY - archR * .2, lhX + doorW * .58, doorY + archR);
    ctx.lineTo(lhX + doorW * .58, groundY);
    ctx.closePath();
    ctx.fillStyle = '#1A2535';
    ctx.fill();

    // ── The door itself — slightly ajar (pivots right, left edge swings out)
    const ajarAngle = .18; // radians
    const doorXLeft  = lhX - doorW * .5;
    const doorXRight = lhX;
    // Left door panel (ajar — left edge swings toward viewer = drawn wider bottom)
    ctx.save();
    ctx.beginPath();
    // Simple perspective: left panel ajar
    const ajarOffset = doorW * .22; // how much the left edge juts out
    ctx.moveTo(lhX - doorW * .5 + ajarOffset, groundY);
    ctx.lineTo(lhX - doorW * .5 - ajarOffset * .15, doorY + archR * .4);
    ctx.quadraticCurveTo(lhX - doorW * .2, doorY - archR * .08, lhX, doorY + archR * .15);
    ctx.lineTo(lhX, groundY);
    ctx.closePath();

    const doorGrad = ctx.createLinearGradient(lhX - doorW * .5, 0, lhX, 0);
    doorGrad.addColorStop(0,   '#0a1118');
    doorGrad.addColorStop(.6,  '#12202e');
    doorGrad.addColorStop(1,   '#1a2d3f');
    ctx.fillStyle = doorGrad;
    ctx.fill();

    // Door planks (horizontal lines)
    for (let i = 0; i < 7; i++) {
      const py = doorY + archR * .5 + (doorH - archR * .5) * (i / 7);
      ctx.beginPath();
      ctx.moveTo(lhX - doorW * .48 + ajarOffset * (1 - i/7) * .3, py);
      ctx.lineTo(lhX - .5, py);
      ctx.strokeStyle = 'rgba(5,10,18,.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Door handle
    ctx.beginPath();
    ctx.arc(lhX - doorW * .15, doorY + doorH * .55, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(140,120,80,.6)';
    ctx.fill();
    ctx.restore();

    // ── Right panel (closed, receding into dark)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lhX, groundY);
    ctx.lineTo(lhX, doorY + archR * .15);
    ctx.quadraticCurveTo(lhX + doorW * .3, doorY - archR * .1, lhX + doorW * .5, doorY + archR * .4);
    ctx.lineTo(lhX + doorW * .5, groundY);
    ctx.closePath();
    ctx.fillStyle = '#080f18';
    ctx.fill();
    // Planks
    for (let i = 0; i < 7; i++) {
      const py = doorY + archR * .5 + (doorH - archR * .5) * (i / 7);
      ctx.beginPath();
      ctx.moveTo(lhX + 1, py);
      ctx.lineTo(lhX + doorW * .48, py);
      ctx.strokeStyle = 'rgba(5,10,18,.5)';
      ctx.lineWidth = .8;
      ctx.stroke();
    }
    ctx.restore();

    // ── Warm amber glow from the gap (ajar line)
    const glowX = lhX - doorW * .02;
    for (let g = 0; g < 3; g++) {
      const glow = ctx.createRadialGradient(glowX, doorY + doorH * .5, 0, glowX, doorY + doorH * .6, doorW * (1.4 - g * .3));
      const pulse = .22 + .08 * Math.sin(t * .007 + g);
      glow.addColorStop(0,   `rgba(255,210,120,${pulse - g * .05})`);
      glow.addColorStop(.3,  `rgba(240,180,80,${(pulse - g*.05) * .4})`);
      glow.addColorStop(1,   'rgba(240,160,60,0)');
      ctx.beginPath();
      ctx.ellipse(glowX, doorY + doorH * .6, doorW * (1.4 - g * .3), doorH * .9, 0, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }

    // Gap line (the opening crack)
    ctx.beginPath();
    ctx.moveTo(lhX - 1, doorY + archR * .2);
    ctx.lineTo(lhX - 1, groundY);
    const crackG = ctx.createLinearGradient(0, doorY + archR, 0, groundY);
    crackG.addColorStop(0,   'rgba(255,210,120,.55)');
    crackG.addColorStop(.5,  'rgba(240,190,100,.35)');
    crackG.addColorStop(1,   'rgba(255,210,120,.15)');
    ctx.strokeStyle = crackG;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // ══════════════════════════════════════════════════
  // STONE PATH — leads from bottom-centre toward door
  // ══════════════════════════════════════════════════
  function drawPath() {
    const lhX    = W * .50;
    const groundY = H * .62;

    // Path trapezoid — wide at bottom, narrow at door
    const pathWideHalf = W * .18;
    const pathNarrowHalf = W * .05;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lhX - pathWideHalf, H);
    ctx.lineTo(lhX - pathNarrowHalf, groundY + H * .01);
    ctx.lineTo(lhX + pathNarrowHalf, groundY + H * .01);
    ctx.lineTo(lhX + pathWideHalf, H);
    ctx.closePath();

    const pg = ctx.createLinearGradient(0, groundY, 0, H);
    pg.addColorStop(0,   '#1A2535');
    pg.addColorStop(.3,  '#161f2c');
    pg.addColorStop(1,   '#101824');
    ctx.fillStyle = pg;
    ctx.fill();

    // Stone paving lines (perspective-converging)
    const rows = 12;
    for (let i = 0; i <= rows; i++) {
      const frac = i / rows;
      const y = groundY + H * .01 + (H - groundY) * (1 - frac) * frac * 2.5;
      if (y > H) break;
      const hw = pathNarrowHalf + (pathWideHalf - pathNarrowHalf) * (1 - frac);
      ctx.beginPath();
      ctx.moveTo(lhX - hw, y);
      ctx.lineTo(lhX + hw, y);
      ctx.strokeStyle = `rgba(5,10,18,${.4 + frac * .3})`;
      ctx.lineWidth = frac < .5 ? .7 : 1.2;
      ctx.stroke();
    }

    // Central dividing line (worn away centre)
    ctx.beginPath();
    ctx.moveTo(lhX, groundY + H * .015);
    ctx.lineTo(lhX, H);
    ctx.strokeStyle = 'rgba(5,10,18,.2)';
    ctx.lineWidth = .5;
    ctx.setLineDash([6, 14]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  // ══════════════════════════════════════════════════
  // FOREGROUND ROCKS — massive, rough, wet
  // ══════════════════════════════════════════════════
  function drawRocks() {
    const hy    = H * .62;
    const lhX   = W * .5;

    // Main rock mass — left side (viewer's left, large boulder)
    _rockMass([
      [0,   H],
      [0,   hy + H*.04],
      [.08, hy - H*.01],
      [.14, hy + H*.02],
      [.19, hy - H*.04],
      [.25, hy - H*.02],
      [.29, hy + H*.03],
      [.33, hy - H*.015],
      [.37, hy + H*.02],
      [.42, hy - H*.005],
      [.44, hy + H*.04],
      [.47, hy - H*.025],  // near path edge
    ], hy);

    // Main rock mass — right side
    _rockMass([
      [.53, hy - H*.025],  // near path edge
      [.56, hy + H*.04],
      [.58, hy - H*.005],
      [.63, hy + H*.02],
      [.67, hy - H*.015],
      [.71, hy + H*.03],
      [.75, hy - H*.02],
      [.81, hy - H*.04],
      [.86, hy + H*.02],
      [.92, hy - H*.01],
      [.97, hy + H*.04],
      [1.0, H],
    ], hy);

    // Wet sheen on rocks
    for (let i = 0; i < 20; i++) {
      const rx = (.02 + i * .048) * W;
      const ry = hy + (i % 3 === 0 ? -H*.028 : H*.01);
      if (rx > W * .44 && rx < W * .56) continue; // skip path
      const rw = W * .028 + Math.sin(i) * W * .01;
      const sg = ctx.createRadialGradient(rx, ry, 0, rx, ry, rw);
      const shimmer = .08 + .06 * Math.abs(Math.sin(t * .003 + i));
      sg.addColorStop(0,   `rgba(155,200,232,${shimmer})`);
      sg.addColorStop(1,   'rgba(155,200,232,0)');
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, H * .004, 0, 0, Math.PI * 2);
      ctx.fillStyle = sg;
      ctx.fill();
    }
  }

  function _rockMass(pts, hy) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * W, H);
    pts.forEach(([rx, ry]) => ctx.lineTo(rx * W, ry));
    ctx.lineTo(pts[pts.length - 1][0] * W, H);
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, hy - H * .05, 0, hy + H * .07);
    rg.addColorStop(0,   '#1e2d3e');
    rg.addColorStop(.4,  '#162030');
    rg.addColorStop(1,   '#0d1824');
    ctx.fillStyle = rg;
    ctx.fill();
  }

  // ══════════════════════════════════════════════════
  // OCEAN / SURF — waves crashing, foam at rock base
  // ══════════════════════════════════════════════════
  function drawOcean() {
    const hy = H * .62;

    // Ocean body (behind rocks — just a sliver at horizon)
    const og = ctx.createLinearGradient(0, hy - H*.04, 0, hy + H*.02);
    og.addColorStop(0,   '#0d1824');
    og.addColorStop(.5,  '#0a1420');
    og.addColorStop(1,   '#080d14');
    ctx.fillStyle = og;
    ctx.fillRect(0, hy - H*.04, W, H * .06);

    // Wave at horizon
    ctx.beginPath();
    ctx.moveTo(0, hy);
    for (let x = 0; x <= W; x += 4) {
      const y = hy
        + Math.sin(x * .006 + t * .0007) * H * .008
        + Math.sin(x * .011 + t * .0005) * H * .004;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, hy - H * .04);
    ctx.lineTo(0, hy - H * .04);
    ctx.closePath();
    ctx.fillStyle = '#0a1420';
    ctx.fill();

    // Surf / foam — animated along rock line
    for (let i = 0; i < 12; i++) {
      const fx = (.03 + i * .085) * W;
      if (fx > W * .43 && fx < W * .57) continue; // skip path
      const fy = H * .62 + (i % 2 === 0 ? -H * .02 : H * .005);
      const fPhase = t * .0015 + i * 0.8;
      const fAmt = Math.max(0, Math.sin(fPhase));
      if (fAmt < .15) continue;

      const fw = W * (.035 + Math.sin(i * 1.4) * .012) * fAmt;
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fw);
      fg.addColorStop(0,   `rgba(184,210,232,${fAmt * .35})`);
      fg.addColorStop(.4,  `rgba(155,190,215,${fAmt * .15})`);
      fg.addColorStop(1,   'rgba(155,200,232,0)');
      ctx.beginPath();
      ctx.ellipse(fx, fy, fw, H * .007, 0, 0, Math.PI * 2);
      ctx.fillStyle = fg;
      ctx.fill();
    }
  }

  // ══════════════════════════════════════════════════
  // FOG BANKS — between viewer and lighthouse
  // ══════════════════════════════════════════════════
  const fogBanks = Array.from({ length: 10 }, (_, i) => ({
    x:     Math.random(),
    y:     .30 + Math.random() * .45,
    w:     .35 + Math.random() * .55,
    h:     .07 + Math.random() * .10,
    spd:   (.00005 + Math.random() * .00009) * (i % 2 ? 1 : -1),
    alpha: .06 + Math.random() * .10,
    drift: Math.random() * Math.PI * 2,
  }));

  function drawFog() {
    fogBanks.forEach((f, i) => {
      f.x += f.spd;
      if (f.x > 1.6)  f.x = -.6;
      if (f.x < -.6) f.x = 1.6;
      const dy = Math.sin(t * .0003 + f.drift) * H * .015;
      const fg = ctx.createRadialGradient(f.x*W, f.y*H+dy, 0, f.x*W, f.y*H+dy, f.w*W);
      fg.addColorStop(0,   `rgba(184,193,200,${f.alpha})`);
      fg.addColorStop(.55, `rgba(184,193,200,${f.alpha * .4})`);
      fg.addColorStop(1,   'rgba(184,193,200,0)');
      ctx.beginPath();
      ctx.ellipse(f.x*W, f.y*H+dy, f.w*W, f.h*H, 0, 0, Math.PI*2);
      ctx.fillStyle = fg;
      ctx.fill();
    });
  }

  // ══════════════════════════════════════════════════
  // RAIN STREAKS
  // ══════════════════════════════════════════════════
  const rain = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: .012 + Math.random() * .018,
    spd: .0018 + Math.random() * .0022,
    alpha: .03 + Math.random() * .05,
    drift: .0002 + Math.random() * .0003,
  }));

  function drawRain() {
    rain.forEach(r => {
      r.y += r.spd;
      r.x += r.drift;
      if (r.y > 1) { r.y = 0; r.x = Math.random(); }
      ctx.beginPath();
      ctx.moveTo(r.x * W, r.y * H);
      ctx.lineTo(r.x * W + W * .002, r.y * H + r.len * H);
      ctx.strokeStyle = `rgba(155,200,232,${r.alpha})`;
      ctx.lineWidth = .5;
      ctx.stroke();
    });
  }

  // ══════════════════════════════════════════════════
  // HORIZON HAZE
  // ══════════════════════════════════════════════════
  function drawHaze() {
    const hy = H * .62;
    const hg = ctx.createLinearGradient(0, hy - H*.1, 0, hy + H*.04);
    hg.addColorStop(0,   'rgba(184,193,200,0)');
    hg.addColorStop(.35, 'rgba(105,119,131,.14)');
    hg.addColorStop(.75, 'rgba(16,28,43,.55)');
    hg.addColorStop(1,   'rgba(16,28,43,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, hy - H*.1, W, H * .14);
  }

  // ══════════════════════════════════════════════════
  // RENDER LOOP
  // ══════════════════════════════════════════════════
  function render() {
    if (_stopped) return;
    t++;
    ctx.clearRect(0, 0, W, H);

    drawSky();
    drawClouds();
    drawOcean();     // behind rocks
    drawPath();      // stone path (before rocks so rocks overlap edges)
    drawRocks();
    drawLighthouse();// tower over everything (draws beam internally first)
    drawFog();       // fog in front of lighthouse
    drawRain();
    drawHaze();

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
  window.ExteriorCanvas = { init, stop };
})();
