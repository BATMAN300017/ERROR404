/**
 * cinematic-3d.js — Photorealistic First-Person 3D Psychological Horror Cinematic
 *
 * Recreates the complete 12-scene sequence from the storyboard:
 *  - Scene 01: The Eyes Open (Ground view, stormy sky, moon, animated hands, standing up)
 *  - Scene 02: The Endless Ocean (Moving waves, moonlight reflection, ghost ships in fog)
 *  - Scene 03: The First Inscription ("YOU SHOULD NOT HAVE COME HERE.")
 *  - Scene 04: The Red-Eyed Shadow (180° turn, towering silhouette, glowing red eyes, jump scare)
 *  - Scene 05: The Injured Run (Uneven limping footsteps, camera shake, breath, lighthouse looming)
 *  - Scene 06: The Lighthouse Exterior ("IT KNOWS YOU ARE HERE.", rotating beacon, door creak)
 *  - Scene 07: The Entrance Hall (Decayed interior, water dripping, "SOME THINGS SHOULD REMAIN LOST.")
 *  - Scene 08: The Staircase (Endless spiral climb, "THE STAIRS WERE SHORTER BEFORE.")
 *  - Scene 09: The Windows (Ghost ships close outside, "THOSE SHIPS NEVER REACHED THE SHORE.")
 *  - Scene 10: The Signal Room (Vacuum tubes, radio broadcasts: 5 transmissions + whisper)
 *  - Scene 11: The Lantern Room (Fresnel lens, "IF YOU MADE IT THIS FAR...", CRT terminal)
 *  - Scene 12: The Final Revelation (Lighthouse stops, ocean vanishes into void, "YOU WERE NEVER MEANT TO EXIST HERE.")
 *
 * 100% automated spectator cinematic. No user input.
 */

import * as THREE from '/js/vendor/three.module.js';

class PhotorealisticHorrorCinematic {
  constructor() {
    this.canvas = document.getElementById('webglCanvas');
    this.subtitlesEl = document.getElementById('cinematicSubtitles');
    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.eyelidTop = document.getElementById('eyelidTop');
    this.eyelidBottom = document.getElementById('eyelidBottom');
    this.glitchOverlay = document.getElementById('glitchOverlay');
    this.blackoutOverlay = document.getElementById('blackoutOverlay');
    this.voidEnding = document.getElementById('voidEnding');

    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Timeline state
    this.clock = new THREE.Clock();
    this.elapsedTime = 0;
    this.currentSceneIndex = 1;
    this.totalDuration = 118; // 118 seconds total cinematic

    // 3D Objects
    this.firstPersonHands = null;
    this.handLeft = null;
    this.handRight = null;
    this.oceanMesh = null;
    this.oceanBaseY = null;
    this.ghostShips = [];
    this.creatureGroup = null;
    this.creatureEyes = [];
    this.doorPivot = null;
    this.beaconGroup = null;
    this.beaconSpot = null;
    this.beaconVolumetricCone = null;
    this.moonLight = null;
    this.terminalCanvas = null;
    this.terminalCtx = null;
    this.terminalTexture = null;
    this.rainParticles = null;
    this.voidFragments = [];
    this.flickerLights = [];

    // Limping cadence state
    this.limpCycle = 0;
    this.isLimping = false;
    this.jumpScareTriggered = false;
    this.voidDissolving = false;

    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.init();
  }

  init() {
    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040810);
    this.scene.fog = new THREE.FogExp2(0x060c18, 0.015);

    // 2. Camera setup
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.1, 1400);

    // 3. Renderer setup
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'webglCanvas';
      document.body.appendChild(this.canvas);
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
    this.renderer.toneMappingExposure = 0.95;

    // 4. Construct Photorealistic Environment
    this.buildSkyAndMoon();
    this.buildLighting();
    this.buildOcean();
    this.buildRockyBeachAndCliff();
    this.buildGhostShips();
    this.buildShadowCreature();
    this.buildLighthouseStructure();
    this.buildInteriorChambers();
    this.buildFirstPersonHands();
    this.buildAtmosphere();

    // 5. Setup Events
    window.addEventListener('resize', () => this.onResize());
    if (this.soundToggleBtn) {
      this.soundToggleBtn.addEventListener('click', () => {
        const soundOn = window.HorrorAudio?.toggleSound();
        this.updateSoundButtonUI(soundOn);
      });
    }

    // 6. Begin Cinematic Loop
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

  buildSkyAndMoon() {
    // Atmospheric procedural stormy night sky with parted clouds
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 1024;
    skyCanvas.height = 512;
    const sctx = skyCanvas.getContext('2d');

    // Midnight ocean storm gradient
    const skyGrad = sctx.createLinearGradient(0, 0, 0, 512);
    skyGrad.addColorStop(0, '#02060e');
    skyGrad.addColorStop(0.25, '#06101c');
    skyGrad.addColorStop(0.55, '#0b1b2d');
    skyGrad.addColorStop(0.8, '#14273c');
    skyGrad.addColorStop(1, '#081422');
    sctx.fillStyle = skyGrad;
    sctx.fillRect(0, 0, 1024, 512);

    // Deep stormy cloud masses parting around the moon
    sctx.fillStyle = 'rgba(6, 14, 26, 0.75)';
    for (let i = 0; i < 48; i++) {
      const cx = (i * 27) % 1024;
      const cy = 70 + Math.sin(i * 1.5) * 85;
      const r = 90 + (i * 17) % 110;
      sctx.beginPath();
      sctx.arc(cx, cy, r, 0, Math.PI * 2);
      sctx.fill();
    }

    // Moonlight break & radiant halo
    const moonBreak = sctx.createRadialGradient(512, 175, 15, 512, 175, 290);
    moonBreak.addColorStop(0, 'rgba(235, 246, 255, 0.95)');
    moonBreak.addColorStop(0.12, 'rgba(180, 215, 245, 0.65)');
    moonBreak.addColorStop(0.35, 'rgba(125, 175, 225, 0.3)');
    moonBreak.addColorStop(0.65, 'rgba(40, 80, 130, 0.12)');
    moonBreak.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = moonBreak;
    sctx.fillRect(0, 0, 1024, 512);

    // Cratered glowing moon disk
    sctx.fillStyle = '#ffffff';
    sctx.beginPath();
    sctx.arc(512, 175, 34, 0, Math.PI * 2);
    sctx.fill();

    // Dark cloud wisps across the moon face
    sctx.fillStyle = 'rgba(10, 20, 34, 0.45)';
    sctx.beginPath();
    sctx.ellipse(498, 170, 58, 16, -0.25, 0, Math.PI * 2);
    sctx.fill();
    sctx.beginPath();
    sctx.ellipse(532, 186, 52, 13, 0.18, 0, Math.PI * 2);
    sctx.fill();

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    const skyGeo = new THREE.SphereGeometry(650, 32, 24);
    skyGeo.scale(-1, 1, 1);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, fog: false });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    // Glowing 3D Moon billboard
    const moonGeo = new THREE.CircleGeometry(22, 32);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xf5fbff, fog: false, side: THREE.DoubleSide });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.position.set(0, 210, -320);
    this.moonMesh.lookAt(0, 0, 0);
    this.scene.add(this.moonMesh);
  }

  buildLighting() {
    // Ambient night ocean bounce (cool blue)
    const ambient = new THREE.AmbientLight(0x182a3d, 1.4);
    this.scene.add(ambient);

    // Directional moonlight (casting dramatic shadows toward horizon)
    this.moonLight = new THREE.DirectionalLight(0xa5cbef, 2.4);
    this.moonLight.position.set(0, 210, -320);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.width = 1024;
    this.moonLight.shadow.mapSize.height = 1024;
    this.moonLight.shadow.camera.near = 50;
    this.moonLight.shadow.camera.far = 600;
    const d = 120;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.scene.add(this.moonLight);

    // Coastal Fill Light (illuminates wet shore rocks & player foreground)
    const shoreFill = new THREE.DirectionalLight(0x5a7d9f, 1.2);
    shoreFill.position.set(0, 60, 80);
    shoreFill.target.position.set(0, 0, -50);
    this.scene.add(shoreFill);
    this.scene.add(shoreFill.target);

    // Distant Lightning
    this.lightning = new THREE.PointLight(0xddeeff, 0, 900, 1.4);
    this.lightning.position.set(-80, 160, -180);
    this.scene.add(this.lightning);
  }

  buildOcean() {
    const oceanGeo = new THREE.PlaneGeometry(800, 800, 90, 90);
    oceanGeo.rotateX(-Math.PI / 2);

    const pos = oceanGeo.attributes.position;
    this.oceanBaseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.oceanBaseY[i] = pos.getY(i);
    }

    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x071524,
      roughness: 0.12,
      metalness: 0.75,
      flatShading: false
    });

    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = -0.5;
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);
  }

  buildRockyBeachAndCliff() {
    this.beachGroup = new THREE.Group();

    // Dark wet glistening coastal stone material
    const wetRockMat = new THREE.MeshStandardMaterial({
      color: 0x111822,
      roughness: 0.32,
      metalness: 0.2,
      flatShading: true
    });

    // Beach ground shoreline (top surface at y = 0.0)
    const beachGeo = new THREE.CylinderGeometry(40, 60, 6, 24);
    beachGeo.scale(1.4, 1, 1);
    const beach = new THREE.Mesh(beachGeo, wetRockMat);
    beach.position.set(0, -3.0, 10);
    beach.receiveShadow = true;
    this.beachGroup.add(beach);

    // The First Inscription Boulder (Scene 03 - placed on the right shore)
    const boulderGeo = new THREE.DodecahedronGeometry(1.1, 1);
    const boulder = new THREE.Mesh(boulderGeo, wetRockMat);
    boulder.position.set(3.8, 0.4, 4.2);
    boulder.rotation.set(0.25, -0.35, 0.15);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    this.beachGroup.add(boulder);

    // High-contrast blood-red carved inscription: "YOU SHOULD NOT HAVE COME HERE."
    const inscrCanvas = document.createElement('canvas');
    inscrCanvas.width = 512;
    inscrCanvas.height = 256;
    const ctx = inscrCanvas.getContext('2d');
    ctx.fillStyle = '#111822';
    ctx.fillRect(0, 0, 512, 256);
    ctx.font = 'bold 34px "Cormorant Garamond", serif';
    ctx.fillStyle = '#cc1e1e';
    ctx.shadowColor = '#4a0505';
    ctx.shadowBlur = 8;
    ctx.textAlign = 'center';
    ctx.fillText('YOU SHOULD NOT', 256, 95);
    ctx.fillText('HAVE COME HERE.', 256, 150);

    const inscrTex = new THREE.CanvasTexture(inscrCanvas);
    const inscrPlaneGeo = new THREE.PlaneGeometry(1.4, 0.7);
    const inscrPlaneMat = new THREE.MeshStandardMaterial({
      map: inscrTex,
      roughness: 0.35,
      transparent: true,
      opacity: 0.96
    });
    const inscrMesh = new THREE.Mesh(inscrPlaneGeo, inscrPlaneMat);
    inscrMesh.position.set(3.5, 0.55, 5.0);
    inscrMesh.rotation.set(-0.2, -0.4, 0);
    this.beachGroup.add(inscrMesh);

    // Cliff base rising to the lighthouse on the east cliffside
    const cliffGeo = new THREE.ConeGeometry(28, 28, 14);
    const cliff = new THREE.Mesh(cliffGeo, wetRockMat);
    cliff.position.set(70, 12, -15);
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    this.beachGroup.add(cliff);

    this.scene.add(this.beachGroup);
  }

  buildGhostShips() {
    this.shipGroup = new THREE.Group();

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x090e15, roughness: 0.9 });
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0x5a6d80,
      roughness: 0.95,
      transparent: true,
      opacity: 0.65
    });

    // Helper to build a three-masted ghost ship with flickering lantern
    const createShip = (x, y, z, scale, rotY) => {
      const ship = new THREE.Group();
      ship.position.set(x, y, z);
      ship.scale.set(scale, scale, scale);
      ship.rotation.y = rotY;

      // Hull
      const hullGeo = new THREE.BoxGeometry(14, 5, 42);
      const hull = new THREE.Mesh(hullGeo, woodMat);
      hull.position.y = 2.5;
      ship.add(hull);

      // 3 Masts & Sails
      [-12, 0, 12].forEach(mastZ => {
        const mastGeo = new THREE.CylinderGeometry(0.35, 0.5, 32, 8);
        const mast = new THREE.Mesh(mastGeo, woodMat);
        mast.position.set(0, 18, mastZ);
        ship.add(mast);

        // 3 tiers of square sails per mast
        [12, 20, 26].forEach((sailY, tier) => {
          const w = 11 - tier * 2;
          const sailGeo = new THREE.PlaneGeometry(w, 5.5);
          const sail = new THREE.Mesh(sailGeo, sailMat);
          sail.position.set(0, sailY, mastZ + 0.3);
          ship.add(sail);
        });
      });

      // Amber ghost lantern
      const lantern = new THREE.PointLight(0xffa834, 2.6, 50, 1.4);
      lantern.position.set(0, 14, 18);
      ship.add(lantern);
      this.flickerLights.push({ light: lantern, base: 2.6, speed: 5.5 });

      this.shipGroup.add(ship);
      this.ghostShips.push({ mesh: ship, baseX: x, baseZ: z, rotSpeed: 0.002 });
    };

    // 4 Ships prominently situated across horizon (Scene 02)
    createShip(-55, 0, -170, 1.15, 0.35);
    createShip(-12, 0, -210, 1.35, -0.15); // Center moonlight path
    createShip(25, 0, -195, 1.2, -0.4);
    createShip(60, 0, -180, 1.0, 0.25);

    // 1 Ghost ship outside upper windows (Scene 09)
    createShip(88, 52, -28, 0.65, 0.2);

    this.scene.add(this.shipGroup);
  }

  buildShadowCreature() {
    // The Red-Eyed Shadow Figure (Scene 04)
    this.creatureGroup = new THREE.Group();
    this.creatureGroup.position.set(-18, 1.8, 14); // Behind the player's initial wake-up spot
    this.creatureGroup.rotation.y = Math.PI * 0.15;

    const shadowMat = new THREE.MeshStandardMaterial({
      color: 0x020406,
      roughness: 0.98,
      metalness: 0.05
    });

    // Unnaturally tall thin body (3.8m tall)
    const torsoGeo = new THREE.CylinderGeometry(0.35, 0.25, 3.4, 8);
    const torso = new THREE.Mesh(torsoGeo, shadowMat);
    torso.position.y = 2.4;
    this.creatureGroup.add(torso);

    // Head
    const headGeo = new THREE.SphereGeometry(0.4, 12, 12);
    headGeo.scale(0.8, 1.3, 0.9);
    const head = new THREE.Mesh(headGeo, shadowMat);
    head.position.y = 4.3;
    this.creatureGroup.add(head);

    // Glowing Faint Red Eyes
    const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1111 });

    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.12, 4.4, 0.32);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.12, 4.4, 0.32);
    this.creatureGroup.add(eyeL, eyeR);

    // Red eye point light
    const redLight = new THREE.PointLight(0xff1111, 1.4, 8, 2.0);
    redLight.position.set(0, 4.4, 0.4);
    this.creatureGroup.add(redLight);
    this.creatureEyes.push(eyeL, eyeR, redLight);

    // Long elongated arms
    [-0.55, 0.55].forEach(side => {
      const armGeo = new THREE.CylinderGeometry(0.12, 0.08, 3.2, 6);
      const arm = new THREE.Mesh(armGeo, shadowMat);
      arm.position.set(side, 2.2, 0);
      arm.rotation.z = side * -0.12;
      this.creatureGroup.add(arm);
    });

    this.scene.add(this.creatureGroup);
  }

  buildLighthouseStructure() {
    this.lighthouseGroup = new THREE.Group();
    this.lighthouseGroup.position.set(70, 24, -15); // Cliffside prominence

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x182430, roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x090e14, roughness: 0.55, metalness: 0.8 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x9bc8e8,
      transparent: true,
      opacity: 0.35,
      transmission: 0.85,
      roughness: 0.1
    });

    // 1. Tower Outer Shaft (Height 58 units)
    const shaftGeo = new THREE.CylinderGeometry(7.5, 12.5, 58, 24, 1, true);
    const shaft = new THREE.Mesh(shaftGeo, stoneMat);
    shaft.position.y = 29;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    this.lighthouseGroup.add(shaft);

    // 2. Entrance Doorway & Inscription (Scene 06)
    const doorFrameGeo = new THREE.BoxGeometry(4.4, 7.0, 2.4);
    const doorFrame = new THREE.Mesh(doorFrameGeo, stoneMat);
    doorFrame.position.set(0, 3.5, 12.2);
    this.lighthouseGroup.add(doorFrame);

    // Carved message beside entrance: "IT KNOWS YOU ARE HERE."
    const doorInscrCanvas = document.createElement('canvas');
    doorInscrCanvas.width = 512;
    doorInscrCanvas.height = 256;
    const dCtx = doorInscrCanvas.getContext('2d');
    dCtx.fillStyle = '#182430';
    dCtx.fillRect(0, 0, 512, 256);
    dCtx.font = 'bold 30px "Cormorant Garamond", serif';
    dCtx.fillStyle = '#8b1818';
    dCtx.fillText('IT KNOWS YOU', 60, 100);
    dCtx.fillText('ARE HERE.', 60, 150);

    const doorInscrTex = new THREE.CanvasTexture(doorInscrCanvas);
    const doorInscrPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.1),
      new THREE.MeshStandardMaterial({ map: doorInscrTex, transparent: true, opacity: 0.95 })
    );
    doorInscrPlane.position.set(-2.8, 4.2, 13.5);
    this.lighthouseGroup.add(doorInscrPlane);

    // Vintage Wall Lantern
    const lanternGeo = new THREE.BoxGeometry(0.8, 1.4, 0.8);
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffaa44 });
    const wallLantern = new THREE.Mesh(lanternGeo, lanternMat);
    wallLantern.position.set(2.6, 5.0, 13.4);
    this.lighthouseGroup.add(wallLantern);

    const doorLanternLight = new THREE.PointLight(0xffaa44, 2.6, 20, 1.4);
    doorLanternLight.position.set(2.6, 5.0, 13.8);
    this.lighthouseGroup.add(doorLanternLight);

    // Heavy wooden door (Pivot on left)
    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(-1.8, 3.5, 13.2);

    const doorGeo = new THREE.BoxGeometry(3.6, 6.2, 0.4);
    doorGeo.translate(1.8, 0, 0);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x1d140e, roughness: 0.8 });
    this.doorMesh = new THREE.Mesh(doorGeo, doorMat);
    this.doorPivot.add(this.doorMesh);
    this.lighthouseGroup.add(this.doorPivot);

    // 3. Balcony Gallery & Lantern Dome
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 8.0, 2.0, 24), ironMat);
    gallery.position.y = 58;
    this.lighthouseGroup.add(gallery);

    const lanternGlassMat = new THREE.MeshBasicMaterial({
      color: 0xffe288,
      transparent: true,
      opacity: 0.65,
      fog: false
    });
    const domeGlass = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 8.5, 16, 1, true), lanternGlassMat);
    domeGlass.position.y = 63.5;
    this.lighthouseGroup.add(domeGlass);

    const domeRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 5.0, 24), ironMat);
    domeRoof.position.y = 69.8;
    this.lighthouseGroup.add(domeRoof);

    // 4. Rotating Beacon & Volumetric Light Beam
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 63.5, 0);

    const lensCore = new THREE.Mesh(
      new THREE.SphereGeometry(3.6, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff6dc, fog: false })
    );
    this.beaconGroup.add(lensCore);

    // Radiant amber-gold lantern glow
    const lanternGlow = new THREE.PointLight(0xffe099, 12.0, 120, 1.2);
    this.beaconGroup.add(lanternGlow);

    this.beaconSpot = new THREE.SpotLight(0xffe8aa, 28.0, 700, Math.PI / 6, 0.35, 1.1);
    this.beaconSpotTarget = new THREE.Object3D();
    this.beaconSpotTarget.position.set(0, -20, 250);
    this.beaconGroup.add(this.beaconSpotTarget);
    this.beaconSpot.target = this.beaconSpotTarget;
    this.beaconSpot.castShadow = true;
    this.beaconGroup.add(this.beaconSpot);

    // Volumetric cone
    const coneGeo = new THREE.ConeGeometry(32, 320, 32, 1, true);
    coneGeo.rotateX(-Math.PI / 2);
    coneGeo.translate(0, 0, 160);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffe299,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false
    });
    this.beaconVolumetricCone = new THREE.Mesh(coneGeo, coneMat);
    this.beaconGroup.add(this.beaconVolumetricCone);

    this.lighthouseGroup.add(this.beaconGroup);
    this.scene.add(this.lighthouseGroup);
  }

  buildInteriorChambers() {
    this.interiors = new THREE.Group();
    this.interiors.position.copy(this.lighthouseGroup.position);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x141b24, roughness: 0.9 });
    const woodFloorMat = new THREE.MeshStandardMaterial({ color: 0x1f1712, roughness: 0.8 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x0a0f14, roughness: 0.6, metalness: 0.7 });

    // ── SCENE 07: ENTRANCE HALL (y: 0 - 8)
    const f1Floor = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 0.8, 24), woodFloorMat);
    f1Floor.position.y = 0.4;
    f1Floor.receiveShadow = true;
    this.interiors.add(f1Floor);

    // Wall Inscription: "SOME THINGS SHOULD REMAIN LOST."
    const f1InscrCanvas = document.createElement('canvas');
    f1InscrCanvas.width = 512;
    f1InscrCanvas.height = 128;
    const f1Ctx = f1InscrCanvas.getContext('2d');
    f1Ctx.fillStyle = '#141b24';
    f1Ctx.fillRect(0, 0, 512, 128);
    f1Ctx.font = '26px "Cormorant Garamond", serif';
    f1Ctx.fillStyle = '#8f2222';
    f1Ctx.fillText('SOME THINGS SHOULD REMAIN LOST.', 20, 70);

    const f1InscrMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.9),
      new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(f1InscrCanvas), transparent: true })
    );
    f1InscrMesh.position.set(0, 3.8, -4.5);
    this.interiors.add(f1InscrMesh);

    // Flickering interior lantern
    const f1Lantern = new THREE.PointLight(0xffaa44, 2.4, 20, 1.4);
    f1Lantern.position.set(-1.5, 4.2, 0);
    this.interiors.add(f1Lantern);
    this.flickerLights.push({ light: f1Lantern, base: 2.4, speed: 7.0 });

    // ── SCENE 08: SPIRAL STAIRCASE (y: 6 - 28)
    for (let i = 0; i < 48; i++) {
      const angle = i * 0.38;
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 1.2), woodFloorMat);
      step.position.set(Math.cos(angle) * 5.8, 1.2 + i * 0.52, Math.sin(angle) * 5.8);
      step.rotation.y = -angle;
      this.interiors.add(step);
    }

    // Inscription: "THE STAIRS WERE SHORTER BEFORE."
    const stairInscrCanvas = document.createElement('canvas');
    stairInscrCanvas.width = 512;
    stairInscrCanvas.height = 128;
    const sCtx = stairInscrCanvas.getContext('2d');
    sCtx.fillStyle = '#141b24';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.font = '24px "Cormorant Garamond", serif';
    sCtx.fillStyle = '#9b2020';
    sCtx.fillText('THE STAIRS WERE SHORTER BEFORE.', 30, 70);

    const stairInscrMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(stairInscrCanvas), transparent: true })
    );
    stairInscrMesh.position.set(-4.2, 16.0, 0);
    stairInscrMesh.rotation.y = Math.PI / 2;
    this.interiors.add(stairInscrMesh);

    // ── SCENE 09: THE WINDOWS (y: 28 - 38)
    const windowCorridorFloor = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 0.8, 24), stoneMat);
    windowCorridorFloor.position.y = 27.5;
    this.interiors.add(windowCorridorFloor);

    // Inscription beside window: "THOSE SHIPS NEVER REACHED THE SHORE."
    const winInscrCanvas = document.createElement('canvas');
    winInscrCanvas.width = 512;
    winInscrCanvas.height = 128;
    const wCtx = winInscrCanvas.getContext('2d');
    wCtx.fillStyle = '#141b24';
    wCtx.fillRect(0, 0, 512, 128);
    wCtx.font = '22px "Cormorant Garamond", serif';
    wCtx.fillStyle = '#9b2020';
    wCtx.fillText('THOSE SHIPS NEVER REACHED THE SHORE.', 15, 70);

    const winInscrMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(winInscrCanvas), transparent: true })
    );
    winInscrMesh.position.set(2.8, 30.5, -7.2);
    this.interiors.add(winInscrMesh);

    // Arched window aperture looking out to ghost ships
    const winLight = new THREE.PointLight(0x7fa9cc, 3.2, 22, 1.2);
    winLight.position.set(0, 31.0, -7.5);
    this.interiors.add(winLight);

    // ── SCENE 10: THE SIGNAL ROOM (y: 38 - 48)
    const radioRack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 2.0), ironMat);
    radioRack.position.set(0, 41.5, -3.5);
    this.interiors.add(radioRack);

    // Oscilloscope green waveform display
    const oscScreen = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 24),
      new THREE.MeshBasicMaterial({ color: 0x33ff66 })
    );
    oscScreen.position.set(-1.0, 42.2, -2.48);
    this.interiors.add(oscScreen);

    const radioGlow = new THREE.PointLight(0x33ff66, 2.0, 15, 1.4);
    radioGlow.position.set(0, 42.0, -2.2);
    this.interiors.add(radioGlow);
    this.flickerLights.push({ light: radioGlow, base: 2.0, speed: 12.0 });

    // ── SCENE 11 & 12: LANTERN ROOM & CRT TERMINAL (y: 48 - 60)
    const termPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 1.6), ironMat);
    termPedestal.position.set(0, 51.2, 0);
    this.interiors.add(termPedestal);

    const termBezel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 1.8), ironMat);
    termBezel.position.set(0, 53.2, 0);
    this.interiors.add(termBezel);

    // Canvas-backed CRT terminal monitor
    this.terminalCanvas = document.createElement('canvas');
    this.terminalCanvas.width = 512;
    this.terminalCanvas.height = 384;
    this.terminalCtx = this.terminalCanvas.getContext('2d');
    this.drawTerminalText('INITIALIZING...');

    this.terminalTexture = new THREE.CanvasTexture(this.terminalCanvas);
    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 1.5),
      new THREE.MeshBasicMaterial({ map: this.terminalTexture, toneMapped: false })
    );
    crtScreen.position.set(0, 53.2, 0.92);
    this.interiors.add(crtScreen);

    this.terminalLight = new THREE.PointLight(0x44ff88, 3.0, 18, 1.2);
    this.terminalLight.position.set(0, 53.4, 1.6);
    this.interiors.add(this.terminalLight);
    this.flickerLights.push({ light: this.terminalLight, base: 3.0, speed: 14.0 });

    this.scene.add(this.interiors);
  }

  drawTerminalText(lines) {
    if (!this.terminalCtx) return;
    const ctx = this.terminalCtx;
    ctx.fillStyle = '#020d06';
    ctx.fillRect(0, 0, 512, 384);

    // Scanline raster effect
    ctx.fillStyle = 'rgba(0, 40, 10, 0.35)';
    for (let y = 0; y < 384; y += 4) {
      ctx.fillRect(0, y, 512, 2);
    }

    ctx.font = '22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#55ff99';
    ctx.shadowColor = '#55ff99';
    ctx.shadowBlur = 8;

    const arr = Array.isArray(lines) ? lines : [lines];
    arr.forEach((line, idx) => {
      ctx.fillText(line, 28, 48 + idx * 34);
    });

    if (this.terminalTexture) this.terminalTexture.needsUpdate = true;
  }

  buildFirstPersonHands() {
    this.firstPersonHands = new THREE.Group();

    // Natural skin material with wet glistening roughness
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xb58066,
      roughness: 0.42,
      metalness: 0.12
    });

    // Dark weathered coastal wool coat
    const clothMat = new THREE.MeshStandardMaterial({
      color: 0x161c24,
      roughness: 0.88,
      metalness: 0.05
    });

    // Darker cuff trim
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x0f131a,
      roughness: 0.95
    });

    // Wounded gauze bandage wrapping
    const bandageMat = new THREE.MeshStandardMaterial({
      color: 0xbfb6a8,
      roughness: 0.82
    });

    const createArm = (isLeft) => {
      const armGroup = new THREE.Group();
      const sign = isLeft ? -1 : 1;

      // Forearm sleeve
      const sleeveGeo = new THREE.CylinderGeometry(0.065, 0.082, 0.38, 14);
      sleeveGeo.rotateX(Math.PI / 2.3);
      const sleeve = new THREE.Mesh(sleeveGeo, clothMat);
      sleeve.position.set(sign * 0.08, -0.06, 0.18);
      armGroup.add(sleeve);

      // Coat Cuff
      const cuffGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.04, 14);
      cuffGeo.rotateX(Math.PI / 2.3);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.position.set(sign * 0.07, -0.045, 0.02);
      armGroup.add(cuff);

      // Wrist / Bandage
      const wristGeo = new THREE.CylinderGeometry(0.048, 0.052, 0.06, 12);
      wristGeo.rotateX(Math.PI / 2.3);
      const wrist = new THREE.Mesh(wristGeo, isLeft ? bandageMat : skinMat);
      wrist.position.set(sign * 0.06, -0.035, -0.03);
      armGroup.add(wrist);

      // Palm
      const palmGeo = new THREE.BoxGeometry(0.078, 0.028, 0.09);
      const palm = new THREE.Mesh(palmGeo, skinMat);
      palm.position.set(sign * 0.05, -0.025, -0.1);
      armGroup.add(palm);

      // Thumb
      const thumbGeo = new THREE.CylinderGeometry(0.012, 0.014, 0.055, 8);
      thumbGeo.rotateZ(sign * Math.PI / 3.5);
      const thumb = new THREE.Mesh(thumbGeo, skinMat);
      thumb.position.set(sign * 0.095, -0.02, -0.09);
      armGroup.add(thumb);

      // 4 Fingers
      for (let f = 0; f < 4; f++) {
        const fingerX = sign * (0.02 + f * 0.018);
        const fingerLen = 0.052 - Math.abs(f - 1.5) * 0.006;
        const fGeo = new THREE.CylinderGeometry(0.011, 0.012, fingerLen, 8);
        fGeo.rotateX(Math.PI / 2.8);
        const finger = new THREE.Mesh(fGeo, skinMat);
        finger.position.set(fingerX, -0.03, -0.165);
        armGroup.add(finger);
      }

      return armGroup;
    };

    this.armLeft = createArm(true);
    this.armRight = createArm(false);

    // Initial position: subtly lowered at bottom edge
    this.armLeft.position.set(-0.28, -0.38, -0.48);
    this.armRight.position.set(0.28, -0.38, -0.48);

    this.firstPersonHands.add(this.armLeft);
    this.firstPersonHands.add(this.armRight);

    // Soft moonlight fill on hands
    const handLight = new THREE.PointLight(0xa5cbef, 0.65, 3.0);
    handLight.position.set(0, 0.2, -0.3);
    this.firstPersonHands.add(handLight);

    this.camera.add(this.firstPersonHands);
    this.scene.add(this.camera);
  }

  buildAtmosphere() {
    // 3D Storm Rain particles
    const rainCount = 2200;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount * 3; i += 3) {
      rainPos[i] = (Math.random() - 0.5) * 200;
      rainPos[i + 1] = Math.random() * 120;
      rainPos[i + 2] = (Math.random() - 0.5) * 200;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));

    const rainMat = new THREE.PointsMaterial({
      color: 0x9bc8e8,
      size: 0.65,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    });
    this.rainParticles = new THREE.Points(rainGeo, rainMat);
    this.scene.add(this.rainParticles);

    // Floating digital fragments for Scene 12
    this.voidGroup = new THREE.Group();
    const fragMat = new THREE.MeshBasicMaterial({
      color: 0x4488bb,
      wireframe: true,
      transparent: true,
      opacity: 0.0
    });

    for (let i = 0; i < 70; i++) {
      const geo = new THREE.PlaneGeometry(1.4 + Math.random() * 3, 0.8 + Math.random() * 2);
      const m = new THREE.Mesh(geo, fragMat);
      m.position.set((Math.random() - 0.5) * 70, 50 + (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 70);
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.voidFragments.push({
        mesh: m,
        rot: new THREE.Vector3(Math.random() * 0.02, Math.random() * 0.02, Math.random() * 0.02),
        speed: 0.06 + Math.random() * 0.08
      });
      this.voidGroup.add(m);
    }
    this.scene.add(this.voidGroup);
  }

  // ── 12-SCENE CINEMATIC TIMELINE ────────────────────────────
  updateCinematicTimeline(dt) {
    this.elapsedTime += dt;
    const t = this.elapsedTime;

    // Timeline Boundaries (12 continuous scenes):
    // Scene 01: 0s  - 10s  The Eyes Open (ground, sky, hands, push up)
    // Scene 02: 10s - 20s  The Endless Ocean & Ghost Ships
    // Scene 03: 20s - 29s  The First Inscription on Boulder
    // Scene 04: 29s - 39s  The Red-Eyed Shadow & Jump Scare
    // Scene 05: 39s - 50s  The Injured Run to Lighthouse
    // Scene 06: 50s - 61s  Lighthouse Exterior & Door Creak
    // Scene 07: 61s - 71s  Floor 1: Entrance Hall
    // Scene 08: 71s - 81s  Floor 2: Spiral Staircase
    // Scene 09: 81s - 90s  Floor 3: The Windows & Closer Ships
    // Scene 10: 90s - 101s Floor 4: Signal Room Transmissions
    // Scene 11: 101s - 110s Floor 5: Lantern Room & Terminal
    // Scene 12: 110s - 122s Final Revelation & Dissolution

    let sceneIndex = 1;
    let progress = 0;

    if (t < 10) {
      sceneIndex = 1;
      progress = t / 10;
    } else if (t < 20) {
      sceneIndex = 2;
      progress = (t - 10) / 10;
    } else if (t < 29) {
      sceneIndex = 3;
      progress = (t - 20) / 9;
    } else if (t < 39) {
      sceneIndex = 4;
      progress = (t - 29) / 10;
    } else if (t < 50) {
      sceneIndex = 5;
      progress = (t - 39) / 11;
    } else if (t < 61) {
      sceneIndex = 6;
      progress = (t - 50) / 11;
    } else if (t < 71) {
      sceneIndex = 7;
      progress = (t - 61) / 10;
    } else if (t < 81) {
      sceneIndex = 8;
      progress = (t - 71) / 10;
    } else if (t < 90) {
      sceneIndex = 9;
      progress = (t - 81) / 9;
    } else if (t < 101) {
      sceneIndex = 10;
      progress = (t - 90) / 11;
    } else if (t < 110) {
      sceneIndex = 11;
      progress = (t - 101) / 9;
    } else if (t < 125) {
      sceneIndex = 12;
      progress = (t - 110) / 15;
    } else {
      // Loop smoothly
      this.elapsedTime = 0;
      this.resetVoid();
      return;
    }

    if (sceneIndex !== this.currentSceneIndex) {
      this.currentSceneIndex = sceneIndex;
      this.onSceneTransition(sceneIndex);
    }

    this.interpolateFirstPersonCamera(sceneIndex, progress, dt);
  }

  onSceneTransition(idx) {
    switch (idx) {
      case 1:
        this.setSubtitles("YOU WAKE UP...", "The storm rages overhead. Your body aches.");
        window.HorrorAudio?.setCadence('normal');
        break;
      case 2:
        this.setSubtitles("...TO AN ENDLESS OCEAN.", "Far out in the mist, abandoned ships drift without wind.");
        window.HorrorAudio?.playGhostShipHorn();
        break;
      case 3:
        this.setSubtitles("SCENE 03 · THE INSCRIPTION", '"YOU SHOULD NOT HAVE COME HERE."');
        break;
      case 4:
        this.setSubtitles("BUT IT'S NOT ALONE...", "Something watches from the fog.");
        this.jumpScareTriggered = false;
        break;
      case 5:
        this.setSubtitles("AND THEN... YOU SEE IT.", "The lighthouse looms above the cliff. You run.");
        window.HorrorAudio?.setCadence('injured_run');
        this.isLimping = true;
        break;
      case 6:
        this.setSubtitles("THE LIGHTHOUSE AWAITS...", '"IT KNOWS YOU ARE HERE."');
        this.isLimping = false;
        window.HorrorAudio?.setCadence('normal');
        window.HorrorAudio?.playDoorCreak();
        break;
      case 7:
        this.setSubtitles("...AND THE TRUTH LIES WITHIN.", '"SOME THINGS SHOULD REMAIN LOST."');
        window.HorrorAudio?.playWaterDrip();
        break;
      case 8:
        this.setSubtitles("FLOOR II · THE STAIRCASE", '"THE STAIRS WERE SHORTER BEFORE."');
        this.isLimping = true;
        break;
      case 9:
        this.setSubtitles("FLOOR III · THE WINDOWS", '"THOSE SHIPS NEVER REACHED THE SHORE."');
        this.isLimping = false;
        window.HorrorAudio?.playGhostShipHorn();
        break;
      case 10:
        this.setSubtitles(
          "FLOOR IV · THE SIGNAL ROOM",
          '[FREQUENCY 404.5 MHz] · "CAN ANYONE HEAR ME?"'
        );
        window.HorrorAudio?.playRadioVoiceTransmission("CAN ANYONE HEAR ME? THE LIGHT IS NOT FOR SHIPS.");
        break;
      case 11:
        this.setSubtitles(
          "FLOOR V · THE LANTERN ROOM",
          '"IF YOU MADE IT THIS FAR, YOU ALREADY KNOW SOMETHING IS WRONG."'
        );
        this.drawTerminalText([
          "LOCATION: UNKNOWN",
          "REALITY STATUS: NOT FOUND",
          "PAGE STATUS: NEVER EXISTED",
          "VISITOR STATUS: UNEXPECTED"
        ]);
        break;
      case 12:
        this.setSubtitles("ERROR 404", '"YOU WERE NEVER MEANT TO EXIST HERE."');
        this.startVoidDissolution();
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
    void this.subtitlesEl.offsetWidth;
    this.subtitlesEl.classList.add('is-active');
  }

  interpolateFirstPersonCamera(idx, p, dt) {
    const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
    let pos = new THREE.Vector3();
    let look = new THREE.Vector3();

    // Limping Head-Bob simulation
    let limpOffset = 0;
    let limpRoll = 0;
    if (this.isLimping) {
      this.limpCycle += dt * 5.2;
      // Asymmetric limp: right leg injured
      const phase = Math.sin(this.limpCycle);
      limpOffset = Math.abs(phase) * 0.16;
      limpRoll = phase * 0.045; // slight painful camera tilt
      if (Math.sin(this.limpCycle) > 0.88) {
        window.HorrorAudio?.playInjuredFootstep(idx >= 7 ? 'wood' : 'gravel');
      }
    }

    switch (idx) {
      case 1: // The Eyes Open
        {
          // Starts on ground (y: 0.35), looking up at moon (y: 80, z: -100)
          // Then pushes up with hands and stands to y: 1.7
          const groundY = 0.35;
          const standY = 1.7;
          pos.set(0, THREE.MathUtils.lerp(groundY, standY, ease * ease), 10.0);

          // Eyelid blink in CSS
          if (this.eyelidTop && this.eyelidBottom) {
            const openAmount = Math.min(1.0, p * 2.2);
            this.eyelidTop.style.transform = `translateY(${-openAmount * 100}%)`;
            this.eyelidBottom.style.transform = `translateY(${openAmount * 100}%)`;
          }

          // Camera rotates from looking at sky to horizon
          const lookY = THREE.MathUtils.lerp(60.0, 1.8, ease);
          const lookZ = THREE.MathUtils.lerp(-40.0, -80.0, ease);
          look.set(0, lookY, lookZ);

          // Animate hands reaching up to sky and then pushing up
          if (this.armLeft && this.armRight) {
            const handRise = Math.min(1.0, p * 1.6);
            this.armLeft.position.set(-0.22, -0.36 + handRise * 0.22, -0.42);
            this.armLeft.rotation.set(-0.7 + handRise * 0.45, 0.2, -0.2);
            this.armRight.position.set(0.24, -0.44 + handRise * 0.15, -0.46);
            this.armRight.rotation.set(-0.35 + handRise * 0.2, -0.2, 0.15);
          }
          break;
        }

      case 2: // The Endless Ocean
        {
          // Fully standing, panning toward ocean waves & distant ships
          pos.set(0, 1.7, 10.0);
          const panX = THREE.MathUtils.lerp(0, 15.0, ease);
          look.set(panX, 1.2, -180.0);

          // Hands resting lowered at bottom edge
          if (this.armLeft && this.armRight) {
            this.armLeft.position.set(-0.32, -0.46, -0.52);
            this.armLeft.rotation.set(0, 0, 0);
            this.armRight.position.set(0.32, -0.46, -0.52);
            this.armRight.rotation.set(0, 0, 0);
          }
          break;
        }

      case 3: // The First Inscription on Boulder
        {
          // Camera steps toward boulder at (2.4, 0.9, 4.8)
          pos.set(
            THREE.MathUtils.lerp(0, 1.6, ease),
            THREE.MathUtils.lerp(1.7, 1.3, ease),
            THREE.MathUtils.lerp(10.0, 6.2, ease)
          );
          look.set(2.4, 1.0, 4.8);

          // Left hand reaches out onto the boulder under the blood inscription
          if (this.armLeft && this.armRight) {
            this.armLeft.position.set(-0.12, -0.22, -0.38);
            this.armLeft.rotation.set(-0.25, 0.35, -0.15);
            this.armRight.position.set(0.32, -0.46, -0.52);
            this.armRight.rotation.set(0, 0, 0);
          }
          break;
        }

      case 4: // The Red-Eyed Shadow & Jump Scare
        {
          // Quick 180° turn toward creature at (-18, 1.8, 14) in the dense fog
          pos.set(1.6, 1.7, 6.2);
          const turnAngle = THREE.MathUtils.lerp(Math.PI, 0, ease);
          look.set(
            1.6 + Math.sin(turnAngle) * 20,
            2.2,
            6.2 + Math.cos(turnAngle) * 20
          );

          if (this.armLeft && this.armRight) {
            this.armLeft.position.set(-0.26, -0.42, -0.5);
            this.armRight.position.set(0.26, -0.42, -0.5);
          }

          // Jump scare trigger at p > 0.65
          if (p > 0.65 && !this.jumpScareTriggered) {
            this.jumpScareTriggered = true;
            window.HorrorAudio?.playCreatureJumpScare();
            if (this.creatureGroup) {
              this.creatureGroup.position.z -= 4.0; // Lurches violently forward!
            }
          }
          break;
        }

      case 5: // The Injured Run to Lighthouse
        {
          // Running up the coastal path toward the lighthouse on the cliff
          pos.set(
            THREE.MathUtils.lerp(2.8, 67.0, ease),
            THREE.MathUtils.lerp(1.7, 26.5, ease) - limpOffset,
            THREE.MathUtils.lerp(5.8, -1.2, ease)
          );
          // Camera looks up at the glowing summit lantern room and sweeping beam, lowering as we approach
          const targetLookY = THREE.MathUtils.lerp(65.0, 28.0, ease);
          look.set(70.0, targetLookY, -15.0);

          // Running hand cadence
          if (this.armLeft && this.armRight) {
            this.armLeft.position.set(-0.25, -0.36 + Math.sin(this.limpCycle) * 0.08, -0.46);
            this.armRight.position.set(0.25, -0.36 - Math.sin(this.limpCycle) * 0.08, -0.46);
          }
          break;
        }

      case 6: // Lighthouse Exterior & Door Creak
        {
          // Approaching the entrance door at (70, 27.5, -2.8)
          pos.set(70.0, 27.5, THREE.MathUtils.lerp(-0.8, -2.4, ease));
          look.set(69.0, 28.0, -4.0); // Looking at inscription & door

          // Right hand reaches toward wooden door
          if (this.armLeft && this.armRight) {
            this.armRight.position.set(0.14, -0.2, -0.38);
            this.armRight.rotation.set(-0.35, -0.2, 0.1);
            this.armLeft.position.set(-0.32, -0.45, -0.52);
          }

          // Door slowly creaks open
          const doorRot = THREE.MathUtils.lerp(0, -Math.PI * 0.58, ease);
          if (this.doorPivot) this.doorPivot.rotation.y = doorRot;
          break;
        }

      case 7: // Floor 1: Entrance Hall
        {
          // Passing through door into dark hall
          pos.set(
            70.0,
            26.0,
            THREE.MathUtils.lerp(-3.5, -9.5, ease)
          );
          look.set(70.0, 26.5, -15.0);

          if (this.armLeft && this.armRight) {
            this.armLeft.position.set(-0.3, -0.42, -0.5);
            this.armRight.position.set(0.3, -0.42, -0.5);
            this.armRight.rotation.set(0, 0, 0);
          }
          break;
        }

      case 8: // Floor 2: Spiral Staircase
        {
          // Ascending spiral inside lighthouse shaft
          const theta = THREE.MathUtils.lerp(0, Math.PI * 3.2, ease);
          const y = THREE.MathUtils.lerp(26.0, 42.0, ease) - limpOffset;
          pos.set(70.0 + Math.cos(theta) * 3.8, y, -15.0 + Math.sin(theta) * 3.8);
          look.set(70.0, y + 4.5, -15.0);
          break;
        }

      case 9: // Floor 3: The Windows
        {
          // Approaching window overlooking ghost ships
          pos.set(70.0, 52.0, THREE.MathUtils.lerp(-11.0, -21.5, ease));
          look.set(74.0, 52.5, -27.0);
          break;
        }

      case 10: // Floor 4: Signal Room Transmissions
        {
          // Radio console
          pos.set(70.0, 64.5, THREE.MathUtils.lerp(-13.0, -17.5, ease));
          look.set(70.0, 64.5, -19.5);
          break;
        }

      case 11: // Floor 5: Lantern Room & Terminal
        {
          // Reaching top glass chamber & approaching CRT terminal
          pos.set(70.0, 77.0, THREE.MathUtils.lerp(-12.0, -14.0, ease));
          look.set(70.0, 77.2, -15.0);
          break;
        }

      case 12: // Final Revelation & Void Dissolution
        {
          // Gliding backwards into the infinite void
          pos.set(70.0, 77.2, THREE.MathUtils.lerp(-14.0, 15.0, ease));
          look.set(70.0, 77.2, -15.0);

          if (p > 0.6) {
            if (this.voidEnding) this.voidEnding.classList.add('is-active');
            if (this.blackoutOverlay) this.blackoutOverlay.style.opacity = `${Math.min(1.0, (p - 0.6) * 2.5)}`;
          }
          break;
        }
    }

    this.camera.position.copy(pos);
    this.camera.lookAt(look);

    // Apply limp roll
    if (this.isLimping) {
      this.camera.rotation.z += limpRoll;
    }

    // Subtle handheld breathing camera sway
    if (!this.reducedMotion) {
      this.camera.position.x += Math.sin(this.elapsedTime * 2.2) * 0.025;
      this.camera.position.y += Math.cos(this.elapsedTime * 1.8) * 0.02;
    }
  }

  startVoidDissolution() {
    this.voidDissolving = true;
    window.HorrorAudio?.playVoidStinger();

    // Beacon dies
    if (this.beaconSpot) this.beaconSpot.intensity = 0;
    if (this.beaconVolumetricCone) this.beaconVolumetricCone.material.opacity = 0;

    // Glitch overlay activation
    if (this.glitchOverlay) this.glitchOverlay.classList.add('is-active');

    // Terminal revelation message
    this.drawTerminalText([
      '"YOU THOUGHT YOU WERE',
      ' LOOKING FOR A PLACE."',
      '',
      '"BUT THIS PLACE WAS',
      ' NEVER THERE."',
      '',
      '"THE LIGHTHOUSE IS THE ERROR."',
      '',
      'YOU WERE NEVER MEANT TO EXIST HERE.'
    ]);
  }

  resetVoid() {
    this.voidDissolving = false;
    this.jumpScareTriggered = false;
    if (this.creatureGroup) this.creatureGroup.position.set(-18, 1.8, 14);
    if (this.glitchOverlay) this.glitchOverlay.classList.remove('is-active');
    if (this.voidEnding) this.voidEnding.classList.remove('is-active');
    if (this.blackoutOverlay) this.blackoutOverlay.style.opacity = '0';
    if (this.oceanMesh) this.oceanMesh.scale.set(1, 1, 1);
    if (this.beaconSpot) this.beaconSpot.intensity = 14.0;
    if (this.beaconVolumetricCone) this.beaconVolumetricCone.material.opacity = 0.18;
    if (this.doorPivot) this.doorPivot.rotation.y = 0;
  }

  animate() {
    requestAnimationFrame(this.animate);

    const dt = this.clock.getDelta();
    const time = this.clock.getElapsedTime();

    // 1. Update 12-scene timeline
    this.updateCinematicTimeline(dt);

    // 2. Animate Ocean Waves
    if (this.oceanMesh && !this.voidDissolving) {
      const pos = this.oceanMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const w1 = Math.sin(x * 0.035 + time * 1.6) * 1.5;
        const w2 = Math.cos(z * 0.045 + time * 1.3) * 1.3;
        const w3 = Math.sin((x + z) * 0.07 + time * 2.1) * 0.5;
        pos.setY(i, this.oceanBaseY[i] + w1 + w2 + w3);
      }
      this.oceanMesh.geometry.computeVertexNormals();
      this.oceanMesh.geometry.attributes.position.needsUpdate = true;
    }

    // 3. Rotate Lighthouse Beacon
    if (this.beaconGroup && !this.voidDissolving) {
      this.beaconGroup.rotation.y = time * 1.1;
    }

    // 4. Flicker Lights
    this.flickerLights.forEach(({ light, base, speed }) => {
      light.intensity = Math.max(0, base + Math.sin(time * speed) * 0.2 + (Math.random() - 0.5) * 0.3);
    });

    // 5. Rain particles
    if (this.rainParticles) {
      const pos = this.rainParticles.geometry.attributes.position;
      for (let i = 1; i < pos.count * 3; i += 3) {
        pos.array[i] -= 2.4;
        if (pos.array[i] < -2) pos.array[i] = 115;
      }
      this.rainParticles.geometry.attributes.position.needsUpdate = true;
    }

    // 6. Void Dissolution
    if (this.voidDissolving) {
      if (this.oceanMesh) {
        this.oceanMesh.scale.multiplyScalar(0.985);
      }
      this.voidFragments.forEach(({ mesh, rot, speed }) => {
        mesh.material.opacity = Math.min(0.7, mesh.material.opacity + 0.01);
        mesh.rotation.x += rot.x;
        mesh.rotation.y += rot.y;
        mesh.position.y += speed;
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

// Auto-boot on load
window.addEventListener('DOMContentLoaded', () => {
  window.PhotorealisticHorror = new PhotorealisticHorrorCinematic();
});
