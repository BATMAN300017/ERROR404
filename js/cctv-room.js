/**
 * cctv-room.js — Abandoned Floor V Lighthouse CCTV Monitoring Station
 *
 * Builds the weathered 1980s/90s analog surveillance console, cabling, racks,
 * switches, dusty equipment, faint blue CRT lighting, and 10 asymmetric curved-glass
 * CRT monitors with unique procedural live feeds, signal dropouts, and the secret exit monitor.
 */

import * as THREE from '/js/vendor/three.module.js';

function createCurvedCRTScreenGeometry(width, height, bulge = 0.045) {
  const geo = new THREE.PlaneGeometry(width, height, 10, 8);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hh = height * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / hw;
    const y = pos.getY(i) / hh;
    const radial = Math.max(0, 1 - (x * x * 0.65 + y * y * 0.65));
    pos.setZ(i, radial * bulge);
  }
  geo.computeVertexNormals();
  return geo;
}

export class CCTVRoomStation {
  constructor(lighthouseGroup, sharedMaterials = {}) {
    this.parent = lighthouseGroup;
    this.woodMat = sharedMaterials.woodMat || new THREE.MeshStandardMaterial({ color: 0x3b3028, roughness: 0.92, metalness: 0.0 });
    this.ironMat = sharedMaterials.ironMat || new THREE.MeshStandardMaterial({ color: 0x161c22, roughness: 0.72, metalness: 0.45 });
    this.brassMat = sharedMaterials.brassMat || new THREE.MeshStandardMaterial({ color: 0x997938, roughness: 0.45, metalness: 0.72 });

    this.group = new THREE.Group();
    this.monitors = [];
    this.heroMonitor = null;
    this.heroScreenMesh = null;
    this.exitUnlocked = false;
    this.exitPhase = 0; // 0 = static, 1 = "AN EXIT HAS BEEN FOUND.", 2 = + "YOU CAN LEAVE THIS PLACE."
    this.customHeroLines = null;
    this.lastHeroRedraw = -1;
    this.frameCounter = 0;
    this.crtFillLights = [];
    this.statusLeds = [];

    this.buildStationArchitecture();
    this.buildMonitorWall();
    this.parent.add(this.group);
  }

  buildStationArchitecture() {
    // Weathered slate-grey enameled CRT chassis & rusted steel desk materials
    this.casingMat = new THREE.MeshStandardMaterial({
      color: 0x252a30,
      roughness: 0.88,
      metalness: 0.16,
      envMapIntensity: 0.14
    });
    this.bezelMat = new THREE.MeshStandardMaterial({
      color: 0x11151a,
      roughness: 0.82,
      metalness: 0.12,
      envMapIntensity: 0.12
    });
    const dustyDeskTopMat = new THREE.MeshStandardMaterial({
      color: 0x29241f,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.08
    });
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e12,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.08
    });

    // 1. Curved Worn Surveillance Control Desk sitting on Lantern Floor (y = 45.35)
    const deskY = 46.18;
    const deskSegments = [
      { x: 0.0, z: -3.28, w: 3.1, d: 1.25, ry: 0.0 },
      { x: -2.28, z: -2.65, w: 2.15, d: 1.15, ry: 0.34 },
      { x: 2.28, z: -2.65, w: 2.15, d: 1.15, ry: -0.34 }
    ];

    deskSegments.forEach((seg) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.11, seg.d), dustyDeskTopMat);
      top.position.set(seg.x, deskY, seg.z);
      top.rotation.y = seg.ry;
      top.receiveShadow = true;
      top.castShadow = true;
      this.group.add(top);

      // Rusted frame legs & modesty panel
      const panel = new THREE.Mesh(new THREE.BoxGeometry(seg.w * 0.92, 0.82, 0.08), this.ironMat);
      panel.position.set(seg.x, deskY - 0.44, seg.z);
      panel.rotation.y = seg.ry;
      this.group.add(panel);
    });

    // 2. Stepped Industrial Steel Shelving / Backplate Rack behind monitors
    [-1.4, 0.0, 1.4, -2.5, 2.5].forEach((px, idx) => {
      const zOff = Math.abs(px) > 1.8 ? -2.92 : -3.72;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.14), this.ironMat);
      post.position.set(px, 47.2, zOff);
      this.group.add(post);

      if (idx % 2 === 0) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.72), this.casingMat);
        brace.position.set(px, 47.42 + (idx === 1 ? 0 : 0.1), zOff + 0.3);
        this.group.add(brace);
      }
    });

    // 3. Dusty Analog Control Deck Box + Switcher Bank + Toggle Switches on Desktop Center-Left
    const switcherChassis = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 0.62), this.casingMat);
    switcherChassis.position.set(-0.9, deskY + 0.16, -2.95);
    switcherChassis.rotation.x = 0.22;
    this.group.add(switcherChassis);

    const exitDeckBox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.19, 0.56), this.casingMat);
    exitDeckBox.position.set(0.32, deskY + 0.14, -2.88);
    exitDeckBox.rotation.x = 0.18;
    this.group.add(exitDeckBox);

    // Physical row of corroded brass toggle switches + rotary knobs
    for (let s = 0; s < 8; s++) {
      const tog = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.06, 6), this.brassMat);
      tog.position.set(-1.38 + s * 0.14, deskY + 0.29, -2.84);
      tog.rotation.x = (s % 2 === 0 ? 0.35 : -0.35);
      this.group.add(tog);

      const ledColor = s === 5 ? 0x38bdf8 : (s % 3 === 0 ? 0xcc3322 : 0xd98a2b);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 6, 6),
        new THREE.MeshBasicMaterial({ color: ledColor, fog: false })
      );
      led.position.set(-1.38 + s * 0.14, deskY + 0.28, -2.96);
      this.group.add(led);
      this.statusLeds.push({ mesh: led, baseColor: ledColor, phase: s * 1.1 });
    }

    // Reel tape / dusty VCR recorder sitting at right desk edge
    const vcr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.58), this.casingMat);
    vcr.position.set(2.05, deskY + 0.16, -2.55);
    vcr.rotation.y = -0.34;
    this.group.add(vcr);

    // 4. Coiled & Hanging Black Surveillance Cables crisscrossing overhead and under console
    const cableCurves = [
      [new THREE.Vector3(-2.6, 47.4, -3.1), new THREE.Vector3(-1.9, 46.05, -2.75), new THREE.Vector3(-1.2, 46.28, -3.25)],
      [new THREE.Vector3(-1.1, 48.2, -3.55), new THREE.Vector3(-0.6, 46.15, -3.15), new THREE.Vector3(0.0, 46.25, -3.45)],
      [new THREE.Vector3(0.2, 47.9, -3.62), new THREE.Vector3(0.85, 45.95, -2.88), new THREE.Vector3(1.5, 46.3, -3.2)],
      [new THREE.Vector3(1.6, 47.7, -3.45), new THREE.Vector3(2.2, 45.85, -2.45), new THREE.Vector3(2.55, 46.25, -2.7)],
      [new THREE.Vector3(-2.4, 48.7, -2.95), new THREE.Vector3(-1.2, 49.05, -3.52), new THREE.Vector3(0.1, 48.85, -3.65)],
      [new THREE.Vector3(0.1, 48.85, -3.65), new THREE.Vector3(1.3, 49.1, -3.42), new THREE.Vector3(2.5, 48.25, -2.9)]
    ];
    cableCurves.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.024, 6, false), cableMat);
      this.group.add(cable);
    });

    // 5. Faint Cold Blue CRT Spill Lighting illuminating dark console & dusty floor
    const crtGlowL = new THREE.PointLight(0x4b93d6, 3.2, 10.5, 1.4);
    crtGlowL.position.set(-1.35, 47.4, -2.05);
    const crtGlowR = new THREE.PointLight(0x4b93d6, 3.2, 10.5, 1.4);
    crtGlowR.position.set(1.25, 47.4, -2.05);
    const heroGlow = new THREE.PointLight(0x58b8eb, 1.4, 7.0, 1.45);
    heroGlow.position.set(0.0, 47.15, -2.35);
    this.group.add(crtGlowL, crtGlowR, heroGlow);
    this.crtFillLights.push(crtGlowL, crtGlowR, heroGlow);
  }

  createLabelPlateTexture(text) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#181d22';
    ctx.fillRect(0, 0, 256, 48);
    ctx.strokeStyle = '#3b4552';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 44);
    ctx.fillStyle = '#9aa8b8';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 25);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildCRTMonitor(spec) {
    const monGroup = new THREE.Group();
    monGroup.position.set(spec.x, spec.y, spec.z);
    monGroup.rotation.set(spec.rx || 0, spec.ry || 0, spec.rz || 0);

    const w = spec.w;
    const h = spec.h;
    const depth = spec.depth || (w * 0.72);

    // Outer boxy cabinet chassis + tapered rear CRT neck housing
    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.14, h + 0.16, depth * 0.68),
      this.casingMat
    );
    cabinet.position.z = -depth * 0.34;
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    monGroup.add(cabinet);

    const neck = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.62, h * 0.58, depth * 0.38),
      this.casingMat
    );
    neck.position.z = -depth * 0.78;
    monGroup.add(neck);

    // Recessed inner dark plastic CRT bezel frame around convex glass
    const bezelRim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05),
      this.bezelMat
    );
    bezelRim.position.z = -0.015;
    monGroup.add(bezelRim);

    // Rotary adjustment knobs at bottom right bezel strip
    for (let k = 0; k < 2; k++) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.028, 10), this.brassMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(w * 0.36 - k * 0.06, -h * 0.48 - 0.01, 0.015);
      monGroup.add(knob);
    }

    // Dynamic Offscreen Canvas Feed
    const canvas = document.createElement('canvas');
    canvas.width = spec.resW || 256;
    canvas.height = spec.resH || 192;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;

    const screenGeo = createCurvedCRTScreenGeometry(w - 0.05, h - 0.05, spec.bulge || 0.036);
    const screenMat = new THREE.MeshBasicMaterial({
      map: tex,
      toneMapped: false
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = 0.014;
    monGroup.add(screenMesh);

    // Subdued glass reflection sheen shell right above phosphor (ultra-subtle specular curvature)
    const glassShell = new THREE.Mesh(
      screenGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x101c28,
        roughness: 0.22,
        metalness: 0.0,
        transparent: true,
        opacity: 0.14,
        envMapIntensity: 0.35
      })
    );
    glassShell.position.z = 0.021;
    monGroup.add(glassShell);

    // Optional physical nameplate tag underneath
    if (spec.plate) {
      const plateTex = this.createLabelPlateTexture(spec.plate);
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(0.68, w * 0.68), 0.11),
        new THREE.MeshBasicMaterial({ map: plateTex })
      );
      plate.position.set(-w * 0.1, -h * 0.5 - 0.06, 0.015);
      monGroup.add(plate);
    }

    this.group.add(monGroup);

    const monitorObj = {
      spec,
      group: monGroup,
      canvas,
      ctx,
      texture: tex,
      screenMesh,
      signalLostUntil: 0,
      nextSignalDrop: 3.5 + Math.random() * 8.0
    };
    this.monitors.push(monitorObj);
    return monitorObj;
  }

  buildMonitorWall() {
    // 10 asymmetrically sized old CRT displays forming a curved abandoned surveillance bank
    const specs = [
      { id: 'beach',    plate: 'CAM 01 · BEACH',    x: -2.48, y: 46.78, z: -2.48, w: 0.96, h: 0.72, ry: 0.36,  rz: 0.012, canDrop: true },
      { id: 'ship',     plate: 'CAM 02 · SHIPS',    x: -2.64, y: 47.58, z: -2.56, w: 0.80, h: 0.62, ry: 0.32,  rz: -0.02, canDrop: true },
      { id: 'tower',    plate: 'CAM 08 · EXTERIOR', x: -2.35, y: 48.28, z: -2.72, w: 0.72, h: 0.54, ry: 0.28,  rx: 0.08, canDrop: false },
      { id: 'entrance', plate: 'CAM 03 · ENTRANCE', x: -1.38, y: 46.84, z: -3.12, w: 1.04, h: 0.78, ry: 0.16,  rz: 0.0, canDrop: true },
      { id: 'stairs',   plate: 'CAM 04 · STAIRS',   x: -1.34, y: 47.74, z: -3.20, w: 0.90, h: 0.68, ry: 0.15,  rz: 0.022, canDrop: true },
      { id: 'signal',   plate: 'CAM 05 · SIGNAL',   x: -1.40, y: 48.46, z: -3.26, w: 0.82, h: 0.54, ry: 0.18,  rx: 0.06, canDrop: true },
      {
        id: 'hero',
        plate: 'MONITOR 09 · ROUTE',
        x: 0.0,
        y: 47.00,
        z: -3.32,
        w: 1.42,
        h: 1.04,
        resW: 512,
        resH: 384,
        bulge: 0.052,
        ry: 0.0,
        canDrop: false
      },
      { id: 'error404', plate: 'FEED 07 · SYS ERR', x: 1.40,  y: 46.84, z: -3.14, w: 0.98, h: 0.74, ry: -0.18, rz: -0.015, canDrop: true },
      { id: 'unknown',  plate: 'CAM 06 · UNKNOWN',  x: 1.44,  y: 47.72, z: -3.22, w: 0.94, h: 0.70, ry: -0.22, rx: 0.05, canDrop: true },
      { id: 'static2',  plate: 'AUX · 404.9 MHz',   x: 2.38,  y: 46.78, z: -2.52, w: 0.78, h: 0.60, ry: -0.36, rz: 0.02, canDrop: true }
    ];

    specs.forEach((s) => {
      const m = this.buildCRTMonitor(s);
      if (s.id === 'hero') {
        this.heroMonitor = m;
        this.heroScreenMesh = m.screenMesh;
      }
      // Seed initial frame cleanly so Scene 11 starts populated
      this.renderMonitorFeed(m, 0);
    });
  }

  setHeroExitState(phase) {
    this.exitPhase = phase;
    this.exitUnlocked = phase >= 1;
    this.customHeroLines = null;
    if (this.heroMonitor) {
      this.renderMonitorFeed(this.heroMonitor, this.lastTime || 0, true);
    }
    if (this.crtFillLights[2]) {
      this.crtFillLights[2].color.setHex(phase >= 1 ? 0x38bdf8 : 0x58b8eb);
      this.crtFillLights[2].intensity = phase >= 1 ? 2.6 : 1.4;
    }
  }

  setCustomHeroLines(lines) {
    this.customHeroLines = Array.isArray(lines) ? lines : [String(lines)];
    if (this.heroMonitor) {
      this.renderMonitorFeed(this.heroMonitor, this.lastTime || 0, true);
    }
  }

  reset() {
    this.exitUnlocked = false;
    this.exitPhase = 0;
    this.customHeroLines = null;
    this.monitors.forEach((m) => {
      m.signalLostUntil = 0;
      m.nextSignalDrop = 3.5 + Math.random() * 8.0;
    });
  }

  drawScanlinesAndVignette(ctx, w, h, time, strength = 0.38) {
    ctx.fillStyle = `rgba(0, 0, 0, ${strength})`;
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }
    // Travelling VHS/CCTV horizontal sync hum bar
    const humY = ((time * 38) % (h + 40)) - 20;
    const g = ctx.createLinearGradient(0, humY - 14, 0, humY + 14);
    g.addColorStop(0, 'rgba(180, 220, 255, 0)');
    g.addColorStop(0.5, 'rgba(180, 220, 255, 0.14)');
    g.addColorStop(1, 'rgba(180, 220, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, humY - 14, w, 28);

    // Sparse monochrome snow grain
    ctx.fillStyle = 'rgba(220, 235, 250, 0.16)';
    for (let n = 0; n < 70; n++) {
      const gx = (Math.sin(n * 19.3 + time * 17.1) * 0.5 + 0.5) * w;
      const gy = (Math.cos(n * 43.7 + time * 29.3) * 0.5 + 0.5) * h;
      ctx.fillRect(gx, gy, 2 + (n % 3), 1);
    }

    // Old CRT corner vignette
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  drawStaticBurst(ctx, w, h, time, label = 'NO SIGNAL') {
    ctx.fillStyle = '#090c10';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 4) {
      const bandShift = Math.sin(y * 0.18 + time * 35) * 40;
      const bright = Math.floor(40 + ((Math.sin(y * 1.9 + time * 53 + bandShift) * 0.5 + 0.5) * 145));
      ctx.fillStyle = `rgb(${bright}, ${bright + 4}, ${bright + 8})`;
      ctx.fillRect(0, y, w, 2);
      for (let k = 0; k < 6; k++) {
        const sx = Math.floor(((Math.sin(y * 3.1 + k * 7.7 + time * 91) * 0.5 + 0.5)) * w);
        ctx.fillStyle = 'rgba(225, 238, 248, 0.65)';
        ctx.fillRect(sx, y, 8 + (k % 14), 2);
      }
    }

    ctx.fillStyle = 'rgba(6, 10, 14, 0.72)';
    ctx.fillRect(w * 0.24, h * 0.40, w * 0.52, h * 0.20);
    ctx.fillStyle = '#b4c6d4';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, w * 0.5, h * 0.52);
  }

  drawCamHeader(ctx, w, title, time) {
    const recBlink = Math.floor(time * 2) % 2 === 0;
    ctx.fillStyle = 'rgba(215, 226, 236, 0.85)';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${title}`, 10, 18);
    ctx.textAlign = 'right';
    ctx.fillText(`04:04:${String(Math.floor(time) % 60).padStart(2, '0')}`, w - 10, 18);
    if (recBlink) {
      ctx.fillStyle = '#d84545';
      ctx.beginPath();
      ctx.arc(w - 64, 14, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderMonitorFeed(m, time, force = false) {
    const { ctx, canvas, spec, texture } = m;
    const w = canvas.width;
    const h = canvas.height;

    // Intermittent signal loss / reconnect behavior
    if (spec.canDrop && !force) {
      if (time > m.nextSignalDrop) {
        m.signalLostUntil = time + 0.65 + Math.random() * 1.1;
        m.nextSignalDrop = m.signalLostUntil + 4.0 + Math.random() * 9.0;
      }
      if (time < m.signalLostUntil) {
        this.drawStaticBurst(ctx, w, h, time, 'NO SIGNAL // RECONNECTING');
        texture.needsUpdate = true;
        return;
      }
    }

    switch (spec.id) {
      case 'beach': {
        // B&W night surveillance camera aimed down at surf & warning boulder
        ctx.fillStyle = '#070a0d';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#181e24';
        ctx.fillRect(0, 0, w, h * 0.42);
        // Churning white foam lines
        ctx.strokeStyle = 'rgba(205, 218, 228, 0.6)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          const base = h * 0.45 + i * 13;
          for (let x = 0; x <= w; x += 14) {
            const yy = base + Math.sin(x * 0.04 + time * 1.9 + i) * 3.5;
            if (x === 0) ctx.moveTo(x, yy);
            else ctx.lineTo(x, yy);
          }
          ctx.stroke();
        }
        // Dark rock mound on wet sand
        ctx.fillStyle = '#111519';
        ctx.beginPath();
        ctx.ellipse(w * 0.56, h * 0.78, w * 0.24, h * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        this.drawScanlinesAndVignette(ctx, w, h, time);
        this.drawCamHeader(ctx, w, 'CAM-01 BEACH', time);
        break;
      }

      case 'ship': {
        // B&W ghostly masts drifting through offshore fog
        ctx.fillStyle = '#090d11';
        ctx.fillRect(0, 0, w, h);
        const drift = Math.sin(time * 0.22) * 28;
        const shipX = w * 0.48 + drift;
        const bob = Math.sin(time * 1.4) * 2.5;
        ctx.fillStyle = '#151b22';
        ctx.fillRect(0, h * 0.62, w, h * 0.38);
        // Silhouetted ship hull & 3 masts
        ctx.fillStyle = '#252d36';
        ctx.fillRect(shipX - 42, h * 0.56 + bob, 84, 12);
        [-22, 0, 24].forEach((mx) => {
          ctx.fillRect(shipX + mx - 1.5, h * 0.28 + bob, 3, 52);
          ctx.fillStyle = 'rgba(190, 204, 216, 0.38)';
          ctx.fillRect(shipX + mx - 10, h * 0.34 + bob, 20, 12);
          ctx.fillStyle = '#252d36';
        });
        this.drawScanlinesAndVignette(ctx, w, h, time, 0.44);
        this.drawCamHeader(ctx, w, 'CAM-02 HORIZON', time);
        break;
      }

      case 'tower': {
        // Exterior B&W low-angle cliff view of rotating lighthouse tower beam
        ctx.fillStyle = '#06090c';
        ctx.fillRect(0, 0, w, h);
        // Sweeping beam wedge
        const beamSweep = Math.sin(time * 1.2) * w * 0.65;
        ctx.fillStyle = 'rgba(215, 228, 240, 0.28)';
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.24);
        ctx.lineTo(w * 0.5 + beamSweep - 40, 0);
        ctx.lineTo(w * 0.5 + beamSweep + 40, 0);
        ctx.closePath();
        ctx.fill();
        // Silhouette cliff + tower
        ctx.fillStyle = '#14191e';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(w * 0.35, h * 0.72);
        ctx.lineTo(w * 0.65, h * 0.72);
        ctx.lineTo(w, h);
        ctx.fill();
        ctx.fillStyle = '#20262d';
        ctx.fillRect(w * 0.44, h * 0.25, w * 0.12, h * 0.48);
        ctx.fillStyle = '#e8f0f6';
        ctx.fillRect(w * 0.45, h * 0.20, w * 0.10, 9);
        this.drawScanlinesAndVignette(ctx, w, h, time);
        this.drawCamHeader(ctx, w, 'CAM-08 EXTERIOR', time);
        break;
      }

      case 'entrance': {
        // High-angle B&W doorway cam + momentary tall watcher figure
        ctx.fillStyle = '#080b0f';
        ctx.fillRect(0, 0, w, h);
        // Stone archway frame & wet threshold reflection
        ctx.fillStyle = '#1d242c';
        ctx.fillRect(w * 0.26, h * 0.20, w * 0.48, h * 0.65);
        ctx.fillStyle = '#0c1014';
        ctx.fillRect(w * 0.32, h * 0.26, w * 0.36, h * 0.58);
        ctx.fillStyle = 'rgba(180, 196, 210, 0.22)';
        ctx.fillRect(w * 0.20, h * 0.85, w * 0.60, h * 0.15);
        // Tall creature flickers briefly in doorway every 6.5s
        if (Math.sin(time * 0.95) > 0.72) {
          ctx.fillStyle = '#020204';
          ctx.fillRect(w * 0.44, h * 0.32, w * 0.12, h * 0.48);
          ctx.fillStyle = '#ff2222';
          ctx.fillRect(w * 0.47, h * 0.36, 3, 3);
          ctx.fillRect(w * 0.51, h * 0.36, 3, 3);
        }
        this.drawScanlinesAndVignette(ctx, w, h, time, 0.42);
        this.drawCamHeader(ctx, w, 'CAM-03 PORTAL', time);
        break;
      }

      case 'stairs': {
        // Barrel-distorted stairwell feed with horizontal tearing
        ctx.fillStyle = '#06080b';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#6c7c8c';
        ctx.lineWidth = 2;
        const twist = Math.sin(time * 0.8) * 8;
        for (let r = 0; r < 8; r++) {
          const rad = 18 + r * 14;
          ctx.beginPath();
          ctx.arc(w * 0.5 + (r % 2 === 0 ? twist * 0.25 : 0), h * 0.52, rad, r * 0.45, r * 0.45 + Math.PI * 1.45);
          ctx.stroke();
        }
        // Central newel ring + horizontal distortion bar
        const tearY = Math.floor(((time * 95) % h));
        ctx.fillStyle = 'rgba(200, 220, 240, 0.22)';
        ctx.fillRect(0, tearY, w, 6);
        this.drawScanlinesAndVignette(ctx, w, h, time, 0.46);
        this.drawCamHeader(ctx, w, 'CAM-04 STAIRWELL', time);
        break;
      }

      case 'signal': {
        this.drawStaticBurst(ctx, w, h, time, 'CH 404.9 MHz · INTERFERENCE');
        // Overlaid jagged carrier spike line
        ctx.strokeStyle = '#70d6ff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const y = h * 0.5 + (Math.sin(x * 0.25 + time * 41) + Math.cos(x * 0.7 - time * 23)) * 22;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        break;
      }

      case 'error404': {
        // Corrupted 404 diagnostic log feed
        ctx.fillStyle = '#0b0406';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#d94848';
        ctx.font = 'bold 28px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const jx = (Math.sin(time * 37) > 0.82) ? (Math.random() - 0.5) * 18 : 0;
        ctx.fillText('ERR // 404', w * 0.5 + jx, h * 0.42);
        ctx.fillStyle = '#9aa8b8';
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText('PAGE_STATUS: NEVER EXISTED', w * 0.5, h * 0.60);
        ctx.fillText('REALITY_ADDR: UNMAPPED', w * 0.5, h * 0.72);
        if (Math.sin(time * 13) > 0.78) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.fillRect(0, (time * 70) % h, w, 8);
        }
        this.drawScanlinesAndVignette(ctx, w, h, time);
        break;
      }

      case 'unknown': {
        // Unsettling non-Euclidean feed — pulsing dark iris aperture in warped stairwell void
        ctx.fillStyle = '#03060c';
        ctx.fillRect(0, 0, w, h);
        const pulse = 1 + Math.sin(time * 2.1) * 0.14;
        for (let i = 0; i < 6; i++) {
          ctx.strokeStyle = `rgba(92, 168, 224, ${0.42 - i * 0.06})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(
            w * 0.5 + Math.sin(time * 1.4 + i) * 5,
            h * 0.5,
            (18 + i * 16) * pulse,
            (12 + i * 11) * pulse,
            time * 0.25 * (i % 2 === 0 ? 1 : -1),
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
        ctx.fillStyle = '#d82828';
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 4 + Math.sin(time * 6) * 1.2, 0, Math.PI * 2);
        ctx.fill();
        this.drawScanlinesAndVignette(ctx, w, h, time, 0.35);
        this.drawCamHeader(ctx, w, 'CAM-06 UNKNOWN', time);
        break;
      }

      case 'static2': {
        this.drawStaticBurst(ctx, w, h, time * 1.25, 'SECTOR UNREACHABLE');
        break;
      }

      case 'hero': {
        if (this.customHeroLines) {
          ctx.fillStyle = '#030d09';
          ctx.fillRect(0, 0, w, h);
          ctx.font = '20px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#8bb59e';
          this.customHeroLines.forEach((line, idx) => {
            ctx.fillText(line, 28, 52 + idx * 34);
          });
          this.drawScanlinesAndVignette(ctx, w, h, time, 0.25);
          break;
        }

        if (this.exitPhase <= 0) {
          this.drawStaticBurst(ctx, w, h, time, 'MONITOR 09 · SCANNING ROUTE...');
        } else {
          // Clear cyan/blue terminal override: AN EXIT HAS BEEN FOUND. / YOU CAN LEAVE THIS PLACE.
          ctx.fillStyle = '#030b14';
          ctx.fillRect(0, 0, w, h);

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 3;
          ctx.strokeRect(18, 18, w - 36, h - 36);

          ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.fillRect(20, 20, w - 40, 46);

          ctx.fillStyle = '#7dd3fc';
          ctx.font = 'bold 15px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('MONITOR 09 // SIGNAL LOCKED [HTTP 200]', 34, 49);

          ctx.fillStyle = '#e0f4ff';
          ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
          ctx.shadowBlur = 14;
          ctx.font = 'bold 26px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('AN EXIT HAS BEEN FOUND.', w * 0.5, h * 0.41);

          if (this.exitPhase >= 2) {
            ctx.fillStyle = '#bae6fd';
            ctx.font = '20px "JetBrains Mono", monospace';
            ctx.fillText('YOU CAN LEAVE THIS PLACE.', w * 0.5, h * 0.56);

            // Exit button graphic rendered on CRT face itself
            ctx.fillStyle = 'rgba(14, 165, 233, 0.26)';
            ctx.fillRect(w * 0.12, h * 0.68, w * 0.76, 56);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.strokeRect(w * 0.12, h * 0.68, w * 0.76, 56);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 17px "JetBrains Mono", monospace';
            ctx.fillText('RETURN TO THE OUTSIDE WORLD ->', w * 0.5, h * 0.68 + 34);
          }

          ctx.shadowBlur = 0;
          this.drawScanlinesAndVignette(ctx, w, h, time, 0.22);
        }
        break;
      }
    }

    texture.needsUpdate = true;
  }

  update(time, isActive = true) {
    this.lastTime = time;

    // Subtle LED pulse & CRT fill flicker even before entering Floor 5
    this.statusLeds.forEach(({ mesh, phase }) => {
      mesh.visible = Math.sin(time * 4.5 + phase) > -0.7;
    });
    if (this.crtFillLights[0] && this.crtFillLights[1]) {
      const hum = Math.sin(time * 18.0) * 0.12 + Math.sin(time * 7.3) * 0.18;
      this.crtFillLights[0].intensity = 3.1 + hum;
      this.crtFillLights[1].intensity = 3.1 - hum;
    }

    if (!isActive) return;

    this.frameCounter++;
    // Stagger updates round-robin (2-3 monitors per frame -> low GPU/CPU load, crisp 12-20fps per CRT)
    for (let i = 0; i < this.monitors.length; i++) {
      const m = this.monitors[i];
      if (m.spec.id === 'hero') {
        if (this.frameCounter % 2 === 0) this.renderMonitorFeed(m, time);
      } else if ((this.frameCounter + i) % 3 === 0) {
        this.renderMonitorFeed(m, time);
      }
    }
  }
}
