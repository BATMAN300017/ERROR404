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
    this.escapeKeyGroup = null;
    this.escapeKeyMesh = null;
    this.escapeKeyCapMat = null;
    this.escapeKeyGlowLight = null;
    this.escapeKeyBaseY = 0.026;
    this.escapeKeyPressAmount = 0;
    this.escapeKeyTargetPress = 0;
    this.escapeKeyHighlighted = false;
    this.exitUnlocked = false;
    this.exitPhase = 0; // 0 = static, 1 = "AN EXIT HAS BEEN FOUND.", 2 = + "YOU CAN LEAVE THIS PLACE."
    this.customHeroLines = null;
    this.lastHeroRedraw = -1;
    this.frameCounter = 0;
    this.crtFillLights = [];
    this.statusLeds = [];

    this.buildStationArchitecture();
    this.buildMonitorWall();
    this.buildSurveillanceKeyboard();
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
      { x: 0.0, z: -3.14, w: 3.1, d: 1.56, ry: 0.0 },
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

    // 3. Dusty Analog Control Deck Box + Switcher Bank + Toggle Switches flanking center keyboard space
    const switcherChassis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.56), this.casingMat);
    switcherChassis.position.set(-1.14, deskY + 0.15, -2.86);
    switcherChassis.rotation.set(0.22, 0.18, 0);
    this.group.add(switcherChassis);

    const exitDeckBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.52), this.casingMat);
    exitDeckBox.position.set(1.12, deskY + 0.14, -2.86);
    exitDeckBox.rotation.set(0.18, -0.18, 0);
    this.group.add(exitDeckBox);

    // Physical row of corroded brass toggle switches + rotary knobs
    for (let s = 0; s < 6; s++) {
      const swGroup = new THREE.Group();
      swGroup.position.set(-1.14, deskY + 0.27, -2.86);
      swGroup.rotation.y = 0.18;
      const tog = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.055, 6), this.brassMat);
      tog.position.set(-0.32 + s * 0.125, 0, 0.08);
      tog.rotation.x = (s % 2 === 0 ? 0.35 : -0.35);
      swGroup.add(tog);

      const ledColor = s === 4 ? 0x38bdf8 : (s % 3 === 0 ? 0xcc3322 : 0xd98a2b);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 6, 6),
        new THREE.MeshBasicMaterial({ color: ledColor, fog: false })
      );
      led.position.set(-0.32 + s * 0.125, 0.01, -0.04);
      swGroup.add(led);
      this.group.add(swGroup);
      this.statusLeds.push({ mesh: led, baseColor: ledColor, phase: s * 1.1 });
    }

    // Reel tape / dusty VCR recorder sitting at right desk edge
    const vcr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.58), this.casingMat);
    vcr.position.set(2.05, deskY + 0.16, -2.55);
    vcr.rotation.y = -0.34;
    this.group.add(vcr);

    // 4. Coiled & Hanging Black Surveillance Cables routed cleanly behind monitor rack and under desk
    const cableCurves = [
      [new THREE.Vector3(-2.6, 47.4, -3.35), new THREE.Vector3(-1.9, 46.05, -3.15), new THREE.Vector3(-1.2, 46.28, -3.55)],
      [new THREE.Vector3(-1.1, 48.2, -3.65), new THREE.Vector3(-0.6, 46.15, -3.52), new THREE.Vector3(0.0, 46.25, -3.62)],
      [new THREE.Vector3(0.2, 47.9, -3.66), new THREE.Vector3(0.85, 46.15, -3.52), new THREE.Vector3(1.5, 46.3, -3.55)],
      [new THREE.Vector3(1.6, 47.7, -3.55), new THREE.Vector3(2.2, 45.95, -2.85), new THREE.Vector3(2.55, 46.25, -3.1)],
      [new THREE.Vector3(-2.4, 48.7, -3.15), new THREE.Vector3(-1.2, 49.05, -3.62), new THREE.Vector3(0.1, 48.85, -3.68)],
      [new THREE.Vector3(0.1, 48.85, -3.68), new THREE.Vector3(1.3, 49.1, -3.55), new THREE.Vector3(2.5, 48.25, -3.15)]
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

  createEscapeKeyCapTextures() {
    const w = 512;
    const h = 320;

    // Color map: dark weathered slate-cobalt translucent keycap with scratches, worn patina & crisp ESCAPE label
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0a1420';
    ctx.fillRect(0, 0, w, h);

    // Worn grime border & finger-rubbed center patina
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, 36, w * 0.5, h * 0.5, 290);
    vignette.addColorStop(0, '#10263c');
    vignette.addColorStop(0.72, '#081524');
    vignette.addColorStop(1, '#040b12');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Fine surface scratches & chipped corner scuffs
    ctx.strokeStyle = 'rgba(130, 175, 210, 0.28)';
    for (let i = 0; i < 42; i++) {
      ctx.lineWidth = 1 + (i % 2);
      const sx = (Math.sin(i * 19.7) * 0.5 + 0.5) * w;
      const sy = (Math.cos(i * 31.3) * 0.5 + 0.5) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.sin(i * 7.1) * 34, sy + Math.cos(i * 11.3) * 24);
      ctx.stroke();
    }

    // Chipped corner edge wear
    ctx.fillStyle = '#1b222a';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(44, 0); ctx.lineTo(0, 38); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, h); ctx.lineTo(w - 38, h); ctx.lineTo(w, h - 32); ctx.closePath(); ctx.fill();

    // Inset etched border & bold crisp ESCAPE legend
    ctx.strokeStyle = '#1e90d6';
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    ctx.fillStyle = '#9ee2ff';
    ctx.font = 'bold 90px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ESCAPE', w * 0.5, h * 0.52);

    // Emissive map: pure black key body with ONLY sharp glowing electric-blue ESCAPE letters, rim & stress crack
    const e = document.createElement('canvas');
    e.width = w;
    e.height = h;
    const eCtx = e.getContext('2d');
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, w, h);
    eCtx.strokeStyle = '#0ea5e9';
    eCtx.lineWidth = 4;
    eCtx.strokeRect(22, 22, w - 44, h - 44);
    eCtx.fillStyle = '#38bdf8';
    eCtx.shadowColor = '#0ea5e9';
    eCtx.shadowBlur = 4;
    eCtx.font = 'bold 90px "JetBrains Mono", monospace';
    eCtx.textAlign = 'center';
    eCtx.textBaseline = 'middle';
    eCtx.fillText('ESCAPE', w * 0.5, h * 0.52);

    // Hairline stress crack across top-right corner leaking blue LED glow
    eCtx.lineWidth = 2.5;
    eCtx.beginPath();
    eCtx.moveTo(w - 86, 20);
    eCtx.lineTo(w - 64, 58);
    eCtx.lineTo(w - 72, 92);
    eCtx.stroke();
    eCtx.shadowBlur = 0;

    const mapTex = new THREE.CanvasTexture(c);
    mapTex.colorSpace = THREE.SRGBColorSpace;
    const emTex = new THREE.CanvasTexture(e);
    emTex.colorSpace = THREE.SRGBColorSpace;
    return { mapTex, emTex };
  }

  createKeyboardShellTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#47453e';
    ctx.fillRect(0, 0, 512, 256);

    // Dust, yellow patina & oil smudge patches across 1980s shell
    for (let i = 0; i < 160; i++) {
      const x = ((Math.sin(i * 17.3) * 0.5 + 0.5)) * 512;
      const y = ((Math.cos(i * 29.1) * 0.5 + 0.5)) * 256;
      const r = 10 + (i % 26);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(28, 25, 20, 0.22)' : 'rgba(95, 90, 76, 0.14)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scratched serial plate top right
    ctx.fillStyle = '#1e2329';
    ctx.fillRect(365, 16, 126, 24);
    ctx.fillStyle = '#9aa8b8';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MOD-88B // CCTV', 428, 32);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildSurveillanceKeyboard() {
    // Old worn mechanical keyboard resting squarely on center control desk in front of Monitor 09
    this.keyboardGroup = new THREE.Group();
    this.keyboardGroup.position.set(0.0, 46.265, -2.52);
    this.keyboardGroup.rotation.set(0.24, -0.035, 0.0);

    const shellMat = new THREE.MeshStandardMaterial({
      map: this.createKeyboardShellTexture(),
      roughness: 0.90,
      metalness: 0.05,
      envMapIntensity: 0.12
    });
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0x101317,
      roughness: 0.88,
      metalness: 0.15
    });
    const keyAlphaMat = new THREE.MeshStandardMaterial({
      color: 0x545147,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.12
    });
    const keyModMat = new THREE.MeshStandardMaterial({
      color: 0x2e3338,
      roughness: 0.84,
      metalness: 0.04,
      envMapIntensity: 0.12
    });
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x1e252d,
      roughness: 0.65,
      metalness: 0.55,
      envMapIntensity: 0.22
    });

    // Main keyboard housing + recessed keywell
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.046, 0.44), shellMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.keyboardGroup.add(chassis);

    const keywell = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.012, 0.34), trayMat);
    keywell.position.set(0, 0.021, 0.02);
    this.keyboardGroup.add(keywell);

    // Coiled black DIN keyboard cable emerging from top back edge
    const kbCablePts = [
      new THREE.Vector3(-0.32, 0.01, -0.22),
      new THREE.Vector3(-0.36, -0.01, -0.34),
      new THREE.Vector3(-0.22, -0.015, -0.46),
      new THREE.Vector3(-0.08, 0.02, -0.58)
    ];
    const kbCable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kbCablePts), 14, 0.014, 6, false),
      trayMat
    );
    this.keyboardGroup.add(kbCable);

    // 5 rows of old mismatched taupe/charcoal mechanical keys (skipping top-left Esc cutout bay!)
    const keyRows = [
      { z: -0.105, keys: [
        { x: -0.24, w: 0.056, mod: true }, { x: -0.17, w: 0.056 }, { x: -0.10, w: 0.056 },
        { x: -0.03, w: 0.056 }, { x: 0.04, w: 0.056 }, { x: 0.11, w: 0.056 },
        { x: 0.18, w: 0.056 }, { x: 0.25, w: 0.056 }, { x: 0.32, w: 0.056 },
        { x: 0.40, w: 0.072, mod: true }
      ]},
      { z: -0.040, keys: [
        { x: -0.43, w: 0.068, mod: true }, { x: -0.35, w: 0.056 }, { x: -0.28, w: 0.056 },
        { x: -0.21, w: 0.056 }, { x: -0.14, w: 0.056 }, { x: -0.07, w: 0.056 },
        { x: 0.00, w: 0.056 }, { x: 0.07, w: 0.056 }, { x: 0.14, w: 0.056 },
        { x: 0.21, w: 0.056 }, { x: 0.28, w: 0.056 }, { x: 0.35, w: 0.056 },
        { x: 0.425, w: 0.076, mod: true }
      ]},
      { z: 0.024, keys: [
        { x: -0.42, w: 0.084, mod: true }, { x: -0.33, w: 0.056 }, { x: -0.26, w: 0.056 },
        { x: -0.19, w: 0.056 }, { x: -0.12, w: 0.056 }, { x: -0.05, w: 0.056 },
        { x: 0.02, w: 0.056 }, { x: 0.09, w: 0.056 }, { x: 0.16, w: 0.056 },
        { x: 0.23, w: 0.056 }, { x: 0.30, w: 0.056 }, { x: 0.40, w: 0.115, mod: true }
      ]},
      { z: 0.088, keys: [
        { x: -0.41, w: 0.10, mod: true }, { x: -0.31, w: 0.056 }, { x: -0.24, w: 0.056 },
        { x: -0.17, w: 0.056 }, { x: -0.10, w: 0.056 }, { x: -0.03, w: 0.056 },
        { x: 0.04, w: 0.056 }, { x: 0.11, w: 0.056 }, { x: 0.18, w: 0.056 },
        { x: 0.25, w: 0.056 }, { x: 0.38, w: 0.15, mod: true }
      ]},
      { z: 0.152, keys: [
        { x: -0.42, w: 0.08, mod: true }, { x: -0.32, w: 0.07, mod: true },
        { x: -0.04, w: 0.42 }, // Worn long spacebar
        { x: 0.24, w: 0.07, mod: true }, { x: 0.34, w: 0.08, mod: true }, { x: 0.43, w: 0.06, mod: true }
      ]}
    ];

    keyRows.forEach((row, rIdx) => {
      row.keys.forEach((k, kIdx) => {
        const keyGeo = new THREE.BoxGeometry(k.w, 0.022, 0.052);
        const mesh = new THREE.Mesh(keyGeo, k.mod ? keyModMat : keyAlphaMat);
        const slightWobble = Math.sin(rIdx * 11 + kIdx * 7) * 0.0018;
        mesh.position.set(k.x, 0.036 + slightWobble, row.z);
        mesh.rotation.z = Math.sin(kIdx * 5 + rIdx) * 0.012;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.keyboardGroup.add(mesh);
      });
    });

    // ── HAND-MODIFIED ESCAPE KEY ASSEMBLY (Upper-Left Cutout Socket)
    // Manually jury-rigged by someone trapped before you: mismatched steel flange, corner screws, spliced blue wire, taller beveled glowing ESCAPE keycap
    const escBay = new THREE.Group();
    escBay.position.set(-0.39, 0.024, -0.112);
    escBay.rotation.set(0.0, 0.042, -0.022); // imperfect alignment relative to factory grid!

    // Dark oxidized bolted mounting collar screwed into enlarged keyhole
    const flange = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.012, 0.118), plateMat);
    escBay.add(flange);

    // 4 tiny visible mounting screws securing the modified ESCAPE bracket (slightly crooked)
    [
      [-0.082, -0.045, 0.006],
      [0.082, -0.045, 0.004],
      [-0.082, 0.045, 0.005],
      [0.082, 0.045, 0.009] // top-right screw sits noticeably proud
    ].forEach(([sx, sz, sy]) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.01, 8), this.brassMat);
      screw.position.set(sx, sy, sz);
      escBay.add(screw);
    });

    // Spliced exposed electric-blue bypass wire running out under the collar to Monitor 09's trunk cable
    const bypassWireMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.48
    });
    const spliceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 0.004, -0.048),
      new THREE.Vector3(0.08, 0.014, -0.115),
      new THREE.Vector3(0.16, 0.002, -0.22),
      new THREE.Vector3(0.32, 0.018, -0.45)
    ]);
    const spliceWire = new THREE.Mesh(new THREE.TubeGeometry(spliceCurve, 12, 0.007, 6, false), bypassWireMat);
    escBay.add(spliceWire);

    // Movable Physical ESCAPE Keycap Group (animates straight downward on click)
    this.escapeKeyGroup = new THREE.Group();
    this.escapeKeyGroup.position.set(0, this.escapeKeyBaseY, 0);

    // Switch plunger stem beneath cap
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.024, 0.075), trayMat);
    stem.position.y = -0.012;
    this.escapeKeyGroup.add(stem);

    // Mismatched worn cobalt keycap body + illuminated engraved top face
    const { mapTex, emTex } = this.createEscapeKeyCapTextures();
    const keySideMat = new THREE.MeshStandardMaterial({
      color: 0x091b2e,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.58,
      metalness: 0.14
    });
    this.escapeKeyCapMat = new THREE.MeshStandardMaterial({
      map: mapTex,
      emissiveMap: emTex,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.55,
      roughness: 0.46,
      metalness: 0.08
    });

    // Multi-material BoxGeometry: top face (index 2 = +Y) gets the readable ESCAPE engraved texture!
    const capMaterials = [
      keySideMat, keySideMat,
      this.escapeKeyCapMat,
      keySideMat, keySideMat, keySideMat
    ];
    this.escapeKeyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.036, 0.092), capMaterials);
    this.escapeKeyMesh.castShadow = true;
    this.escapeKeyGroup.add(this.escapeKeyMesh);

    // Real electric-blue PointLight floating just above the modified ESCAPE key -> spills blue glow across adjacent keys & desk!
    this.escapeKeyGlowLight = new THREE.PointLight(0x38bdf8, 1.35, 1.45, 1.75);
    this.escapeKeyGlowLight.position.set(0, 0.095, 0.01);
    this.escapeKeyGroup.add(this.escapeKeyGlowLight);

    escBay.add(this.escapeKeyGroup);
    this.keyboardGroup.add(escBay);
    this.group.add(this.keyboardGroup);
  }

  pressEscapeKey() {
    this.escapeKeyTargetPress = 1.0;
  }

  setEscapeKeyHighlight(active) {
    this.escapeKeyHighlighted = !!active;
  }

  getEscapeKeyScreenBounds(camera, viewW, viewH) {
    if (!this.escapeKeyMesh || !camera || viewW <= 0 || viewH <= 0) {
      return { visible: false, left: 0, top: 0, width: 0, height: 0 };
    }
    this.escapeKeyMesh.updateWorldMatrix(true, false);
    const box = new THREE.Box3().setFromObject(this.escapeKeyMesh);
    box.expandByScalar(0.015);
    const pts = [
      new THREE.Vector3(box.min.x, box.min.y, box.min.z),
      new THREE.Vector3(box.max.x, box.min.y, box.min.z),
      new THREE.Vector3(box.min.x, box.max.y, box.min.z),
      new THREE.Vector3(box.max.x, box.max.y, box.min.z),
      new THREE.Vector3(box.min.x, box.min.y, box.max.z),
      new THREE.Vector3(box.max.x, box.min.y, box.max.z),
      new THREE.Vector3(box.min.x, box.max.y, box.max.z),
      new THREE.Vector3(box.max.x, box.max.y, box.max.z)
    ];

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let inFront = 0;
    pts.forEach((p) => {
      p.project(camera);
      if (p.z > -1 && p.z < 1) inFront++;
      const sx = (p.x * 0.5 + 0.5) * viewW;
      const sy = (-p.y * 0.5 + 0.5) * viewH;
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy);
      maxY = Math.max(maxY, sy);
    });

    if (inFront === 0 || maxX < 0 || minX > viewW || maxY < 0 || minY > viewH) {
      return { visible: false, left: 0, top: 0, width: 0, height: 0 };
    }

    const left = Math.max(0, minX);
    const top = Math.max(0, minY);
    const width = Math.max(36, Math.min(viewW, maxX) - left);
    const height = Math.max(28, Math.min(viewH, maxY) - top);
    return { visible: true, left, top, width, height };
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
    this.escapeKeyPressAmount = 0;
    this.escapeKeyTargetPress = 0;
    this.escapeKeyHighlighted = false;
    if (this.escapeKeyGroup) {
      this.escapeKeyGroup.position.y = this.escapeKeyBaseY;
    }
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
            ctx.font = '21px "JetBrains Mono", monospace';
            ctx.fillText('YOU CAN LEAVE THIS PLACE.', w * 0.5, h * 0.57);

            ctx.fillStyle = 'rgba(125, 211, 252, 0.78)';
            ctx.font = '14px "JetBrains Mono", monospace';
            ctx.fillText('[ KEYBOARD OVERRIDE ACTIVE · PRESS ESCAPE KEY ON DESK ]', w * 0.5, h * 0.74);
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

    // Physical hand-modified ESCAPE key flicker, hover glow & click press-down spring travel
    if (this.escapeKeyCapMat && this.escapeKeyGlowLight && this.escapeKeyGroup) {
      const voltageDip = Math.sin(time * 17.3) * Math.sin(time * 31.7) > 0.86 ? 0.52 : 1.0;
      const pulse = (0.86 + Math.sin(time * 5.2) * 0.14) * voltageDip;
      const boost = this.escapeKeyHighlighted ? 1.25 : (this.exitUnlocked ? 1.0 : 0.72);
      this.escapeKeyCapMat.emissiveIntensity = 0.74 * pulse * boost;
      this.escapeKeyGlowLight.intensity = 1.28 * pulse * boost;

      this.escapeKeyPressAmount += (this.escapeKeyTargetPress - this.escapeKeyPressAmount) * 0.35;
      this.escapeKeyGroup.position.y = this.escapeKeyBaseY - this.escapeKeyPressAmount * 0.018;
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
