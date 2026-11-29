/**
 * cinematic-3d.js — Stylized 3D Cinematic Horror Engine
 *
 * Implements a high-quality Unreal Engine 5 styled 3D horror film experience.
 * Plays automatically with zero user controls (no WASD, mouse, jumping, or menus).
 *
 * Renders via Three.js:
 *  - Volumetric storm lighting & dynamic rotating lighthouse beacon
 *  - Procedural Gerstner storm ocean with crashing wave crests
 *  - Jagged wet shoreline rocks and detailed 5-story 3D lighthouse
 *  - Continuous interior: Entrance relics, Spiral staircase, 4 Impossible windows,
 *    Analog 404.5 MHz radio room, Lantern room with CRT terminal
 *  - Environmental dissolution into an infinite dark void
 *  - Continuous 8-Act cinematic camera director
 */

import * as THREE from '/js/vendor/three.module.js';

class CinematicHorrorEngine {
  constructor() {
    this.container = document.getElementById('cinematic-container') || document.body;
    this.canvas = document.getElementById('webglCanvas');
    this.subtitlesEl = document.getElementById('cinematicSubtitles');
    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.voidEndingEl = document.getElementById('voidEnding');

    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Environment components
    this.oceanMesh = null;
    this.beaconGroup = null;
    this.beaconSpot = null;
    this.beaconVolumetricCone = null;
    this.doorMesh = null;
    this.compassNeedle = null;
    this.radioDial = null;
    this.oscilloscopeLine = null;
    this.terminalScreenMesh = null;
    this.terminalCanvas = null;
    this.terminalCtx = null;
    this.terminalTexture = null;
    this.rainParticles = null;
    this.voidFragments = [];
    this.interiorLights = [];

    // Animation & timeline
    this.clock = new THREE.Clock();
    this.elapsedTime = 0;
    this.currentAct = 1;
    this.doorAngle = 0;
    this.isVoidDissolving = false;
    this.voidDissolveProgress = 0;

    // Reduced motion preference
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.init();
  }

  init() {
    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060c16);
    this.scene.fog = new THREE.FogExp2(0x08101c, 0.012);

    // 2. Camera setup (Anamorphic film FOV)
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 1200);

    // 3. Renderer setup
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'webglCanvas';
      this.container.appendChild(this.canvas);
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    // 4. Build 3D World
    this.buildLighting();
    this.buildOcean();
    this.buildIslandAndRocks();
    this.buildLighthouseTower();
    this.buildInteriors();
    this.buildAtmosphericParticles();
    this.buildVoidFragments();

    // 5. Events
    window.addEventListener('resize', () => this.onResize());
    if (this.soundToggleBtn) {
      this.soundToggleBtn.addEventListener('click', () => {
        const soundOn = window.HorrorAudio?.toggleSound();
        this.updateSoundButtonUI(soundOn);
      });
    }

    // 6. Start Render Loop
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  updateSoundButtonUI(isOn) {
    if (!this.soundToggleBtn) return;
    this.soundToggleBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    const label = this.soundToggleBtn.querySelector('.sound-label');
    if (label) label.textContent = isOn ? 'SOUND ON' : 'SOUND OFF';
    const icon = this.soundToggleBtn.querySelector('.sound-icon');
    if (icon) icon.textContent = isOn ? '🔊' : '🔇';
  }

  buildLighting() {
    // Ambient moonlight / storm bounce
    const ambientLight = new THREE.AmbientLight(0x121e2d, 1.2);
    this.scene.add(ambientLight);

    // Cold moonlight directional
    this.moonLight = new THREE.DirectionalLight(0x7da4c8, 1.6);
    this.moonLight.position.set(80, 140, 100);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.width = 1024;
    this.moonLight.shadow.mapSize.height = 1024;
    this.moonLight.shadow.camera.near = 10;
    this.moonLight.shadow.camera.far = 400;
    this.moonLight.shadow.bias = -0.001;
    const d = 100;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.scene.add(this.moonLight);

    // Lightning Flash Light
    this.lightningLight = new THREE.PointLight(0xddeeff, 0, 800, 1.5);
    this.lightningLight.position.set(0, 150, -50);
    this.scene.add(this.lightningLight);
  }

  buildOcean() {
    // Large wave mesh
    const oceanGeo = new THREE.PlaneGeometry(600, 600, 96, 96);
    oceanGeo.rotateX(-Math.PI / 2);

    // Store base vertices for procedural wave animation
    const pos = oceanGeo.attributes.position;
    this.oceanBaseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.oceanBaseY[i] = pos.getY(i);
    }

    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x081320,
      roughness: 0.18,
      metalness: 0.75,
      flatShading: true
    });

    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = -0.5;
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);
  }

  buildIslandAndRocks() {
    this.islandGroup = new THREE.Group();

    // Dark jagged shoreline rock base
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x0c1218,
      roughness: 0.85,
      metalness: 0.2,
      flatShading: true
    });

    // Central reef mound
    const baseGeo = new THREE.CylinderGeometry(28, 45, 12, 18);
    const pos = baseGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      v.x += (Math.random() - 0.5) * 4.5;
      v.z += (Math.random() - 0.5) * 4.5;
      v.y += (Math.random() - 0.5) * 2.0;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    baseGeo.computeVertexNormals();

    const islandBase = new THREE.Mesh(baseGeo, rockMat);
    islandBase.position.y = 4.5;
    islandBase.receiveShadow = true;
    islandBase.castShadow = true;
    this.islandGroup.add(islandBase);

    // Surrounding jagged crags and sea stacks
    const cragGeo = new THREE.DodecahedronGeometry(5, 1);
    for (let i = 0; i < 14; i++) {
      const crag = new THREE.Mesh(cragGeo, rockMat);
      const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const radius = 22 + Math.random() * 16;
      crag.position.set(Math.cos(angle) * radius, Math.random() * 3 + 1, Math.sin(angle) * radius);
      crag.scale.set(1.2 + Math.random() * 1.5, 2.0 + Math.random() * 3.0, 1.2 + Math.random() * 1.5);
      crag.rotation.set(Math.random() * 0.6, Math.random() * Math.PI, Math.random() * 0.6);
      crag.castShadow = true;
      crag.receiveShadow = true;
      this.islandGroup.add(crag);
    }

    this.scene.add(this.islandGroup);
  }

  buildLighthouseTower() {
    this.towerGroup = new THREE.Group();

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x182430,
      roughness: 0.88,
      metalness: 0.15
    });

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x0a0f14,
      roughness: 0.5,
      metalness: 0.8
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xaad4f5,
      transparent: true,
      opacity: 0.35,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.85,
      ior: 1.45
    });

    // 1. Tower Outer Shaft (Height 58 units, hollowed)
    const towerGeo = new THREE.CylinderGeometry(7.5, 12.5, 58, 24, 12, true);
    const towerMesh = new THREE.Mesh(towerGeo, stoneMat);
    towerMesh.position.y = 35;
    towerMesh.castShadow = true;
    towerMesh.receiveShadow = true;
    this.towerGroup.add(towerMesh);

    // 2. Tower Inner Wall (For interior camera shots)
    const innerGeo = new THREE.CylinderGeometry(7.2, 12.2, 58, 24, 1, true);
    innerGeo.scale(-1, 1, 1); // Flip normals inward
    const innerMesh = new THREE.Mesh(innerGeo, stoneMat);
    innerMesh.position.y = 35;
    innerMesh.receiveShadow = true;
    this.towerGroup.add(innerMesh);

    // 3. Entrance Arch & Door (Floor 1 Entrance)
    const doorFrameGeo = new THREE.BoxGeometry(4.2, 6.8, 2.2);
    const doorFrame = new THREE.Mesh(doorFrameGeo, stoneMat);
    doorFrame.position.set(0, 9.4, 12.6);
    this.towerGroup.add(doorFrame);

    // Heavy iron-studded door (hinged on left)
    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(-1.8, 9.4, 13.5);

    const doorGeo = new THREE.BoxGeometry(3.6, 6.2, 0.4);
    doorGeo.translate(1.8, 0, 0); // Pivot on left edge
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x1a1512,
      roughness: 0.75,
      metalness: 0.65
    });
    this.doorMesh = new THREE.Mesh(doorGeo, doorMat);
    this.doorMesh.castShadow = true;
    this.doorPivot.add(this.doorMesh);
    this.towerGroup.add(this.doorPivot);

    // 4. Balcony Gallery (Floor 5 exterior)
    const galleryBaseGeo = new THREE.CylinderGeometry(9.8, 8.2, 2.0, 24);
    const galleryBase = new THREE.Mesh(galleryBaseGeo, ironMat);
    galleryBase.position.y = 64.5;
    galleryBase.castShadow = true;
    this.towerGroup.add(galleryBase);

    // Cast iron gallery railing
    const railingGeo = new THREE.TorusGeometry(9.4, 0.25, 8, 32);
    railingGeo.rotateX(Math.PI / 2);
    const railing = new THREE.Mesh(railingGeo, ironMat);
    railing.position.y = 66.2;
    this.towerGroup.add(railing);

    // 5. Lantern Room Enclosure (Glass cage)
    const lanternGlassGeo = new THREE.CylinderGeometry(7.2, 7.2, 8.5, 16, 1, true);
    const lanternGlass = new THREE.Mesh(lanternGlassGeo, glassMat);
    lanternGlass.position.y = 69.5;
    this.towerGroup.add(lanternGlass);

    // Roof dome
    const roofGeo = new THREE.ConeGeometry(8.2, 5.0, 24);
    const roof = new THREE.Mesh(roofGeo, ironMat);
    roof.position.y = 75.8;
    this.towerGroup.add(roof);

    // 6. Rotating Beacon Assembly & Volumetric Light Beam
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 69.5, 0);

    // Core bulb/lens
    const lensGeo = new THREE.SphereGeometry(1.6, 16, 16);
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xe6f4ff });
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    this.beaconGroup.add(lensMesh);

    // Sweeping Spotlight
    this.beaconSpot = new THREE.SpotLight(0xa5d5ff, 12.0, 450, Math.PI / 7, 0.45, 1.2);
    this.beaconSpot.position.set(0, 0, 0);
    this.beaconSpotTarget = new THREE.Object3D();
    this.beaconSpotTarget.position.set(0, -10, 150);
    this.beaconGroup.add(this.beaconSpotTarget);
    this.beaconSpot.target = this.beaconSpotTarget;
    this.beaconSpot.castShadow = true;
    this.beaconGroup.add(this.beaconSpot);

    // Volumetric Light Cone Mesh (Additive transparent cone)
    const coneGeo = new THREE.ConeGeometry(24, 220, 32, 1, true);
    coneGeo.rotateX(-Math.PI / 2);
    coneGeo.translate(0, 0, 110);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x8ec7f5,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.beaconVolumetricCone = new THREE.Mesh(coneGeo, coneMat);
    this.beaconGroup.add(this.beaconVolumetricCone);

    this.towerGroup.add(this.beaconGroup);
    this.scene.add(this.towerGroup);
  }

  buildInteriors() {
    this.interiorGroup = new THREE.Group();

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x0a0f14,
      roughness: 0.5,
      metalness: 0.8
    });

    // ── FLOOR 1: ENTRANCE RELICS ────────────────────────────
    const floor1Y = 7.0;
    // Stone flagged floor
    const floor1Geo = new THREE.CylinderGeometry(11.8, 11.8, 0.8, 24);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.9 });
    const floor1 = new THREE.Mesh(floor1Geo, floorMat);
    floor1.position.y = floor1Y;
    floor1.receiveShadow = true;
    this.interiorGroup.add(floor1);

    // Wooden table
    const tableGeo = new THREE.BoxGeometry(4.5, 2.2, 2.4);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x241810, roughness: 0.85 });
    const table = new THREE.Mesh(tableGeo, woodMat);
    table.position.set(0, floor1Y + 1.5, 2.0);
    table.castShadow = true;
    table.receiveShadow = true;
    this.interiorGroup.add(table);

    // Relic: Antique Brass Compass
    const compassBaseGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.15, 16);
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xcaa055, metalness: 0.85, roughness: 0.3 });
    const compassBase = new THREE.Mesh(compassBaseGeo, brassMat);
    compassBase.position.set(-1.2, floor1Y + 2.7, 2.0);
    this.interiorGroup.add(compassBase);

    // Spinning compass needle
    const needleGeo = new THREE.ConeGeometry(0.08, 0.6, 6);
    needleGeo.rotateX(Math.PI / 2);
    const needleMat = new THREE.MeshBasicMaterial({ color: 0xcc2222 });
    this.compassNeedle = new THREE.Mesh(needleGeo, needleMat);
    this.compassNeedle.position.set(-1.2, floor1Y + 2.82, 2.0);
    this.interiorGroup.add(this.compassNeedle);

    // Relic: Broken Clock stopped at 4:04
    const clockGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.2, 20);
    clockGeo.rotateX(Math.PI / 2);
    const clockMat = new THREE.MeshStandardMaterial({ color: 0xe0d8c8, roughness: 0.5 });
    const clock = new THREE.Mesh(clockGeo, clockMat);
    clock.position.set(1.2, floor1Y + 3.2, 2.0);
    this.interiorGroup.add(clock);

    // Maritime Hurricane Lantern on table
    const lanternLight = new THREE.PointLight(0xffaa44, 2.5, 25, 1.2);
    lanternLight.position.set(0, floor1Y + 3.2, 2.0);
    lanternLight.castShadow = true;
    this.interiorGroup.add(lanternLight);
    this.interiorLights.push({ light: lanternLight, baseIntensity: 2.5, speed: 8.0 });

    // ── FLOOR 2: THE INFINITE SPIRAL STAIRCASE ───────────────
    const stairMat = new THREE.MeshStandardMaterial({ color: 0x161e27, roughness: 0.8 });
    const stepCount = 42;
    for (let i = 0; i < stepCount; i++) {
      const angle = i * 0.42;
      const radius = 6.2;
      const stepY = floor1Y + 1.0 + i * 0.55;
      const stepGeo = new THREE.BoxGeometry(3.5, 0.35, 1.2);
      const step = new THREE.Mesh(stepGeo, stairMat);
      step.position.set(Math.cos(angle) * radius, stepY, Math.sin(angle) * radius);
      step.rotation.y = -angle;
      step.castShadow = true;
      step.receiveShadow = true;
      this.interiorGroup.add(step);
    }

    // Eerie blue torch on staircase wall
    const torchLight = new THREE.PointLight(0x5599dd, 2.0, 20, 1.4);
    torchLight.position.set(0, 22, 0);
    this.interiorGroup.add(torchLight);
    this.interiorLights.push({ light: torchLight, baseIntensity: 2.0, speed: 6.0 });

    // ── FLOOR 3: THE IMPOSSIBLE WINDOWS ──────────────────────
    const floor3Y = 32.0;
    const floor3Geo = new THREE.CylinderGeometry(8.5, 8.5, 0.8, 24);
    const floor3 = new THREE.Mesh(floor3Geo, floorMat);
    floor3.position.y = floor3Y;
    floor3.receiveShadow = true;
    this.interiorGroup.add(floor3);

    // 4 Arched Windows looking into 4 strange realities
    const windowColors = [
      0xffdd88, // Window 1: Impossible Sunny Beach
      0x88ccff, // Window 2: Identical distant phantom lighthouse
      0xbbeeff, // Window 3: Frozen ghost ship
      0x220033  // Window 4: Endless black void
    ];

    for (let w = 0; w < 4; w++) {
      const angle = (w * Math.PI) / 2;
      const winLight = new THREE.PointLight(windowColors[w], 3.0, 18, 1.2);
      const r = 7.8;
      winLight.position.set(Math.cos(angle) * r, floor3Y + 3.5, Math.sin(angle) * r);
      this.interiorGroup.add(winLight);

      // Glowing window pane aperture
      const paneGeo = new THREE.PlaneGeometry(2.4, 4.5);
      const paneMat = new THREE.MeshBasicMaterial({ color: windowColors[w] });
      const pane = new THREE.Mesh(paneGeo, paneMat);
      pane.position.set(Math.cos(angle) * (r + 0.2), floor3Y + 3.5, Math.sin(angle) * (r + 0.2));
      pane.rotation.y = -angle + Math.PI / 2;
      this.interiorGroup.add(pane);
    }

    // ── FLOOR 4: THE SIGNAL ROOM (404.5 MHz) ─────────────────
    const floor4Y = 44.0;
    const floor4Geo = new THREE.CylinderGeometry(8.0, 8.0, 0.8, 24);
    const floor4 = new THREE.Mesh(floor4Geo, floorMat);
    floor4.position.y = floor4Y;
    floor4.receiveShadow = true;
    this.interiorGroup.add(floor4);

    // Radio transmitter console
    const rackGeo = new THREE.BoxGeometry(4.0, 3.8, 1.8);
    const rackMat = new THREE.MeshStandardMaterial({ color: 0x1f2824, metalness: 0.7, roughness: 0.4 });
    const radioRack = new THREE.Mesh(rackGeo, rackMat);
    radioRack.position.set(0, floor4Y + 2.3, -3.2);
    radioRack.castShadow = true;
    this.interiorGroup.add(radioRack);

    // Oscilloscope Screen with live green waveform
    const oscGeo = new THREE.CircleGeometry(0.7, 24);
    const oscMat = new THREE.MeshBasicMaterial({ color: 0x22ff55 });
    const oscScreen = new THREE.Mesh(oscGeo, oscMat);
    oscScreen.position.set(-0.9, floor4Y + 2.8, -2.28);
    this.interiorGroup.add(oscScreen);

    // Glowing Vacuum tubes
    for (let t = 0; t < 6; t++) {
      const tubeGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.6, 12);
      const tubeMat = new THREE.MeshBasicMaterial({ color: 0xff6611 });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.set(0.2 + t * 0.32, floor4Y + 3.5, -2.5);
      this.interiorGroup.add(tube);
    }

    const radioGlow = new THREE.PointLight(0x22ff66, 1.8, 14, 1.5);
    radioGlow.position.set(0, floor4Y + 3.0, -2.0);
    this.interiorGroup.add(radioGlow);
    this.interiorLights.push({ light: radioGlow, baseIntensity: 1.8, speed: 12.0 });

    // ── FLOOR 5: LANTERN ROOM & CRT TERMINAL ────────────────
    const floor5Y = 56.0;
    const floor5Geo = new THREE.CylinderGeometry(7.6, 7.6, 0.8, 24);
    const floor5 = new THREE.Mesh(floor5Geo, floorMat);
    floor5.position.y = floor5Y;
    floor5.receiveShadow = true;
    this.interiorGroup.add(floor5);

    // CRT Computer Terminal Pedestal & Monitor
    const termBaseGeo = new THREE.BoxGeometry(1.6, 2.4, 1.6);
    const termBase = new THREE.Mesh(termBaseGeo, ironMat);
    termBase.position.set(0, floor5Y + 1.2, 0);
    this.interiorGroup.add(termBase);

    // CRT Bezel
    const bezelGeo = new THREE.BoxGeometry(2.4, 1.9, 1.8);
    const bezel = new THREE.Mesh(bezelGeo, ironMat);
    bezel.position.set(0, floor5Y + 3.2, 0);
    this.interiorGroup.add(bezel);

    // Canvas-backed CRT Screen for dynamic typing
    this.terminalCanvas = document.createElement('canvas');
    this.terminalCanvas.width = 512;
    this.terminalCanvas.height = 384;
    this.terminalCtx = this.terminalCanvas.getContext('2d');
    this.updateTerminalScreenText('INITIALIZING...');

    this.terminalTexture = new THREE.CanvasTexture(this.terminalCanvas);
    const screenGeo = new THREE.PlaneGeometry(2.0, 1.5);
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.terminalTexture,
      toneMapped: false
    });
    this.terminalScreenMesh = new THREE.Mesh(screenGeo, screenMat);
    this.terminalScreenMesh.position.set(0, floor5Y + 3.2, 0.92);
    this.interiorGroup.add(this.terminalScreenMesh);

    // Green CRT phosphor ambient glow
    this.terminalLight = new THREE.PointLight(0x44ff88, 2.8, 16, 1.2);
    this.terminalLight.position.set(0, floor5Y + 3.5, 1.5);
    this.interiorGroup.add(this.terminalLight);
    this.interiorLights.push({ light: this.terminalLight, baseIntensity: 2.8, speed: 14.0 });

    this.scene.add(this.interiorGroup);
  }

  updateTerminalScreenText(textLines) {
    if (!this.terminalCtx) return;
    const ctx = this.terminalCtx;
    ctx.fillStyle = '#020d06';
    ctx.fillRect(0, 0, 512, 384);

    // Scanlines
    ctx.fillStyle = 'rgba(0, 40, 10, 0.3)';
    for (let y = 0; y < 384; y += 4) {
      ctx.fillRect(0, y, 512, 2);
    }

    // Green CRT text
    ctx.font = '22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#55ff99';
    ctx.shadowColor = '#55ff99';
    ctx.shadowBlur = 8;

    const lines = Array.isArray(textLines) ? textLines : [textLines];
    lines.forEach((line, idx) => {
      ctx.fillText(line, 28, 48 + idx * 34);
    });

    if (this.terminalTexture) {
      this.terminalTexture.needsUpdate = true;
    }
  }

  buildAtmosphericParticles() {
    // 3D Storm Rain Streaks
    const rainCount = 1800;
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 3);

    for (let i = 0; i < rainCount * 3; i += 3) {
      rainPositions[i] = (Math.random() - 0.5) * 180;
      rainPositions[i + 1] = Math.random() * 100;
      rainPositions[i + 2] = (Math.random() - 0.5) * 180;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));

    const rainMat = new THREE.PointsMaterial({
      color: 0x99bbdd,
      size: 0.7,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    });

    this.rainParticles = new THREE.Points(rainGeo, rainMat);
    this.scene.add(this.rainParticles);
  }

  buildVoidFragments() {
    // Floating digital fragments for Act 8 (The Dissolution)
    this.voidGroup = new THREE.Group();
    const fragMat = new THREE.MeshBasicMaterial({
      color: 0x336688,
      wireframe: true,
      transparent: true,
      opacity: 0.0
    });

    for (let i = 0; i < 60; i++) {
      const geo = new THREE.PlaneGeometry(1.5 + Math.random() * 3, 0.8 + Math.random() * 2);
      const mesh = new THREE.Mesh(geo, fragMat);
      mesh.position.set(
        (Math.random() - 0.5) * 80,
        40 + (Math.random() - 0.5) * 60,
        (Math.random() - 0.5) * 80
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.voidFragments.push({
        mesh,
        rotSpeed: new THREE.Vector3(Math.random() * 0.02, Math.random() * 0.02, Math.random() * 0.02),
        floatSpeed: 0.05 + Math.random() * 0.1
      });
      this.voidGroup.add(mesh);
    }
    this.scene.add(this.voidGroup);
  }

  // ── CINEMATIC CAMERA DIRECTOR & TIMELINE ────────────────────
  updateCinematicTimeline(dt) {
    this.elapsedTime += dt;
    const t = this.elapsedTime;

    // Timeline Acts:
    // Act 1: 0s  - 14s  Approaching from the ocean
    // Act 2: 14s - 26s  Shore rocks & Heavy door creaking open
    // Act 3: 26s - 40s  Floor 1: Entrance relics (compass, 4:04 clock)
    // Act 4: 40s - 54s  Floor 2: Spiral staircase & wall inscriptions
    // Act 5: 54s - 68s  Floor 3: The 4 impossible windows
    // Act 6: 68s - 80s  Floor 4: Signal room 404.5 MHz radio lock
    // Act 7: 80s - 94s  Floor 5: Lantern room & CRT Terminal revelation
    // Act 8: 94s - 120s The Dissolution into the Endless Void (then loops smoothly)

    let act = 1;
    let actProgress = 0;

    if (t < 14) {
      act = 1;
      actProgress = t / 14;
    } else if (t < 26) {
      act = 2;
      actProgress = (t - 14) / 12;
    } else if (t < 40) {
      act = 3;
      actProgress = (t - 26) / 14;
    } else if (t < 54) {
      act = 4;
      actProgress = (t - 40) / 14;
    } else if (t < 68) {
      act = 5;
      actProgress = (t - 54) / 14;
    } else if (t < 80) {
      act = 6;
      actProgress = (t - 68) / 12;
    } else if (t < 94) {
      act = 7;
      actProgress = (t - 80) / 14;
    } else if (t < 125) {
      act = 8;
      actProgress = (t - 94) / 31;
    } else {
      // Loop seamlessly back to Act 1
      this.elapsedTime = 0;
      this.resetVoidState();
      return;
    }

    if (act !== this.currentAct) {
      this.currentAct = act;
      window.HorrorAudio?.setAct(act);
      this.onActChange(act);
    }

    this.interpolateCamera(act, actProgress);
  }

  onActChange(act) {
    switch (act) {
      case 1:
        this.setSubtitles(
          "SOMEWHERE BEYOND THE MAP",
          "There is a place that was never supposed to exist."
        );
        break;
      case 2:
        this.setSubtitles(
          "THE ROCKY SHORE",
          "No ships reach here. The door opens on its own."
        );
        window.HorrorAudio?.triggerDoorCreak();
        break;
      case 3:
        this.setSubtitles(
          "FLOOR I · THE ENTRANCE",
          '"The clocks stopped here. The sea did not."'
        );
        break;
      case 4:
        this.setSubtitles(
          "FLOOR II · THE STAIRCASE",
          '"The stairs weren\'t this long yesterday."'
        );
        break;
      case 5:
        this.setSubtitles(
          "FLOOR III · THE WINDOWS",
          "Four horizons. None of them belong to this world."
        );
        break;
      case 6:
        this.setSubtitles(
          "FLOOR IV · THE SIGNAL ROOM",
          '[FREQUENCY 404.5 MHz] · "I think the lighthouse is the thing we\'re looking for."'
        );
        break;
      case 7:
        this.setSubtitles(
          "FLOOR V · THE LANTERN ROOM",
          "404 — THIS PLACE DOES NOT EXIST."
        );
        this.updateTerminalScreenText([
          "SYSTEM RECOVERING...",
          "SIGNAL: UNSTABLE",
          "LOCATION: UNDEFINED",
          "",
          "404",
          "THIS PLACE DOES NOT EXIST."
        ]);
        break;
      case 8:
        this.setSubtitles(
          "ERROR 404",
          '"YOU WERE NEVER MEANT TO EXIST HERE."'
        );
        this.triggerVoidDissolution();
        break;
    }
  }

  setSubtitles(eyebrow, text) {
    if (!this.subtitlesEl) return;
    this.subtitlesEl.innerHTML = `
      <span class="subtitle-eyebrow">${eyebrow}</span>
      <p class="subtitle-text">${text}</p>
    `;
    this.subtitlesEl.classList.remove('is-active');
    void this.subtitlesEl.offsetWidth; // Trigger reflow for transition
    this.subtitlesEl.classList.add('is-active');
  }

  interpolateCamera(act, p) {
    // Smooth cosine ease
    const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);

    let startPos, endPos, startLook, endLook;

    switch (act) {
      case 1: // Ocean approach
        startPos = new THREE.Vector3(0, 8, 140);
        endPos = new THREE.Vector3(0, 11, 40);
        startLook = new THREE.Vector3(0, 42, 0);
        endLook = new THREE.Vector3(0, 24, 0);
        break;
      case 2: // Shore & Door opening
        startPos = new THREE.Vector3(0, 11, 40);
        endPos = new THREE.Vector3(0, 10.5, 14.5);
        startLook = new THREE.Vector3(0, 10.2, 12.0);
        endLook = new THREE.Vector3(0, 10.2, 8.0);

        // Open door smoothly
        this.doorAngle = THREE.MathUtils.lerp(0, -Math.PI * 0.55, ease);
        if (this.doorPivot) this.doorPivot.rotation.y = this.doorAngle;
        break;
      case 3: // Floor 1 Entrance Relics
        startPos = new THREE.Vector3(0, 10.2, 11.5);
        endPos = new THREE.Vector3(0, 9.8, 4.5);
        startLook = new THREE.Vector3(0, 9.5, 2.0);
        endLook = new THREE.Vector3(-1.0, 9.2, 2.0); // Focus on spinning compass & clock
        break;
      case 4: // Floor 2 Spiral Staircase Ascension
        {
          const thetaStart = 0;
          const thetaEnd = Math.PI * 3.5; // Multiple spiral turns
          const theta = THREE.MathUtils.lerp(thetaStart, thetaEnd, ease);
          const r = 3.5;
          const y = THREE.MathUtils.lerp(11, 30, ease);

          this.camera.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
          this.camera.lookAt(0, y + 6, 0); // Looking up into the infinite spiral
          return;
        }
      case 5: // Floor 3 Windows pan
        {
          const theta = THREE.MathUtils.lerp(0, Math.PI * 2.0, ease);
          startPos = new THREE.Vector3(0, 35.5, 0);
          this.camera.position.copy(startPos);
          this.camera.lookAt(Math.cos(theta) * 12, 36.0, Math.sin(theta) * 12);
          return;
        }
      case 6: // Floor 4 Radio Signal Room
        startPos = new THREE.Vector3(0, 46.5, 2.5);
        endPos = new THREE.Vector3(0, 46.8, -1.0);
        startLook = new THREE.Vector3(0, 46.5, -3.2); // Radio rack
        endLook = new THREE.Vector3(0, 47.0, -3.2);
        break;
      case 7: // Floor 5 Lantern Room & CRT Terminal
        startPos = new THREE.Vector3(0, 58.5, 4.5);
        endPos = new THREE.Vector3(0, 59.2, 1.8);
        startLook = new THREE.Vector3(0, 59.2, 0.9); // Screen
        endLook = new THREE.Vector3(0, 59.2, 0.9);
        break;
      case 8: // The Void
        startPos = new THREE.Vector3(0, 59.2, 1.8);
        endPos = new THREE.Vector3(0, 68.0, 35.0); // Drift backward into empty abyss
        startLook = new THREE.Vector3(0, 59.0, 0);
        endLook = new THREE.Vector3(0, 50.0, 0);
        break;
    }

    if (startPos && endPos) {
      this.camera.position.lerpVectors(startPos, endPos, ease);

      // Subtle handheld horror camera shake
      if (!this.reducedMotion) {
        const shakeX = Math.sin(this.elapsedTime * 3.5) * 0.04;
        const shakeY = Math.cos(this.elapsedTime * 2.8) * 0.03;
        this.camera.position.x += shakeX;
        this.camera.position.y += shakeY;
      }

      const curLook = new THREE.Vector3().lerpVectors(startLook, endLook, ease);
      this.camera.lookAt(curLook);
    }
  }

  triggerVoidDissolution() {
    this.isVoidDissolving = true;
    if (this.voidEndingEl) {
      this.voidEndingEl.classList.add('is-active');
    }
  }

  resetVoidState() {
    this.isVoidDissolving = false;
    this.voidDissolveProgress = 0;
    if (this.voidEndingEl) {
      this.voidEndingEl.classList.remove('is-active');
    }
    if (this.oceanMesh) this.oceanMesh.scale.set(1, 1, 1);
    if (this.towerGroup) this.towerGroup.visible = true;
    if (this.islandGroup) this.islandGroup.visible = true;
    if (this.beaconSpot) this.beaconSpot.intensity = 12.0;
    this.scene.fog.color.setHex(0x08101c);
    this.scene.background.setHex(0x060c16);
  }

  animate() {
    requestAnimationFrame(this.animate);

    const dt = this.clock.getDelta();
    const time = this.clock.getElapsedTime();

    // 1. Update timeline and camera
    this.updateCinematicTimeline(dt);

    // 2. Animate Ocean Waves
    if (this.oceanMesh && !this.isVoidDissolving) {
      const pos = this.oceanMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        // Gerstner compound wave formula
        const wave1 = Math.sin(x * 0.04 + time * 1.8) * 1.6;
        const wave2 = Math.cos(z * 0.05 + time * 1.4) * 1.4;
        const wave3 = Math.sin((x + z) * 0.08 + time * 2.2) * 0.6;
        pos.setY(i, this.oceanBaseY[i] + wave1 + wave2 + wave3);
      }
      this.oceanMesh.geometry.computeVertexNormals();
      this.oceanMesh.geometry.attributes.position.needsUpdate = true;
    }

    // 3. Rotate Lighthouse Beacon (stops in Act 8)
    if (this.beaconGroup) {
      if (!this.isVoidDissolving) {
        this.beaconGroup.rotation.y = time * 1.2;
      } else {
        // Beacon shuts off in the void
        if (this.beaconSpot) this.beaconSpot.intensity = THREE.MathUtils.lerp(this.beaconSpot.intensity, 0, 0.05);
        if (this.beaconVolumetricCone) this.beaconVolumetricCone.material.opacity = THREE.MathUtils.lerp(this.beaconVolumetricCone.material.opacity, 0, 0.05);
      }
    }

    // 4. Spin Compass Needle erratically (Floor 1)
    if (this.compassNeedle) {
      this.compassNeedle.rotation.z = Math.sin(time * 6.0) * 1.2 + Math.cos(time * 14.0) * 0.8;
    }

    // 5. Flicker Interior Lights
    this.interiorLights.forEach(({ light, baseIntensity, speed }) => {
      const flicker = Math.sin(time * speed) * 0.15 + (Math.random() - 0.5) * 0.25;
      light.intensity = Math.max(0, baseIntensity + flicker);
    });

    // 6. Rain particles animation
    if (this.rainParticles) {
      const pos = this.rainParticles.geometry.attributes.position;
      for (let i = 1; i < pos.count * 3; i += 3) {
        pos.array[i] -= 2.2;
        if (pos.array[i] < -2) {
          pos.array[i] = 95;
        }
      }
      this.rainParticles.geometry.attributes.position.needsUpdate = true;
    }

    // 7. Periodic Distant Lightning Flash
    if (!this.isVoidDissolving && Math.random() < 0.004) {
      if (this.lightningLight) {
        this.lightningLight.intensity = 18;
        setTimeout(() => { if (this.lightningLight) this.lightningLight.intensity = 0; }, 70);
        setTimeout(() => { if (this.lightningLight) this.lightningLight.intensity = 12; }, 120);
        setTimeout(() => { if (this.lightningLight) this.lightningLight.intensity = 0; }, 180);
      }
      window.HorrorAudio?.triggerThunder();
    }

    // 8. Handle Void Dissolution progression (Act 8)
    if (this.isVoidDissolving) {
      this.voidDissolveProgress = Math.min(1.0, this.voidDissolveProgress + dt * 0.15);
      const v = this.voidDissolveProgress;

      // Collapse ocean and island into the void
      if (this.oceanMesh) {
        const s = Math.max(0.001, 1 - v);
        this.oceanMesh.scale.set(s, s, s);
      }
      this.scene.fog.density = THREE.MathUtils.lerp(0.012, 0.002, v);
      this.scene.fog.color.lerp(new THREE.Color(0x000000), 0.02);
      this.scene.background.lerp(new THREE.Color(0x000000), 0.02);

      // Animate floating digital void fragments
      this.voidFragments.forEach(({ mesh, rotSpeed, floatSpeed }) => {
        mesh.material.opacity = Math.min(0.65, v * 0.8);
        mesh.rotation.x += rotSpeed.x;
        mesh.rotation.y += rotSpeed.y;
        mesh.position.y += floatSpeed;
      });
    }

    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    if (!this.camera || !this.renderer) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }
}

// Auto-boot 3D Cinematic Horror Experience when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  window.Cinematic3D = new CinematicHorrorEngine();
});
