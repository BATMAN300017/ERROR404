/**
 * cinematic-3d.js — First-Person 3D Psychological Horror Cinematic Experience
 *
 * Strictly non-interactive, fully automated 12-scene WebGL film using Three.js,
 * procedural PBR material synthesis, custom GLSL shaders, EffectComposer post-processing,
 * and procedural Web Audio.
 *
 * Scenes:
 *   01: Wake Up (Eyelids open, storm sky, reaching injured hands, push up from wet cove)
 *   02: Endless Ocean (Gerstner waves, moonlight path, shoreline foam, 4 ghost galleons)
 *   03: First Inscription (Wet basalt slab: "YOU SHOULD NOT HAVE COME HERE.")
 *   04: Tall Shadow Creature (Turn into coastal fog, red-eyed silhouette, lunge & escape)
 *   05: Injured Run (Limping gait & breathing up headland trail toward sweeping beacon)
 *   06: Lighthouse Entrance (Lantern glow, "STILL HERE? / IT KNOWS YOU ARE HERE.", oak door opens)
 *   07: Floor I — Entrance Hall (Stone ribs, water drips, 4:04 clock, "SOME THINGS SHOULD REMAIN LOST.")
 *   08: Floor II — Spiral Staircase (Enclosed shaft, iron balusters, "THE STAIRS WERE SHORTER BEFORE.")
 *   09: Floor III — The Windows (Arched embrasure, ghost ship below, "THOSE SHIPS NEVER REACHED THE SHORE.")
 *   10: Floor IV — Signal Room (Oscilloscope, vacuum tubes, full 404.1-404.9 MHz broadcasts)
 *   11: Floor V — Lantern Room (Rotating Fresnel prism assembly & progressive CRT diagnostics)
 *   12: Final Revelation (Ocean & storm collapse into dark void, muted web fragments, "YOU WERE NEVER MEANT TO EXIST HERE.")
 */

import * as THREE from '/js/vendor/three.module.js';
import { EffectComposer } from '/js/vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '/js/vendor/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/js/vendor/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '/js/vendor/addons/postprocessing/ShaderPass.js';
import { OutputPass } from '/js/vendor/addons/postprocessing/OutputPass.js';

import {
  fbm2D,
  ridgedFbm2D,
  createBasaltRockTextures,
  createShorelineBeachTextures,
  createLighthouseMasonryTextures,
  createWeatheredWoodTextures,
  createOceanRippleNormalMap,
  createHandSkinAndGauzeTextures,
  createSoftMistTexture,
  createCarvedBloodInscription
} from '/js/pbr-textures.js';

import {
  createStormSkyMaterial,
  enhanceOceanMaterial,
  enhanceSailMaterial,
  createVolumetricBeamMaterial,
  CinematicHorrorShader
} from '/js/shaders-horror.js';

import { CCTVRoomStation } from '/js/cctv-room.js';

// Master world constants
const LH_X = 64.0;
const LH_Y = 22.0;
const LH_Z = -18.0;

// Exact player turn anchor & 180-degree opposite creature spawn
const ENCOUNTER_X = 2.25;
const ENCOUNTER_Z = 11.45;
const _toLhLen = Math.hypot(LH_X - ENCOUNTER_X, LH_Z - ENCOUNTER_Z);
const DIR_TO_LH_X = (LH_X - ENCOUNTER_X) / _toLhLen;
const DIR_TO_LH_Z = (LH_Z - ENCOUNTER_Z) / _toLhLen;
const CREATURE_SPAWN_X = ENCOUNTER_X - DIR_TO_LH_X * 11.8;
const CREATURE_SPAWN_Z = ENCOUNTER_Z - DIR_TO_LH_Z * 11.8;
const ESCAPE_DURATION_MS = 3000;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Trail spline X/Z from castaway cove (2.4, 11.2) up the ridge to lighthouse entrance (64, -4.5)
 */
function sampleTrailXZ(p) {
  const t = Math.max(0, Math.min(1, p));
  const x = THREE.MathUtils.lerp(2.4, LH_X, t);
  const arc = Math.sin(t * Math.PI) * 5.2;
  const z = THREE.MathUtils.lerp(11.2, LH_Z + 13.5, t) + arc;
  return { x, z };
}

/**
 * Shortest distance from point (x, z) to the coastal approach path segment chain
 */
function distanceToTrail(x, z) {
  let minD = 999;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const pt = sampleTrailXZ(i / steps);
    const d = Math.hypot(x - pt.x, z - pt.z);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Continuous procedural heightfield for the entire island bedrock, landing cove, ridge trail, and headland plateau.
 */
export function getIslandElevation(x, z) {
  // 1. Lighthouse headland mountain plateau centered at (LH_X, LH_Z)
  const dLH = Math.hypot(x - LH_X, z - LH_Z);
  const headland = (1.0 - smoothstep(14.5, 64.0, dLH)) * LH_Y;

  // 2. Castaway landing cove around (0, 18) sloping cleanly beneath surf near z < 4
  const coveDx = (x - 1.0) / 34.0;
  const coveDz = (z - 19.0) / 18.0;
  const dCove = Math.hypot(coveDx, coveDz);
  const coveBase = (1.0 - smoothstep(0.35, 1.35, dCove)) * 2.6;

  // 3. Connecting ridge spine along the trail from shore cove to lighthouse plateau
  const dTrail = distanceToTrail(x, z);
  const trailFrac = smoothstep(2.4, LH_X, x);
  const ridgeEnvelope = 1.0 - smoothstep(4.5, 22.0, dTrail);
  const trailTargetY = THREE.MathUtils.lerp(1.2, LH_Y, Math.pow(trailFrac, 1.15));
  const ridgeHeight = ridgeEnvelope * trailTargetY;

  let h = Math.max(headland, coveBase, ridgeHeight);

  // Drop beneath ocean outside island footprint
  const inWaterMask = smoothstep(0.2, 2.5, h);

  // Add stratified granite cliff ridges where camera is NOT inside plateau or path centerline
  const clearZone = Math.min(
    smoothstep(12.0, 17.5, dLH),
    smoothstep(2.8, 7.5, dTrail),
    smoothstep(2.2, 6.0, Math.hypot(x - 0.5, z - 15.0))
  );

  const crag = ridgedFbm2D(x * 0.045 + 11, z * 0.045 + 7, 4, 404);
  const micro = fbm2D(x * 0.14, z * 0.14, 3, 719);

  // Gentle surf depression offshore toward -Z open ocean (west of headland)
  const deepSeaSlope = (z < 5.0 && dLH > 46.0) ? -smoothstep(5.0, -8.0, z) * 7.0 : 0.0;

  h += clearZone * inWaterMask * (crag * 4.8 + (micro - 0.5) * 1.4);
  h += (1.0 - inWaterMask) * (-5.8 + (micro - 0.5) * 1.6);
  h = Math.min(h, LH_Y + (dLH > 15.0 ? 2.5 : 0.0)) + deepSeaSlope;

  // Lock plateau top completely flat around lighthouse foundation (dLH <= 13.5)
  if (dLH < 13.5) {
    const blend = smoothstep(10.5, 13.5, dLH);
    h = THREE.MathUtils.lerp(LH_Y, h, blend);
  }

  return h;
}

class LastLighthouseCinematic {
  constructor() {
    this.canvas = document.getElementById('webglCanvas');
    this.subtitlesEl = document.getElementById('cinematicSubtitles');
    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.eyelidTop = document.getElementById('eyelidTop');
    this.eyelidBottom = document.getElementById('eyelidBottom');
    this.glitchOverlay = document.getElementById('glitchOverlay');
    this.blackoutOverlay = document.getElementById('blackoutOverlay');
    this.voidEnding = document.getElementById('voidEnding');
    this.escapePromptOverlay = document.getElementById('escapePromptOverlay');
    this.escapeTimerFill = document.getElementById('escapeTimerFill');
    this.escapeMobileTapBtn = document.getElementById('escapeMobileTapBtn');
    this.gameOverOverlay = document.getElementById('gameOverOverlay');
    this.restartFilmBtn = document.getElementById('restartFilmBtn');
    this.openingGateOverlay = document.getElementById('openingGateOverlay');
    this.enterLighthouseBtn = document.getElementById('enterLighthouseBtn');
    this.rotateOverlay = document.getElementById('rotateOverlay');
    this.cctvEscapeKeyBtn = document.getElementById('cctvEscapeKeyBtn');
    this.cinematicLoader = document.getElementById('cinematicLoader');
    this.loaderFill = document.getElementById('loaderFill');
    this.webglFallback = document.getElementById('webglFallback');

    document.documentElement.classList.add('is-cinematic-active');

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.horrorPass = null;
    this.bloomPass = null;

    this.clock = new THREE.Clock();
    this.elapsedTime = 0;
    this.currentSceneIndex = 0;

    // Shared Shader Uniforms
    this.shaderUniforms = {
      uTime: { value: 0 },
      uLightning: { value: 0 },
      uVoidFactor: { value: 0 },
      uGlitch: { value: 0 },
      uIslandCenter: { value: new THREE.Vector3(LH_X, 0, LH_Z) }
    };

    // Scene Entity References
    this.skyMat = null;
    this.oceanMesh = null;
    this.oceanNormals = null;
    this.islandMesh = null;
    this.worldGroup = null;
    this.ghostShips = [];
    this.creatureGroup = null;
    this.creatureEyes = [];
    this.lighthouseGroup = null;
    this.interiorGroup = null;
    this.doorPivot = null;
    this.beaconGroup = null;
    this.beaconSpot = null;
    this.beaconBeamMat = null;
    this.firstPersonHands = null;
    this.armLeft = null;
    this.armRight = null;
    this.rainLines = null;
    this.mistSprites = [];
    this.flickerLights = [];
    this.waterDrops = [];
    this.voidFragments = [];

    // Dynamic canvases
    this.oscCanvas = null;
    this.oscCtx = null;
    this.oscTexture = null;
    this.radioDialCanvas = null;
    this.radioDialCtx = null;
    this.radioDialTexture = null;
    this.terminalCanvas = null;
    this.terminalCtx = null;
    this.terminalTexture = null;
    this.cctvStation = null;
    this.exitSignalTriggered = false;
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.reelMeshes = [];
    this.compassNeedle = null;

    // Runtime state
    this.hasEnteredLighthouse = false;
    this.escapeKeyNavigating = false;
    this.isMobileDevice = this.detectMobileDevice();
    this.isPortraitBlocked = false;
    this.escapePausedRemainingMs = null;
    this._orientationResizeTimer = null;
    this._initialFrameRendered = false;
    this.isLimping = false;
    this.limpCycle = 0;
    this.jumpScareTriggered = false;
    this.escapeState = 'idle'; // 'idle' | 'awaiting_input' | 'escaped' | 'caught'
    this.escapeStartClock = 0;
    this.caughtTimer = 0;
    this.gameOverShown = false;
    this.voidDissolving = false;
    this.voidProgress = 0;
    this.lastRadioBeat = -1;
    this.lastTerminalBeat = -1;
    this.nextLightningTime = 5.5;
    this.lightningTimer = 0;
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!this.checkWebGLSupport()) {
      this.syncOrientationState();
      if (this.webglFallback) this.webglFallback.style.display = 'flex';
      if (this.cinematicLoader) this.cinematicLoader.style.display = 'none';
      return;
    }

    this.init();
  }

  detectMobileDevice() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const hasTouch = (navigator.maxTouchPoints || 0) > 0;
    const compactViewport = Math.min(window.innerWidth, window.innerHeight) <= 520;
    return Boolean(coarse || hasTouch || compactViewport);
  }

  isPortraitBlockedNow() {
    const isPortrait = window.innerHeight > window.innerWidth;
    const mobileContext = this.detectMobileDevice() || window.innerWidth <= 760;
    return isPortrait && mobileContext;
  }

  syncOrientationState() {
    this.isMobileDevice = this.detectMobileDevice();
    const shouldBlock = this.isPortraitBlockedNow();
    const overlayActive = Boolean(this.rotateOverlay?.classList.contains('is-active'));
    if (shouldBlock === this.isPortraitBlocked && overlayActive === shouldBlock) {
      return;
    }

    this.isPortraitBlocked = shouldBlock;
    if (this.rotateOverlay) {
      this.rotateOverlay.classList.toggle('is-active', shouldBlock);
      this.rotateOverlay.setAttribute('aria-hidden', shouldBlock ? 'false' : 'true');
    }

    if (shouldBlock) {
      if (this.escapeState === 'awaiting_input' && this.escapePausedRemainingMs === null) {
        this.escapePausedRemainingMs = Math.max(
          0,
          ESCAPE_DURATION_MS - (performance.now() - this.escapeStartClock)
        );
      }
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      window.HorrorAudio?.setOrientationPaused?.(true);
    } else {
      if (this.escapeState === 'awaiting_input' && this.escapePausedRemainingMs !== null) {
        this.escapeStartClock = performance.now() - (ESCAPE_DURATION_MS - this.escapePausedRemainingMs);
        this.escapePausedRemainingMs = null;
      }
      this.clock?.getDelta();
      window.HorrorAudio?.setOrientationPaused?.(false);
      this.onResize();
    }
  }

  checkWebGLSupport() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch {
      return false;
    }
  }

  setLoadingProgress(pct) {
    if (this.loaderFill) {
      this.loaderFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    }
  }

  hideLoader() {
    setTimeout(() => {
      if (this.cinematicLoader) this.cinematicLoader.classList.add('is-loaded');
    }, 100);
  }

  init() {
    this.setLoadingProgress(8);

    // 1. Scene & Atmospheric Exponential Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x03070f);
    this.scene.fog = new THREE.FogExp2(0x060e1a, 0.0085);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // 2. Camera
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.08, 1200);

    // 3. Renderer
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'webglCanvas';
      document.body.appendChild(this.canvas);
    }
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobileDevice,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.35 : 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.setLoadingProgress(20);

    // 4. Synthesize Procedural PBR Material Library (calibrated natural weathered roughness)
    this.pbr = {
      shoreSand: createShorelineBeachTextures([16, 16]),
      rock: createBasaltRockTextures([2, 2]),
      masonry: createLighthouseMasonryTextures([8, 14]),
      masonryHall: createLighthouseMasonryTextures([6, 3]),
      wood: createWeatheredWoodTextures([3, 3]),
      oceanNorm: createOceanRippleNormalMap(512),
      mist: createSoftMistTexture(256),
      ...createHandSkinAndGauzeTextures()
    };

    this.setLoadingProgress(38);

    // 5. Sky & Baked Environment IBL Reflections
    const moonDir = new THREE.Vector3(-0.08, 0.28, -0.95).normalize();
    this.buildSkyDomeAndEnvironment(moonDir);
    this.buildLighting(moonDir);
    this.setLoadingProgress(52);

    // 6. Island Terrain, Ocean, Ships, Creature
    this.buildRockyIsland();
    this.buildOcean();
    this.buildGhostShips();
    this.buildShadowCreature();
    this.setLoadingProgress(70);

    // 7. Lighthouse Architecture & All 5 Enclosed Interior Chambers
    this.buildLighthouseAndInteriors();
    this.buildFirstPersonHands();
    this.buildAtmosphere();
    this.setLoadingProgress(88);

    // 8. Post-Processing Pipeline (Bloom + Horror Grading + CRT Glitch)
    this.setupPostProcessing();
    this.setLoadingProgress(100);

    // 9. Events (Resize, Orientation, Audio Toggle, Timed Space/Tap Escape, Game-Over Restart)
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('orientationchange', () => {
      clearTimeout(this._orientationResizeTimer);
      this._orientationResizeTimer = setTimeout(() => {
        this.syncOrientationState();
        this.onResize();
      }, 90);
    });
    window.visualViewport?.addEventListener('resize', () => this.onResize());
    const portraitMq = window.matchMedia && window.matchMedia('(orientation: portrait)');
    if (portraitMq?.addEventListener) {
      portraitMq.addEventListener('change', () => this.syncOrientationState());
    }
    if (this.soundToggleBtn) {
      this.soundToggleBtn.addEventListener('click', () => {
        const soundOn = window.HorrorAudio?.toggleSound();
        this.updateSoundButtonUI(soundOn);
        this.soundToggleBtn.blur();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.key === ' ') {
        // Prevent webpage scrolling or accidental activation of focused controls
        e.preventDefault();
        if (e.repeat || this.isPortraitBlocked) return;
        if (this.escapeState === 'awaiting_input') {
          const elapsedMs = performance.now() - this.escapeStartClock;
          if (elapsedMs < ESCAPE_DURATION_MS) {
            this.triggerEscapeSuccess();
          }
        }
      }
    }, { passive: false });

    if (this.escapeMobileTapBtn) {
      this.escapeMobileTapBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (this.isPortraitBlocked) return;
        if (this.escapeState === 'awaiting_input') {
          const elapsedMs = performance.now() - this.escapeStartClock;
          if (elapsedMs < ESCAPE_DURATION_MS) {
            this.triggerEscapeSuccess();
          }
        }
      });
    }

    if (this.restartFilmBtn) {
      this.restartFilmBtn.addEventListener('click', () => {
        this.restartExperience();
      });
    }

    if (this.enterLighthouseBtn) {
      this.enterLighthouseBtn.addEventListener('click', () => {
        this.startHorrorExperience();
      });
    }

    // Accessible screen-projected hitbox + direct 3D raycast interaction ONLY for the physical ESCAPE key on the desk keyboard
    if (this.cctvEscapeKeyBtn) {
      this.cctvEscapeKeyBtn.addEventListener('mouseenter', () => {
        this.cctvStation?.setEscapeKeyHighlight(true);
      });
      this.cctvEscapeKeyBtn.addEventListener('mouseleave', () => {
        this.cctvStation?.setEscapeKeyHighlight(false);
      });
      this.cctvEscapeKeyBtn.addEventListener('focus', () => {
        this.cctvStation?.setEscapeKeyHighlight(true);
      });
      this.cctvEscapeKeyBtn.addEventListener('blur', () => {
        this.cctvStation?.setEscapeKeyHighlight(false);
      });
      this.cctvEscapeKeyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.triggerPhysicalEscapeKey();
      });
    }

    if (this.canvas) {
      const checkEscapeKeyHit = (clientX, clientY) => {
        if (this.isPortraitBlocked) return false;
        if (!this.hasEnteredLighthouse || this.currentSceneIndex !== 11) return false;
        if (!this.cctvStation || !this.cctvStation.exitUnlocked || !this.cctvStation.escapeKeyMesh) return false;
        const rect = this.canvas.getBoundingClientRect();
        this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        return this.raycaster.intersectObject(this.cctvStation.escapeKeyMesh, false).length > 0;
      };

      this.canvas.addEventListener('pointermove', (e) => {
        const hit = checkEscapeKeyHit(e.clientX, e.clientY);
        this.cctvStation?.setEscapeKeyHighlight(hit);
        if (hit) {
          this.canvas.style.cursor = 'pointer';
        } else if (this.canvas.style.cursor) {
          this.canvas.style.cursor = '';
        }
      });

      this.canvas.addEventListener('click', (e) => {
        if (checkEscapeKeyHit(e.clientX, e.clientY)) {
          this.triggerPhysicalEscapeKey();
        }
      });
    }

    this.hideLoader();
    this.syncOrientationState();

    // Open eyelids over moonlit ocean behind the arrival choice gate without auto-starting horror story
    if (this.eyelidTop && this.eyelidBottom) {
      this.eyelidTop.style.transform = 'translateY(-100%)';
      this.eyelidBottom.style.transform = 'translateY(100%)';
    }
    this.camera.position.set(0, getIslandElevation(0, 16.0) + 1.85, 16.0);
    this.camera.lookAt(18, 6.0, -140.0);

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  startHorrorExperience() {
    if (this.hasEnteredLighthouse || this.isPortraitBlocked) return;
    this.hasEnteredLighthouse = true;

    if (this.openingGateOverlay) {
      this.openingGateOverlay.classList.remove('is-active');
      this.openingGateOverlay.setAttribute('aria-hidden', 'true');
    }
    if (this.enterLighthouseBtn && typeof this.enterLighthouseBtn.blur === 'function') {
      this.enterLighthouseBtn.blur();
    }
    if (this.eyelidTop && this.eyelidBottom) {
      this.eyelidTop.style.transform = 'translateY(0%)';
      this.eyelidBottom.style.transform = 'translateY(0%)';
    }

    this.resetWorldState();
    this.elapsedTime = 0;
    this.currentSceneIndex = 1;
    this.onSceneTransition(1);
  }

  triggerPhysicalEscapeKey() {
    if (this.isPortraitBlocked || this.escapeKeyNavigating) return;
    this.escapeKeyNavigating = true;
    this.cctvStation?.pressEscapeKey();
    window.HorrorAudio?.playPhysicalKeyClick();
    // Brief mechanical key-press downward animation before same-tab redirect to /books/
    setTimeout(() => {
      window.location.assign('/books/');
    }, 170);
  }

  updateEscapeKeyHitbox() {
    if (!this.cctvEscapeKeyBtn) return;
    const canInteract = (
      !this.isPortraitBlocked &&
      this.hasEnteredLighthouse &&
      this.currentSceneIndex === 11 &&
      this.cctvStation &&
      this.cctvStation.exitUnlocked
    );
    if (!canInteract) {
      if (!this.cctvEscapeKeyBtn.hidden) {
        this.cctvEscapeKeyBtn.hidden = true;
        this.cctvEscapeKeyBtn.tabIndex = -1;
      }
      return;
    }

    const b = this.cctvStation.getEscapeKeyScreenBounds(this.camera, window.innerWidth, window.innerHeight);
    if (!b.visible) {
      this.cctvEscapeKeyBtn.hidden = true;
      this.cctvEscapeKeyBtn.tabIndex = -1;
      return;
    }

    const minTouchW = this.isMobileDevice ? 56 : 48;
    const minTouchH = this.isMobileDevice ? 48 : 44;
    const hitW = Math.max(b.width, minTouchW);
    const hitH = Math.max(b.height, minTouchH);
    const hitLeft = Math.max(0, Math.min(window.innerWidth - hitW, b.left - (hitW - b.width) * 0.5));
    const hitTop = Math.max(0, Math.min(window.innerHeight - hitH, b.top - (hitH - b.height) * 0.5));

    this.cctvEscapeKeyBtn.hidden = false;
    this.cctvEscapeKeyBtn.tabIndex = 0;
    this.cctvEscapeKeyBtn.style.left = `${hitLeft.toFixed(1)}px`;
    this.cctvEscapeKeyBtn.style.top = `${hitTop.toFixed(1)}px`;
    this.cctvEscapeKeyBtn.style.width = `${hitW.toFixed(1)}px`;
    this.cctvEscapeKeyBtn.style.height = `${hitH.toFixed(1)}px`;
  }

  /**
   * Build 3D relief decal mesh etched physically into rock or masonry with dried & wet blood grooves
   */
  createCarvedInscriptionMesh(lines, planeW, planeH, opts = {}) {
    const carvePBR = createCarvedBloodInscription(lines, opts);
    const mat = new THREE.MeshStandardMaterial({
      map: carvePBR.map,
      normalMap: carvePBR.normalMap,
      normalScale: new THREE.Vector2(1.9, 1.9),
      roughnessMap: carvePBR.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.14,
      transparent: true,
      alphaTest: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -3
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), mat);
  }

  updateSoundButtonUI(isOn) {
    if (!this.soundToggleBtn) return;
    this.soundToggleBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    const label = this.soundToggleBtn.querySelector('.sound-label');
    if (label) label.textContent = isOn ? 'SOUND ON' : 'SOUND OFF';
    const icon = this.soundToggleBtn.querySelector('.sound-icon');
    if (icon) icon.textContent = isOn ? '🔊' : '🔇';
  }

  buildSkyDomeAndEnvironment(moonDir) {
    this.skyMat = createStormSkyMaterial(moonDir);
    const skyGeo = new THREE.SphereGeometry(780, 48, 32);
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(skyMesh);

    // Bake PMREM environment cubemap from sky dome for wet basalt & water reflections
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      const envDome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), this.skyMat);
      envScene.add(envDome);
      const rt = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = rt.texture;
      pmrem.dispose();
    } catch (_) {
      // Fallback safely if PMREM isn't supported
    }
  }

  buildLighting(moonDir) {
    // Soft overcast storm ambient bounce (slate clouds above, dark sea below)
    const hemi = new THREE.HemisphereLight(0x243b54, 0x05090f, 0.92);
    this.scene.add(hemi);

    // Controlled natural moonlight casting crisp shadows without overexposing terrain or rocks
    this.moonLight = new THREE.DirectionalLight(0x88add0, 1.38);
    this.moonLight.position.copy(moonDir).multiplyScalar(280);
    this.moonLight.castShadow = true;
    const shadowSize = this.isMobileDevice ? 1024 : 2048;
    this.moonLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.moonLight.shadow.camera.near = 40;
    this.moonLight.shadow.camera.far = 520;
    const d = 95;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0005;
    this.scene.add(this.moonLight);

    // Subtle cool foreground skylight fill so rock texture stays readable without chrome glare
    const rimFill = new THREE.DirectionalLight(0x314a66, 0.42);
    rimFill.position.set(-40, 28, 65);
    this.scene.add(rimFill);

    // Storm Lightning Flash Source
    this.lightningLight = new THREE.DirectionalLight(0xc2dcf5, 0);
    this.lightningLight.position.set(-120, 180, -240);
    this.scene.add(this.lightningLight);
  }

  /**
   * Build sculpted coastal rock geometry with clean projection UVs (zero UV stretch stripes)
   */
  createBasaltOutcrop(rx, ry, rz, seed = 1) {
    const geo = new THREE.IcosahedronGeometry(1.0, 3);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const n1 = fbm2D(x * 2.2 + seed, z * 2.2 + y * 1.4, 3, seed * 19);
      const ridge = ridgedFbm2D(x * 1.8 - y, z * 1.8 + seed, 2, seed * 31);
      const scaleMod = 0.74 + n1 * 0.34 + ridge * 0.22;
      if (y < -0.15) y *= 0.55;
      const vx = x * rx * scaleMod;
      const vy = y * ry * scaleMod;
      const vz = z * rz * scaleMod;
      pos.setXYZ(i, vx, vy, vz);
      // Clean tri-planar UV mapping eliminating polar/vertical normal streaks
      if (Math.abs(y) > 0.65) {
        uv.setXY(i, vx * 0.35 + 0.5, vz * 0.35 + 0.5);
      } else {
        uv.setXY(i, (vx + vz) * 0.32 + 0.5, vy * 0.4 + 0.5);
      }
    }
    geo.computeVertexNormals();
    uv.needsUpdate = true;
    return geo;
  }

  buildRockyIsland() {
    this.islandGroup = new THREE.Group();

    // Non-metallic dark muddy shoreline sand & gritty coastal rock (roughness controlled directly by map 0.70-0.92 with puddles restricted strictly to low flat shore y < 1.8m)
    const terrainMat = new THREE.MeshStandardMaterial({
      map: this.pbr.shoreSand.map,
      normalMap: this.pbr.shoreSand.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: this.pbr.shoreSand.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.14
    });
    terrainMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vTerrainWorldY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrainWorldY = position.y;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vTerrainWorldY;')
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nfloat cliffDry = smoothstep(1.2, 3.0, vTerrainWorldY);\nroughnessFactor = max(roughnessFactor, cliffDry * 0.88);'
        );
    };
    terrainMat.customProgramCacheKey = () => 'terrain-cliff-roughness-v1';

    // High-resolution continuous heightmap terrain around island + headland
    const terrainGeo = new THREE.PlaneGeometry(280, 240, 180, 160);
    terrainGeo.rotateX(-Math.PI / 2);
    const offsetX = 28;
    const offsetZ = 2;
    const pos = terrainGeo.attributes.position;
    const uv = terrainGeo.attributes.uv;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + offsetX;
      const wz = pos.getZ(i) + offsetZ;
      const wy = getIslandElevation(wx, wz);
      pos.setXYZ(i, wx, wy, wz);

      // Blend elevation into UVs so steep coastal slopes never stretch texture strips vertically
      uv.setXY(i, (wx + wy * 0.65) * 0.012, (wz + wy * 0.65) * 0.012);

      // Subtle tidal damp darkening near waterline (y < 2.4) shifting smoothly into dry rough ridge rock
      const tideWet = smoothstep(-0.5, 2.8, wy);
      const cVal = 0.62 + tideWet * 0.38;
      colors[i * 3] = cVal * 0.92;
      colors[i * 3 + 1] = cVal * 0.96;
      colors[i * 3 + 2] = cVal;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    uv.needsUpdate = true;
    terrainGeo.computeVertexNormals();
    terrainMat.vertexColors = true;

    this.islandMesh = new THREE.Mesh(terrainGeo, terrainMat);
    this.islandMesh.castShadow = true;
    this.islandMesh.receiveShadow = true;
    this.islandGroup.add(this.islandMesh);

    // Natural rough weathered basalt outcrop material (metalness 0, map-driven roughness 0.50-0.97)
    const outcropMat = new THREE.MeshStandardMaterial({
      map: this.pbr.rock.map,
      normalMap: this.pbr.rock.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: this.pbr.rock.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.14
    });

    // Place coastal basalt sea stacks & foreground shoreline rocks safely away from camera sightlines
    const outcropCoords = [
      [-14.0,  7.0, 2.6, 1.8, 2.3, 3],
      [-8.5,   4.8, 1.7, 1.2, 1.5, 7],
      [-19.0, 14.0, 3.4, 2.4, 3.0, 11],
      [12.5,   3.5, 2.3, 1.6, 2.0, 19],
      [18.0,   8.5, 3.0, 2.2, 2.5, 23],
      [-16.5, 20.0, 2.6, 1.8, 2.2, 29],
      [26.0, -10.0, 4.2, 3.4, 3.5, 37],
      [42.0, -24.0, 5.5, 5.2, 4.8, 41],
      [82.0, -26.0, 5.8, 5.8, 5.0, 47],
      [78.0,  -4.0, 4.0, 3.6, 3.8, 53],
      [48.0,   4.0, 3.2, 2.8, 3.0, 61]
    ];
    outcropCoords.forEach(([x, z, rx, ry, rz, seed]) => {
      const y = getIslandElevation(x, z);
      const geo = this.createBasaltOutcrop(rx, ry, rz, seed);
      const m = new THREE.Mesh(geo, outcropMat);
      m.position.set(x, y + ry * 0.25, z);
      m.rotation.y = seed * 0.7;
      m.castShadow = true;
      m.receiveShadow = true;
      this.islandGroup.add(m);
    });

    // Distant jagged sea stacks rising out of breaking surf on West/North flanks
    const stackCoords = [
      [-42, -32, 4.8, 8.5, 4.5, 71],
      [22,  -48, 5.4, 10.5, 5.0, 83],
      [-28, -56, 3.5, 6.2, 3.8, 97]
    ];
    stackCoords.forEach(([x, z, rx, ry, rz, seed]) => {
      const m = new THREE.Mesh(this.createBasaltOutcrop(rx, ry, rz, seed), outcropMat);
      m.position.set(x, ry * 0.35 - 1.5, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.islandGroup.add(m);
    });

    // ── SCENE 03: THE INSCRIPTION SLAB (Natural curved beveled basalt boulder oriented cleanly to viewer)
    const slabX = 3.55;
    const slabZ = 9.5;
    const slabGround = getIslandElevation(slabX, slabZ);
    const slabGroup = new THREE.Group();
    slabGroup.position.set(slabX, slabGround + 0.25, slabZ);

    const slabPivot = new THREE.Group();
    slabPivot.lookAt(2.25 - slabX, 1.25 - (slabGround + 0.25), 11.45 - slabZ);

    const slabRockGeo = this.createBasaltOutcrop(1.38, 0.92, 0.65, 108);
    // Clamp and level the front hemisphere (+Z in slabPivot space) so the carved slab rests flush on the moonlit belly
    const srPos = slabRockGeo.attributes.position;
    for (let i = 0; i < srPos.count; i++) {
      const zVal = srPos.getZ(i);
      if (zVal > 0.20) srPos.setZ(i, Math.min(0.28, 0.20 + (zVal - 0.20) * 0.14));
    }
    slabRockGeo.computeVertexNormals();

    const slabRock = new THREE.Mesh(slabRockGeo, outcropMat);
    slabRock.castShadow = true;
    slabRock.receiveShadow = true;
    slabPivot.add(slabRock);

    // Physical 3D hand-carved blood-smeared grooves etched across the basalt face
    const decalPlane = this.createCarvedInscriptionMesh(
      ['YOU SHOULD NOT', 'HAVE COME HERE.'],
      1.56,
      0.82,
      { width: 1024, height: 512, scale: 1.12, seed: 404 }
    );
    decalPlane.position.set(0, 0.18, 0.34);
    decalPlane.rotation.x = -0.10;
    slabPivot.add(decalPlane);

    // Silver-blue grazing moonlight catching the carved basalt fissures and blood grooves
    const slabAccent = new THREE.PointLight(0x9ac2e8, 5.4, 9.0, 1.3);
    slabAccent.position.set(-0.35, 1.35, 1.85);
    slabPivot.add(slabAccent);

    slabGroup.add(slabPivot);
    this.islandGroup.add(slabGroup);

    this.worldGroup.add(this.islandGroup);
  }

  buildOcean() {
    this.oceanNormals = this.pbr.oceanNorm;

    const oceanGeo = new THREE.PlaneGeometry(1050, 1050, 180, 180);
    oceanGeo.rotateX(-Math.PI / 2);

    // Bake shoreline proximity attribute into vertices so GLSL produces white foamy surf lapping the island!
    const pos = oceanGeo.attributes.position;
    const coastProximity = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i) - 180; // shift ocean plane toward horizon -Z while covering coastline
      pos.setZ(i, wz);
      const elev = getIslandElevation(wx, wz);
      const band = 1.0 - Math.min(1.0, Math.abs(elev - 0.1) / 3.2);
      coastProximity[i] = Math.max(0, band);
    }
    oceanGeo.setAttribute('aCoastProximity', new THREE.BufferAttribute(coastProximity, 1));

    // Non-metallic seawater (real dielectric Fresnel water IOR 1.33, broken into small shimmering wave glints)
    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: 0x051320,
      roughness: 0.36,
      metalness: 0.0,
      ior: 1.33,
      reflectivity: 0.42,
      normalMap: this.oceanNormals,
      normalScale: new THREE.Vector2(1.55, 1.55),
      envMapIntensity: 0.24
    });

    enhanceOceanMaterial(oceanMat, this.shaderUniforms);

    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = -0.15;
    this.oceanMesh.receiveShadow = true;
    this.worldGroup.add(this.oceanMesh);
  }

  /**
   * Sculpted multi-rib 18th-century Galleon Hull (replaces boxy ships)
   */
  createSculptedHullGeometry() {
    const segsZ = 16;
    const halfProfile = [];
    // Cross section vertices per rib (keel -> bilge -> beam -> gunwale -> sheer deck)
    const ribPoints = 5;
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segsZ; i++) {
      const t = i / segsZ; // 0 = stern (-19), 1 = bow (+20)
      const z = THREE.MathUtils.lerp(-19, 20, t);
      // Hull beam width envelope: square transom stern, wide belly, pointed prow stem
      let beam = 0;
      if (t < 0.15) {
        beam = THREE.MathUtils.lerp(4.2, 6.2, t / 0.15);
      } else if (t < 0.65) {
        beam = 6.2 + Math.sin(((t - 0.15) / 0.5) * Math.PI) * 0.6;
      } else {
        const bowT = (t - 0.65) / 0.35;
        beam = 6.2 * Math.pow(1.0 - bowT, 1.35);
      }
      // Sheer height: raised quarterdeck & stern castle, dipped mid-waist, lifted bow
      const sternRise = t < 0.3 ? Math.pow(1.0 - t / 0.3, 1.4) * 3.8 : 0;
      const bowRise = t > 0.7 ? Math.pow((t - 0.7) / 0.3, 1.5) * 2.2 : 0;
      const deckY = 4.2 + sternRise + bowRise;

      // Symmetrical port + starboard points + keel
      const pts = [
        [0, 0, z],                           // 0: keel bottom
        [-beam * 0.65, 1.6, z],              // 1: port bilge
        [-beam, deckY, z],                   // 2: port gunwale
        [0, deckY - 0.35, z],                // 3: center deck
        [beam, deckY, z],                    // 4: stbd gunwale
        [beam * 0.65, 1.6, z]                // 5: stbd bilge
      ];
      pts.forEach(p => positions.push(p[0], p[1], p[2]));
    }

    const rowStride = 6;
    for (let i = 0; i < segsZ; i++) {
      const r0 = i * rowStride;
      const r1 = (i + 1) * rowStride;
      // Wrap around 0->1->2->3->4->5->0
      for (let k = 0; k < rowStride; k++) {
        const kn = (k + 1) % rowStride;
        const a = r0 + k;
        const b = r0 + kn;
        const c = r1 + kn;
        const d = r1 + k;
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  buildGhostShips() {
    const shipGroup = new THREE.Group();
    const hullGeo = this.createSculptedHullGeometry();

    const hullMat = new THREE.MeshStandardMaterial({
      map: this.pbr.wood.map,
      normalMap: this.pbr.wood.normalMap,
      roughnessMap: this.pbr.wood.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.14,
      color: 0x3b444e
    });

    const tatteredSailMat = new THREE.MeshStandardMaterial({
      color: 0x5c7085,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.08,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide
    });
    enhanceSailMaterial(tatteredSailMat, this.shaderUniforms);

    const rigMat = new THREE.LineBasicMaterial({
      color: 0x2a394a,
      transparent: true,
      opacity: 0.5
    });

    const createGhostShip = (x, y, z, scale, rotY, addLantern = true) => {
      const ship = new THREE.Group();
      ship.position.set(x, y, z);
      ship.scale.setScalar(scale);
      ship.rotation.y = rotY;

      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.castShadow = true;
      hull.receiveShadow = true;
      ship.add(hull);

      // Angled bowsprit
      const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 15, 8), hullMat);
      bowsprit.rotation.x = Math.PI / 2.7;
      bowsprit.position.set(0, 8.2, 23.5);
      ship.add(bowsprit);

      // Stern Cabin Glowing Windows
      const cabinWin = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.4),
        new THREE.MeshBasicMaterial({ color: 0xffaa44 })
      );
      cabinWin.position.set(0, 6.2, -19.05);
      cabinWin.rotation.y = Math.PI;
      ship.add(cabinWin);

      // 3 Masts + yards + wind-fluttering sails + stays/shrouds
      const masts = [
        { z: 10.5, h: 28, r: 0.42 },
        { z: -0.5, h: 35, r: 0.52 },
        { z: -11.5, h: 25, r: 0.38 }
      ];
      const rigVerts = [];

      masts.forEach(({ z: mz, h: mh, r: mr }) => {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.55, mr, mh, 8), hullMat);
        mast.position.set(0, mh * 0.5 + 3.6, mz);
        ship.add(mast);

        // Rigging lines from masthead to gunwales & bowsprit
        rigVerts.push(0, mh + 3.0, mz, -5.8, 4.5, mz - 1.5);
        rigVerts.push(0, mh + 3.0, mz,  5.8, 4.5, mz - 1.5);
        rigVerts.push(0, mh + 2.5, mz,  0, 10.5, 29.0);

        [0.44, 0.68, 0.88].forEach((frac, tier) => {
          const sy = mh * frac + 3.5;
          const sw = 12.5 - tier * 2.6;
          const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, sw + 1.4, 6), hullMat);
          yard.rotation.z = Math.PI / 2;
          yard.position.set(0, sy + 2.4, mz);
          ship.add(yard);

          // Subdivided sail plane so GLSL wind flutter deforms cleanly
          const sGeo = new THREE.PlaneGeometry(sw, 5.2, 8, 6);
          const sail = new THREE.Mesh(sGeo, tatteredSailMat);
          sail.position.set(0, sy - 0.2, mz + 0.35);
          ship.add(sail);
        });
      });

      const rigGeo = new THREE.BufferGeometry();
      rigGeo.setAttribute('position', new THREE.Float32BufferAttribute(rigVerts, 3));
      ship.add(new THREE.LineSegments(rigGeo, rigMat));

      if (addLantern) {
        const lantern = new THREE.PointLight(0xffa030, 1.8, 48, 1.4);
        lantern.position.set(0, 9.2, -19.5);
        ship.add(lantern);
        this.flickerLights.push({ light: lantern, base: 1.8, speed: 4.5 });
      }

      shipGroup.add(ship);
      this.ghostShips.push({ mesh: ship, baseY: y, phase: Math.random() * 6.28 });
    };

    // 4 Staggered Ghost Galleons in Scene 02 Horizon (varied depth, scale, heading)
    createGhostShip(-64, -0.3, -145, 0.95,  0.45, true);
    createGhostShip(-12, -0.3, -188, 1.15, -0.18, true);
    createGhostShip(42,  -0.3, -218, 0.92, -0.52, true);
    createGhostShip(-98, -0.3, -238, 0.82,  0.72, false);

    // 1 Motionless Crippled Ship right outside Floor 3 North Window (Scene 09)
    createGhostShip(66, -0.2, -56, 1.0, 0.42, true);

    this.worldGroup.add(shipGroup);
  }

  /**
   * Tall Shadow Creature shrouded in mist with articulated spine & glowing red eyes
   */
  buildShadowCreature() {
    const cx = CREATURE_SPAWN_X;
    const cz = CREATURE_SPAWN_Z;
    const cy = getIslandElevation(cx, cz);

    this.creatureGroup = new THREE.Group();
    this.creatureGroup.position.set(cx, cy + 0.12, cz);
    this.creatureGroup.lookAt(ENCOUNTER_X, cy + 0.12, ENCOUNTER_Z);

    const silhouetteMat = new THREE.MeshStandardMaterial({
      color: 0x04070c,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.08
    });

    // Tattered shadow shroud & bowed spectral lower form (smooth taper without blocky waist shelf)
    const shroudPts = [
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.36, 0.65),
      new THREE.Vector2(0.28, 1.35),
      new THREE.Vector2(0.22, 2.05),
      new THREE.Vector2(0.42, 2.75),
      new THREE.Vector2(0.30, 3.08),
      new THREE.Vector2(0.12, 3.28)
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(shroudPts, 16), silhouetteMat);
    this.creatureGroup.add(torso);

    // Thin elongated spectral tatters tucked cleanly inside waist radius
    for (let tIdx = 0; tIdx < 6; tIdx++) {
      const ang = (tIdx / 6) * Math.PI * 2;
      const tatter = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.45, 5), silhouetteMat);
      tatter.position.set(Math.cos(ang) * 0.21, 0.62, Math.sin(ang) * 0.21);
      tatter.rotation.set(0.08, ang, Math.sin(ang) * 0.08);
      this.creatureGroup.add(tatter);
    }

    // Hunched shoulder blades + curved skeletal arm tubes ending in claws
    [-1, 1].forEach(side => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.36, 2.88, -0.04),
        new THREE.Vector3(side * 0.62, 2.05, 0.14),
        new THREE.Vector3(side * 0.56, 1.15, 0.34),
        new THREE.Vector3(side * 0.52, 0.65, 0.44)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.065, 7, false), silhouetteMat);
      this.creatureGroup.add(arm);

      for (let c = 0; c < 3; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.32, 5), silhouetteMat);
        claw.position.set(side * 0.52 + (c - 1) * 0.04, 0.52, 0.48);
        claw.rotation.x = Math.PI * 0.75;
        this.creatureGroup.add(claw);
      }
    });

    // Tilted gaunt cranium
    const headGeo = new THREE.SphereGeometry(0.27, 14, 12);
    headGeo.scale(0.76, 1.35, 0.92);
    const head = new THREE.Mesh(headGeo, silhouetteMat);
    head.position.set(0, 3.48, 0.16);
    head.rotation.z = 0.15;
    this.creatureGroup.add(head);

    // Emissive crimson eyes triggering UnrealBloomPass halation!
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222, fog: false });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eyeL.position.set(-0.085, 3.52, 0.37);
    eyeR.position.set(0.085, 3.52, 0.37);
    this.creatureGroup.add(eyeL, eyeR);

    const redEyeGlow = new THREE.PointLight(0xff1010, 2.6, 14.0, 1.8);
    redEyeGlow.position.set(0, 3.5, 0.55);
    this.creatureGroup.add(redEyeGlow);
    this.creatureEyes.push(eyeL, eyeR, redEyeGlow);

    this.worldGroup.add(this.creatureGroup);
  }

  /**
   * Complete Lighthouse Tower + All 5 Enclosed Interior Chambers
   */
  buildLighthouseAndInteriors() {
    this.lighthouseGroup = new THREE.Group();
    this.lighthouseGroup.position.set(LH_X, LH_Y, LH_Z);

    const extMasonryMat = new THREE.MeshStandardMaterial({
      map: this.pbr.masonry.map,
      normalMap: this.pbr.masonry.normalMap,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: this.pbr.masonry.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.14,
      side: THREE.DoubleSide
    });

    const intMasonryMat = new THREE.MeshStandardMaterial({
      map: this.pbr.masonryHall.map,
      normalMap: this.pbr.masonryHall.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: this.pbr.masonryHall.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.12,
      side: THREE.DoubleSide
    });

    const woodMat = new THREE.MeshStandardMaterial({
      map: this.pbr.wood.map,
      normalMap: this.pbr.wood.normalMap,
      roughnessMap: this.pbr.wood.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.14,
      color: 0x5c4a3c
    });

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x161d24,
      roughness: 0.62,
      metalness: 0.72,
      envMapIntensity: 0.35
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xcca14a,
      roughness: 0.34,
      metalness: 0.85,
      envMapIntensity: 0.5
    });

    // Foundation stone plinth anchoring seamlessly into plateau y = 0 (world y = 22)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(9.8, 10.6, 1.2, 24), extMasonryMat);
    plinth.position.y = -0.35;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    this.lighthouseGroup.add(plinth);

    // 1. TOWER RING 1 (Ground Entrance Hall y: 0..8.5) — leaves TRUE doorway portal facing +Z (theta = 0)
    const ring1 = new THREE.Mesh(
      new THREE.CylinderGeometry(8.85, 9.5, 8.5, 28, 1, true, 0.27, Math.PI * 2 - 0.54),
      extMasonryMat
    );
    ring1.position.y = 4.25;
    ring1.castShadow = true;
    ring1.receiveShadow = true;
    this.lighthouseGroup.add(ring1);

    // Portal stone lintel beam spanning cleanly over doorway +Z (eliminates cap wedge bevel)
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.55, 2.4, 1.5), extMasonryMat);
    lintel.position.set(0, 7.35, 9.0);
    lintel.castShadow = true;
    this.lighthouseGroup.add(lintel);

    // Carved Granite Doorway Jamb Pillars & Threshold Step
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.4, 1.5), extMasonryMat);
    jambL.position.set(-2.3, 3.2, 9.0);
    const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.4, 1.5), extMasonryMat);
    jambR.position.set(2.3, 3.2, 9.0);
    const threshold = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.36, 2.4), extMasonryMat);
    threshold.position.set(0, 0.18, 9.4);
    this.lighthouseGroup.add(jambL, jambR, threshold);

    const doorOakMat = new THREE.MeshStandardMaterial({
      map: this.pbr.wood.map,
      normalMap: this.pbr.wood.normalMap,
      roughnessMap: this.pbr.wood.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.14,
      color: 0x7d5e43
    });

    // Hinged Heavy Timber Door (pivoting inward smoothly in Scene 6)
    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(-1.82, 0.36, 8.95);
    const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(3.64, 5.75, 0.28), doorOakMat);
    doorSlab.position.set(1.82, 2.875, 0);
    doorSlab.castShadow = true;
    this.doorPivot.add(doorSlab);
    // Diagonal timber brace & iron strap hinges across door planks
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.34), doorOakMat);
    brace.position.set(1.82, 2.9, 0.04);
    brace.rotation.z = 0.55;
    this.doorPivot.add(brace);
    [1.4, 4.3].forEach(hy => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.36), ironMat);
      strap.position.set(1.65, hy, 0);
      this.doorPivot.add(strap);
    });
    this.lighthouseGroup.add(this.doorPivot);

    // Wrought-iron bulkhead cage wall lantern beside doorway (right side)
    const lanternHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.85, 6), ironMat);
    lanternHousing.position.set(2.55, 3.85, 9.65);
    const lanternBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffc66e })
    );
    lanternBulb.position.set(2.55, 3.82, 9.65);
    const doorLanternLight = new THREE.PointLight(0xffa442, 9.5, 24.0, 1.35);
    doorLanternLight.position.set(2.4, 3.8, 10.6);
    this.flickerLights.push({ light: doorLanternLight, base: 9.5, speed: 6.2 });
    this.lighthouseGroup.add(lanternHousing, lanternBulb, doorLanternLight);

    // Entrance Hand-Carved Blood Inscription ("STILL HERE?" + "IT KNOWS YOU ARE HERE.") strictly on left masonry pier
    const doorInscrMesh = this.createCarvedInscriptionMesh(
      ['STILL HERE?', 'IT KNOWS YOU ARE HERE.'],
      2.1,
      1.05,
      { width: 1024, height: 512, scale: 1.0, seed: 606 }
    );
    doorInscrMesh.position.set(-3.98, 2.72, 8.52);
    doorInscrMesh.rotation.y = -0.42;
    this.lighthouseGroup.add(doorInscrMesh);

    const pierFillLight = new THREE.PointLight(0xff9c48, 4.4, 9.5, 1.35);
    pierFillLight.position.set(-2.9, 3.3, 11.2);
    this.flickerLights.push({ light: pierFillLight, base: 4.4, speed: 6.2 });
    this.lighthouseGroup.add(pierFillLight);

    // ── SCENE 07 INTERIOR: ENTRANCE HALL (y: 0..8.5)
    const hallFloor = new THREE.Mesh(new THREE.CylinderGeometry(9.0, 9.0, 0.2, 28), woodMat);
    hallFloor.position.y = 0.1;
    hallFloor.receiveShadow = true;
    this.lighthouseGroup.add(hallFloor);

    // Vaulted overhead stone rib arches
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.28, 8, 20, Math.PI), intMasonryMat);
      rib.position.y = 7.4;
      rib.rotation.y = (r * Math.PI) / 4;
      this.lighthouseGroup.add(rib);
    }

    // Salvaged Table with Brass Compass & 4:04 Stopped Clock
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.2), woodMat);
    table.position.set(-1.6, 1.1, -3.2);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.0), woodMat);
    leg1.position.set(-2.6, 0.55, -3.2);
    const leg2 = leg1.clone();
    leg2.position.x = -0.6;
    this.lighthouseGroup.add(table, leg1, leg2);

    const compassCase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), brassMat);
    compassCase.position.set(-2.0, 1.2, -3.0);
    this.compassNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.24), new THREE.MeshBasicMaterial({ color: 0xcc2222 }));
    this.compassNeedle.position.set(-2.0, 1.24, -3.0);
    this.lighthouseGroup.add(compassCase, this.compassNeedle);

    // Hall Hand-Carved Blood Inscription: "SOME THINGS SHOULD REMAIN LOST." on unobstructed right curved wall
    const hallInscrMesh = this.createCarvedInscriptionMesh(
      ['SOME THINGS SHOULD', 'REMAIN LOST.'],
      3.5,
      1.3,
      { width: 1024, height: 384, scale: 1.0, seed: 707 }
    );
    hallInscrMesh.position.set(4.8, 2.85, -7.2);
    hallInscrMesh.rotation.y = -0.588;
    this.lighthouseGroup.add(hallInscrMesh);

    const hallLantern = new THREE.PointLight(0xffa448, 7.2, 24.0, 1.3);
    hallLantern.position.set(2.4, 3.85, -3.6);
    this.flickerLights.push({ light: hallLantern, base: 7.2, speed: 8.5 });
    this.lighthouseGroup.add(hallLantern);

    // Dripping water drops from hall ceiling
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x99ccff, transparent: true, opacity: 0.7 });
    for (let d = 0; d < 6; d++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), dropMat);
      drop.position.set((Math.random() - 0.5) * 4, 2 + Math.random() * 5, (Math.random() - 0.5) * 4);
      this.lighthouseGroup.add(drop);
      this.waterDrops.push({ mesh: drop, speed: 3.8 + Math.random() * 1.6 });
    }

    // 2. TOWER RING 2 (Spiral Staircase Shaft y: 8.5..24.5)
    const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.85, 16.0, 28, 1, true), extMasonryMat);
    ring2.position.y = 16.5;
    ring2.castShadow = true;
    ring2.receiveShadow = true;
    this.lighthouseGroup.add(ring2);

    // Annular floor landings with open central stair well (innerR = 3.9m)
    [8.5, 24.5, 32.0, 44.8].forEach((fy, idx) => {
      const outerR = idx === 0 ? 8.7 : idx === 1 ? 7.5 : idx === 2 ? 6.9 : 6.1;
      const slabGeo = new THREE.RingGeometry(3.85, outerR, 28);
      slabGeo.rotateX(-Math.PI / 2);
      const slab = new THREE.Mesh(slabGeo, idx === 3 ? ironMat : woodMat);
      slab.position.y = fy;
      slab.receiveShadow = true;
      this.lighthouseGroup.add(slab);
    });

    // Central Iron Newel & Continuous Spiral Treads + Balusters + Spiral Handrail (aligned cleanly to Scene 7->8->9)
    const newel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 45.0, 12), ironMat);
    newel.position.y = 22.5;
    this.lighthouseGroup.add(newel);

    const numSteps = 72;
    const stairStepH = 0.45;
    const stairDTheta = stairStepH * ((5 * Math.PI) / 24.0); // 2.5 turns per 24m -> lands cleanly on North (-Z) side!
    const railPts = [];
    for (let i = 0; i < numSteps; i++) {
      const theta = Math.PI * 0.5 + i * stairDTheta;
      const sy = 0.5 + i * stairStepH;
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.95), woodMat);
      step.position.set(Math.cos(theta) * 2.1, sy, Math.sin(theta) * 2.1);
      step.rotation.y = -theta;
      this.lighthouseGroup.add(step);

      // Vertical wrought-iron baluster post at outer tip of step
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), ironMat);
      baluster.position.set(Math.cos(theta) * 3.65, sy + 0.55, Math.sin(theta) * 3.65);
      this.lighthouseGroup.add(baluster);
      railPts.push(new THREE.Vector3(Math.cos(theta) * 3.65, sy + 1.08, Math.sin(theta) * 3.65));
    }
    const handrail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 120, 0.055, 8, false),
      ironMat
    );
    this.lighthouseGroup.add(handrail);

    // Stairwell ambient sconces + Hand-Carved Inscription flush on curved inner wall (-X at theta=PI, y=13.0)
    [10.0, 14.2, 19.5, 24.5].forEach(sy => {
      const stairSconce = new THREE.PointLight(0x88b4d8, 2.8, 22, 1.25);
      stairSconce.position.set(-2.5, sy, -1.5);
      this.lighthouseGroup.add(stairSconce);
    });

    const stairInscr = this.createCarvedInscriptionMesh(
      ['THE STAIRS WERE', 'SHORTER BEFORE.'],
      3.6,
      1.3,
      { width: 1024, height: 384, scale: 1.0, seed: 808 }
    );
    stairInscr.position.set(-8.15, 13.0, 0);
    stairInscr.rotation.y = Math.PI / 2;
    this.lighthouseGroup.add(stairInscr);

    // Warm grazing stairwell sconce right beside the carved blood letters at h=13.0
    const stairCarveLight = new THREE.PointLight(0xffa44a, 5.2, 13.0, 1.3);
    stairCarveLight.position.set(-6.5, 13.5, 1.05);
    this.flickerLights.push({ light: stairCarveLight, base: 5.2, speed: 7.4 });
    this.lighthouseGroup.add(stairCarveLight);

    // 3. TOWER RING 3 (Window Gallery y: 24.5..32.0) — leaves TRUE open North Sea Window at -Z (theta = PI)
    const winMasonryMat = extMasonryMat.clone();
    winMasonryMat.roughness = 0.96;
    winMasonryMat.envMapIntensity = 0.15; // matte dark masonry sill without white glare

    const ring3 = new THREE.Mesh(
      new THREE.CylinderGeometry(7.0, 7.6, 7.5, 28, 1, true, Math.PI + 0.36, Math.PI * 2 - 0.72),
      winMasonryMat
    );
    ring3.position.y = 28.25;
    ring3.castShadow = true;
    ring3.receiveShadow = true;
    this.lighthouseGroup.add(ring3);

    // Lower parapet wall & upper lintel spanning the -Z window aperture
    const winParapet = new THREE.Mesh(
      new THREE.CylinderGeometry(7.45, 7.6, 1.5, 8, 1, false, Math.PI - 0.38, 0.76),
      winMasonryMat
    );
    winParapet.position.y = 25.25;
    const winHeader = new THREE.Mesh(
      new THREE.CylinderGeometry(7.0, 7.15, 1.6, 8, 1, false, Math.PI - 0.38, 0.76),
      winMasonryMat
    );
    winHeader.position.y = 31.2;
    this.lighthouseGroup.add(winParapet, winHeader);

    // Iron Cross Mullions & Glass Pane inside Window Aperture (-Z)
    [-1.1, 0, 1.1].forEach(mx => {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.4, 0.14), ironMat);
      vBar.position.set(mx, 28.2, -7.25);
      this.lighthouseGroup.add(vBar);
    });
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.14), ironMat);
    hBar.position.set(0, 28.2, -7.25);
    const winGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.5),
      new THREE.MeshPhysicalMaterial({
        color: 0x6688aa,
        transparent: true,
        opacity: 0.14,
        roughness: 0.1,
        metalness: 0.1
      })
    );
    winGlass.position.set(0, 28.2, -7.3);
    this.lighthouseGroup.add(hBar, winGlass);

    // Window Hand-Carved Blood Inscription strictly on the right masonry wall beside window embrasure
    const winInscr = this.createCarvedInscriptionMesh(
      ['THOSE SHIPS NEVER', 'REACHED THE SHORE.'],
      2.45,
      0.95,
      { width: 1024, height: 384, scale: 1.0, seed: 909 }
    );
    winInscr.position.set(4.18, 27.7, -5.65);
    winInscr.rotation.y = -0.64;
    this.lighthouseGroup.add(winInscr);

    const winLight = new THREE.PointLight(0x88b8e2, 4.4, 16, 1.35);
    winLight.position.set(2.4, 28.6, -4.4);
    this.lighthouseGroup.add(winLight);

    // 4. TOWER RING 4 (Signal Room y: 32.0..44.0)
    const ring4 = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 7.0, 12.0, 28, 1, true), extMasonryMat);
    ring4.position.y = 38.0;
    ring4.castShadow = true;
    ring4.receiveShadow = true;
    this.lighthouseGroup.add(ring4);

    // Solid ceiling separating Ring 4 and Glass Lantern Room except central stairwell
    // Signal Room Analog Console at (0, 32.0, -3.4) facing +Z
    const radioDesk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.4), ironMat);
    radioDesk.position.set(0, 32.5, -3.4);
    const radioFaceplate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 0.9), ironMat);
    radioFaceplate.position.set(0, 33.62, -3.65);
    this.lighthouseGroup.add(radioDesk, radioFaceplate);

    // Oscilloscope CRT
    this.oscCanvas = document.createElement('canvas');
    this.oscCanvas.width = 256;
    this.oscCanvas.height = 256;
    this.oscCtx = this.oscCanvas.getContext('2d');
    this.oscTexture = new THREE.CanvasTexture(this.oscCanvas);
    const oscScreen = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 24),
      new THREE.MeshBasicMaterial({ map: this.oscTexture, toneMapped: false })
    );
    oscScreen.position.set(-0.95, 33.65, -3.18);
    this.lighthouseGroup.add(oscScreen);

    // Animated Analog Frequency Dial (404.1 - 404.9 MHz)
    this.radioDialCanvas = document.createElement('canvas');
    this.radioDialCanvas.width = 512;
    this.radioDialCanvas.height = 192;
    this.radioDialCtx = this.radioDialCanvas.getContext('2d');
    this.radioDialTexture = new THREE.CanvasTexture(this.radioDialCanvas);
    this.drawRadioDial(404.1, 'SIGNAL LOCKING...');
    const dialPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.5),
      new THREE.MeshBasicMaterial({ map: this.radioDialTexture, toneMapped: false })
    );
    dialPlate.position.set(0.25, 33.7, -3.18);
    this.lighthouseGroup.add(dialPlate);

    // Spinning Reel-to-Reel Tape Spools
    [-0.1, 0.55].forEach(rx => {
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16), brassMat);
      reel.rotation.x = Math.PI / 2;
      reel.position.set(rx, 33.25, -3.18);
      this.lighthouseGroup.add(reel);
      this.reelMeshes.push(reel);
    });

    // Glowing filament vacuum tubes
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0xff7722 });
    for (let t = 0; t < 5; t++) {
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), tubeMat);
      bulb.position.set(1.05 + (t % 3) * 0.16, 33.25 + Math.floor(t / 3) * 0.28, -3.18);
      this.lighthouseGroup.add(bulb);
    }

    const sigLight = new THREE.PointLight(0x38e882, 2.5, 14, 1.4);
    sigLight.position.set(0, 34.4, -2.5);
    this.flickerLights.push({ light: sigLight, base: 2.5, speed: 11.0 });
    this.lighthouseGroup.add(sigLight);

    // 5. GALLERY DECK + CORBELS + GLASS LANTERN ROOM + FRESNEL PRISM
    for (let c = 0; c < 18; c++) {
      const ang = (c / 18) * Math.PI * 2;
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 1.4), extMasonryMat);
      corbel.position.set(Math.cos(ang) * 6.4, 43.8, Math.sin(ang) * 6.4);
      corbel.rotation.y = -ang + Math.PI / 2;
      this.lighthouseGroup.add(corbel);
    }

    const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 6.4, 1.1, 28), extMasonryMat);
    galleryDeck.position.y = 44.8;
    galleryDeck.castShadow = true;
    galleryDeck.receiveShadow = true;
    this.lighthouseGroup.add(galleryDeck);

    // Perimeter balustrade rail
    const railRing = new THREE.Mesh(new THREE.TorusGeometry(7.35, 0.08, 8, 32), ironMat);
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = 46.8;
    this.lighthouseGroup.add(railRing);
    for (let p = 0; p < 24; p++) {
      const a = (p / 24) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), ironMat);
      post.position.set(Math.cos(a) * 7.35, 46.05, Math.sin(a) * 7.35);
      this.lighthouseGroup.add(post);
    }

    // Multi-pane iron-astragal lantern house (y: 45.2..52.8)
    const glassPane = new THREE.Mesh(
      new THREE.CylinderGeometry(5.0, 5.0, 7.2, 24, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: 0xffe8b0,
        emissive: new THREE.Color(0xffaa38),
        emissiveIntensity: 0.42,
        transparent: true,
        opacity: 0.22,
        roughness: 0.14,
        side: THREE.DoubleSide
      })
    );
    glassPane.position.y = 49.0;
    this.lighthouseGroup.add(glassPane);

    for (let m = 0; m < 12; m++) {
      const a = (m / 12) * Math.PI * 2;
      const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7.2, 6), ironMat);
      mullion.position.set(Math.cos(a) * 5.05, 49.0, Math.sin(a) * 5.05);
      this.lighthouseGroup.add(mullion);
    }

    const domeRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.8, 24), ironMat);
    domeRoof.position.y = 54.4;
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 2.8, 8), brassMat);
    finial.position.y = 57.5;
    this.lighthouseGroup.add(domeRoof, finial);

    // ── ROTATING FRESNEL LENS DRUM + VOLUMETRIC BEAM (y = 50.8)
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 50.8, 0);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.4, 16, 1, true), brassMat);
    this.beaconGroup.add(drum);
    const lensRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 10, 24), brassMat);
    lensRing1.position.z = 1.35;
    const lensCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff5d4, fog: false })
    );
    this.beaconGroup.add(lensRing1, lensCore);

    const lanternWarmGlow = new THREE.PointLight(0xffdc8e, 14.0, 95, 1.2);
    this.beaconGroup.add(lanternWarmGlow);

    this.beaconSpot = new THREE.SpotLight(0xffe5a3, 42.0, 620, Math.PI / 7, 0.55, 1.0);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, -18, 220);
    this.beaconGroup.add(spotTarget);
    this.beaconSpot.target = spotTarget;
    this.beaconGroup.add(this.beaconSpot);

    // Soft-edged dual opposing truncated volumetric shafts flaring cleanly OUTWARD from Fresnel bullseyes
    const beamGeo1 = new THREE.CylinderGeometry(1.3, 38.0, 340, 36, 1, true);
    beamGeo1.rotateX(-Math.PI / 2); // apex (r=1.3, uv.y=1) at -170 -> translate +171.2 places apex right at lens
    beamGeo1.translate(0, 0, 171.2);
    const beamGeo2 = new THREE.CylinderGeometry(1.3, 34.0, 320, 36, 1, true);
    beamGeo2.rotateX(Math.PI / 2); // apex at +160 -> translate -161.2 places apex at opposite lens
    beamGeo2.translate(0, 0, -161.2);

    this.beaconBeamMat = createVolumetricBeamMaterial();
    this.beaconBeamMat.uniforms.uIntensity.value = 0.65;
    const beamMesh1 = new THREE.Mesh(beamGeo1, this.beaconBeamMat);
    const beamMesh2 = new THREE.Mesh(beamGeo2, this.beaconBeamMat);
    this.beaconGroup.add(beamMesh1, beamMesh2);

    this.lighthouseGroup.add(this.beaconGroup);

    // ── SCENE 11 & 12: ABANDONED CCTV SURVEILLANCE MONITORING STATION (FLOOR V LANTERN ROOM)
    this.cctvStation = new CCTVRoomStation(this.lighthouseGroup, { woodMat, ironMat, brassMat });

    this.worldGroup.add(this.lighthouseGroup);
  }

  /**
   * Sculpted Anatomical First-Person Hands with Coat Sleeves, Stained Gauze & Jointed Fingers
   */
  buildFirstPersonHands() {
    this.firstPersonHands = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({
      map: this.pbr.skin.map,
      normalMap: this.pbr.skin.normalMap,
      roughnessMap: this.pbr.skin.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.12
    });
    const woolMat = new THREE.MeshStandardMaterial({
      color: 0x161d26,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.06
    });
    const gauzeMat = new THREE.MeshStandardMaterial({
      map: this.pbr.gauze.map,
      normalMap: this.pbr.gauze.normalMap,
      roughnessMap: this.pbr.gauze.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.08
    });

    const createHandArm = (isLeft) => {
      const arm = new THREE.Group();
      const s = isLeft ? -1 : 1;

      // Sculpted sleeve forearm using TubeGeometry along natural arm bend
      const sleevePts = [
        new THREE.Vector3(s * 0.14, -0.14, 0.34),
        new THREE.Vector3(s * 0.08, -0.07, 0.14),
        new THREE.Vector3(s * 0.03, -0.03, 0.01)
      ];
      const sleeveCurve = new THREE.CatmullRomCurve3(sleevePts);
      const sleeve = new THREE.Mesh(new THREE.TubeGeometry(sleeveCurve, 10, 0.058, 12, false), woolMat);
      arm.add(sleeve);

      // Folded coat cuff ridge
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.045, 14), woolMat);
      cuff.rotation.x = Math.PI / 2.2;
      cuff.position.set(s * 0.03, -0.025, 0.0);
      arm.add(cuff);

      // Wrist (blood-stained wrapped gauze on injured left wrist)
      const wrist = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.044, 0.07, 14),
        isLeft ? gauzeMat : skinMat
      );
      wrist.rotation.x = Math.PI / 2.15;
      wrist.position.set(s * 0.018, -0.015, -0.048);
      arm.add(wrist);

      // Organic Rounded Palm (flattened sphere rather than sharp cube)
      const palmGeo = new THREE.SphereGeometry(0.048, 14, 12);
      palmGeo.scale(0.86, 0.36, 1.15);
      const palm = new THREE.Mesh(palmGeo, isLeft ? skinMat : skinMat);
      palm.position.set(0, -0.008, -0.108);
      arm.add(palm);

      // Opposable Two-Segment Thumb
      const thumb1 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.038, 10), skinMat);
      thumb1.position.set(s * -0.036, -0.008, -0.095);
      thumb1.rotation.set(Math.PI / 2.6, 0, s * -0.45);
      arm.add(thumb1);

      const thumb2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.03, 10), skinMat);
      thumb2.position.set(s * -0.048, -0.006, -0.122);
      thumb2.rotation.set(Math.PI / 2.2, 0, s * -0.2);
      arm.add(thumb2);

      // 4 Jointed Tapered Fingers (proximal + curved distal tip)
      const fingerSpecs = [
        { xOff: -0.028, len: 0.056, r: 0.0095 },
        { xOff: -0.009, len: 0.064, r: 0.010 },
        { xOff:  0.011, len: 0.058, r: 0.0095 },
        { xOff:  0.029, len: 0.046, r: 0.008 }
      ];
      fingerSpecs.forEach(({ xOff, len, r }) => {
        const fx = s * -xOff;
        const prox = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, len * 0.56, 8), skinMat);
        prox.rotation.x = Math.PI / 2.35;
        prox.position.set(fx, -0.008, -0.165);
        arm.add(prox);

        const dist = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.85, len * 0.48, 8), skinMat);
        dist.rotation.x = Math.PI / 1.75; // natural gentle finger curl
        dist.position.set(fx, -0.018, -0.194);
        arm.add(dist);
      });

      return arm;
    };

    this.armLeft = createHandArm(true);
    this.armRight = createHandArm(false);

    this.armLeft.position.set(-0.28, -0.36, -0.44);
    this.armRight.position.set(0.28, -0.36, -0.44);
    this.firstPersonHands.add(this.armLeft, this.armRight);

    // Subtle cool moonlight fill attached to hand rig
    const handFill = new THREE.PointLight(0x88b0d8, 0.55, 1.8);
    handFill.position.set(0, 0.15, -0.25);
    this.firstPersonHands.add(handFill);

    this.camera.add(this.firstPersonHands);
    this.scene.add(this.camera);
  }

  buildAtmosphere() {
    // 1. Velocity-Stretched Slanted Rain Streaks (adaptive density on mobile GPUs)
    const rainCount = this.isMobileDevice ? 750 : 1500;
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 180 + 28;
      const ry = Math.random() * 95;
      const rz = (Math.random() - 0.5) * 180;
      const idx = i * 6;
      rainPos[idx] = rx;
      rainPos[idx + 1] = ry;
      rainPos[idx + 2] = rz;
      rainPos[idx + 3] = rx - 0.28; // wind-blown rain streak
      rainPos[idx + 4] = ry - 1.55;
      rainPos[idx + 5] = rz - 0.14;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x8fb4d4,
      transparent: true,
      opacity: 0.22
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.worldGroup.add(this.rainLines);

    // 2. Soft Translucent Mist Billboards drifting around cove, creature & cliff base
    const mistCoords = [
      [-10.5, 22.0, 14],
      [-7.5, 20.5, 11],
      [-13.0, 24.0, 16],
      [-18.0, -35.0, 32],
      [28.0, -2.0, 22],
      [54.0, -8.0, 26],
      [42.0, 10.0, 24]
    ];
    mistCoords.forEach(([mx, mz, scale]) => {
      const spMat = new THREE.SpriteMaterial({
        map: this.pbr.mist,
        color: 0x7692b0,
        transparent: true,
        opacity: 0.26,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(spMat);
      sprite.position.set(mx, Math.max(0.5, getIslandElevation(mx, mz)) + scale * 0.22, mz);
      sprite.scale.set(scale * 1.4, scale * 0.65, 1);
      this.worldGroup.add(sprite);
      this.mistSprites.push({ sprite, baseX: mx, speed: 0.35 + Math.random() * 0.3 });
    });

    // 3. Monochromatic / Muted Grey-Green Webpage Fragment Shards for Scene 12 Void
    const createFragTex = (idx) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 192;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(10, 16, 22, 0.72)';
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = 'rgba(120, 145, 160, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 252, 188);
      ctx.fillStyle = 'rgba(130, 155, 165, 0.2)';
      ctx.fillRect(10, 10, 236, 22);
      ctx.fillStyle = 'rgba(155, 180, 190, 0.55)';
      ctx.font = '14px "JetBrains Mono", monospace';
      const snippets = [
        '404 // NOT FOUND',
        '<div>LOCATION: NULL</div>',
        'ERR_CONNECTION_VOID',
        'SIGNAL: UNREACHABLE',
        'PAGE_NEVER_EXISTED'
      ];
      ctx.fillText(snippets[idx % snippets.length], 16, 26);
      ctx.strokeStyle = 'rgba(100, 125, 138, 0.28)';
      ctx.strokeRect(14, 46, 105, 85);
      ctx.fillRect(132, 48, 106, 10);
      ctx.fillRect(132, 68, 86, 10);
      ctx.fillRect(132, 88, 96, 10);
      return new THREE.CanvasTexture(c);
    };

    const sharedTextures = [0, 1, 2, 3, 4].map(createFragTex);
    for (let f = 0; f < 46; f++) {
      const fMat = new THREE.MeshBasicMaterial({
        map: sharedTextures[f % sharedTextures.length],
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        fog: false,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6 + Math.random() * 2.4, 1.8 + Math.random() * 1.6), fMat);
      mesh.position.set(
        LH_X + (Math.random() - 0.5) * 60,
        LH_Y + 46 + (Math.random() - 0.5) * 42,
        LH_Z + (Math.random() - 0.5) * 60
      );
      mesh.rotation.set(Math.random() * 0.5, Math.random() * Math.PI, Math.random() * 0.4);
      this.scene.add(mesh);
      this.voidFragments.push({
        mesh,
        rotSpeed: new THREE.Vector3((Math.random() - 0.5) * 0.008, (Math.random() - 0.5) * 0.012, 0),
        floatSpeed: 0.25 + Math.random() * 0.45
      });
    }
  }

  setupPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.24, // restrained optical halation strictly on lantern bulb, red eyes & CRT emissives
      0.45,
      0.94  // high luminosity threshold so rocks, wet sand, ocean & walls never glow like chrome
    );
    this.composer.addPass(this.bloomPass);

    this.horrorPass = new ShaderPass(CinematicHorrorShader);
    this.composer.addPass(this.horrorPass);

    this.composer.addPass(new OutputPass());
  }

  // ── DYNAMIC CONSOLE TEXTURE DRAWERS ──────────────────────

  drawOscilloscopeWave(time) {
    if (!this.oscCtx) return;
    const ctx = this.oscCtx;
    ctx.fillStyle = '#020e06';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(40, 120, 60, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(0, i); ctx.lineTo(256, i);
      ctx.moveTo(i, 0); ctx.lineTo(i, 256);
      ctx.stroke();
    }

    ctx.strokeStyle = '#55ff99';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = '#44ff88';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    for (let x = 0; x < 256; x += 2) {
      const wave = Math.sin(x * 0.09 + time * 7.5) * (24 + Math.sin(time * 3.1) * 18);
      const jitter = (Math.sin(x * 0.45 - time * 19.0) * 6);
      const y = 128 + wave + jitter;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (this.oscTexture) this.oscTexture.needsUpdate = true;
  }

  drawRadioDial(freq, statusLabel) {
    if (!this.radioDialCtx) return;
    const ctx = this.radioDialCtx;
    ctx.fillStyle = '#181209';
    ctx.fillRect(0, 0, 512, 192);

    // Warm backlit amber glass frame
    ctx.strokeStyle = '#8f6930';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 500, 180);

    // Frequency ticks 404.0 -> 405.0
    ctx.strokeStyle = '#b88f4c';
    ctx.lineWidth = 2;
    ctx.font = '18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d4aa62';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 10; i++) {
      const tx = 46 + i * 42;
      const major = i % 2 === 0;
      ctx.beginPath();
      ctx.moveTo(tx, 74);
      ctx.lineTo(tx, major ? 105 : 90);
      ctx.stroke();
      if (major) {
        const tickLabel = i === 10 ? '405.0' : `404.${i}`;
        ctx.fillText(tickLabel, tx, 126);
      }
    }

    // Active red tuning needle
    const needleNorm = Math.max(0, Math.min(1, freq - 404.0));
    const nx = 46 + needleNorm * 420;
    ctx.strokeStyle = '#ff3838';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(nx, 35);
    ctx.lineTo(nx, 118);
    ctx.stroke();

    ctx.fillStyle = '#ffcb77';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(`${freq.toFixed(1)} MHz · ${statusLabel}`, 256, 162);

    if (this.radioDialTexture) this.radioDialTexture.needsUpdate = true;
  }

  drawTerminalText(lines) {
    if (this.cctvStation) {
      this.cctvStation.setCustomHeroLines(lines);
    }
    if (!this.terminalCtx) return;
    const ctx = this.terminalCtx;
    ctx.fillStyle = '#030d09';
    ctx.fillRect(0, 0, 512, 384);

    // Muted phosphor green-grey raster scanlines
    ctx.fillStyle = 'rgba(20, 48, 36, 0.35)';
    for (let y = 0; y < 384; y += 4) ctx.fillRect(0, y, 512, 2);

    ctx.font = '20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#8bb59e';
    ctx.shadowColor = '#66b08a';
    ctx.shadowBlur = 7;

    const list = Array.isArray(lines) ? lines : [lines];
    list.forEach((line, idx) => {
      ctx.fillText(line, 26, 48 + idx * 34);
    });
    ctx.shadowBlur = 0;

    if (this.terminalTexture) this.terminalTexture.needsUpdate = true;
  }

  // ── NARRATIVE TIMELINE & CAMERA CHOREOGRAPHY ─────────────

  setSubtitles(eyebrow, text) {
    if (!this.subtitlesEl) return;
    this.subtitlesEl.style.transition = '';
    this.subtitlesEl.innerHTML = `
      <span class="subtitle-eyebrow">${eyebrow}</span>
      <p class="subtitle-text">${text}</p>
    `;
    this.subtitlesEl.classList.remove('is-active');
    void this.subtitlesEl.offsetWidth;
    this.subtitlesEl.classList.add('is-active');
  }

  updateCinematicTimeline(dt) {
    if (this.isPortraitBlocked) {
      return;
    }

    // Pause horror story completely behind the arrival screen until visitor chooses ENTER THE LIGHTHOUSE
    if (!this.hasEnteredLighthouse) {
      const tIdle = this.clock.elapsedTime;
      const gY = getIslandElevation(0, 16.0);
      this.camera.position.set(Math.sin(tIdle * 0.18) * 0.45, gY + 1.85, 16.0);
      this.camera.lookAt(18 + Math.sin(tIdle * 0.12) * 4.0, 6.5, -140.0);
      return;
    }

    // Pause timeline clock on the 3.0s timed [ SPACE ] escape prompt, or run the caught jump-scare sequence
    if (this.escapeState === 'awaiting_input') {
      const elapsedMs = performance.now() - this.escapeStartClock;
      const remainingFrac = Math.max(0, Math.min(1, 1 - elapsedMs / ESCAPE_DURATION_MS));
      if (this.escapeTimerFill) {
        this.escapeTimerFill.style.transform = `scaleX(${remainingFrac})`;
      }
      if (elapsedMs >= ESCAPE_DURATION_MS) {
        this.triggerEscapeFailure();
        return;
      }
      this.handleSequentialSceneBeats(4, 0.78);
      this.updateCameraAndCharacter(4, 0.78, dt);
      return;
    }

    if (this.escapeState === 'caught') {
      this.updateCaughtSequence(dt);
      return;
    }

    this.elapsedTime += dt;
    const t = this.elapsedTime;

    // 12-Scene Duration Table (Total 145s full automated loop, extended Floor V CCTV Escape Room window)
    const boundaries = [10, 19, 28, 38, 50, 61, 71, 83, 93, 106, 122, 145];
    let sceneIdx = 1;
    let sceneStart = 0;
    let sceneEnd = boundaries[0];

    for (let i = 0; i < boundaries.length; i++) {
      if (t < boundaries[i]) {
        sceneIdx = i + 1;
        sceneStart = i === 0 ? 0 : boundaries[i - 1];
        sceneEnd = boundaries[i];
        break;
      }
      if (i === boundaries.length - 1) {
        // Loop cleanly back to Scene 1
        this.elapsedTime = 0;
        this.resetWorldState();
        this.currentSceneIndex = 1;
        this.onSceneTransition(1);
        return;
      }
    }

    const progress = Math.max(0, Math.min(1, (t - sceneStart) / (sceneEnd - sceneStart)));

    if (sceneIdx !== this.currentSceneIndex) {
      this.currentSceneIndex = sceneIdx;
      this.onSceneTransition(sceneIdx);
    }

    this.handleSequentialSceneBeats(sceneIdx, progress);
    this.updateCameraAndCharacter(sceneIdx, progress, dt);
  }

  beginEscapeCountdown() {
    if (this.escapeState !== 'idle') return;
    this.escapeState = 'awaiting_input';
    this.escapeStartClock = performance.now();

    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    if (this.subtitlesEl) {
      this.subtitlesEl.style.transition = 'opacity 0.14s ease';
      this.subtitlesEl.classList.remove('is-active');
    }
    if (this.escapeTimerFill) {
      this.escapeTimerFill.style.transform = 'scaleX(1)';
    }
    if (this.escapePromptOverlay) {
      this.escapePromptOverlay.classList.add('is-active');
      this.escapePromptOverlay.setAttribute('aria-hidden', 'false');
    }
  }

  triggerEscapeSuccess() {
    if (this.escapeState !== 'awaiting_input') return;
    this.escapeState = 'escaped';

    if (this.escapePromptOverlay) {
      this.escapePromptOverlay.classList.remove('is-active');
      this.escapePromptOverlay.setAttribute('aria-hidden', 'true');
    }

    // Disarm countdown and sprint immediately into Scene 05 toward the lighthouse
    this.elapsedTime = 38.01;
    this.currentSceneIndex = 5;
    this.onSceneTransition(5);
    window.HorrorAudio?.playInjuredFootstep('gravel');
  }

  triggerEscapeFailure() {
    if (this.escapeState !== 'awaiting_input') return;
    this.escapeState = 'caught';
    this.caughtTimer = 0;
    this.gameOverShown = false;

    if (this.escapePromptOverlay) {
      this.escapePromptOverlay.classList.remove('is-active');
      this.escapePromptOverlay.setAttribute('aria-hidden', 'true');
    }
    if (this.subtitlesEl) {
      this.subtitlesEl.style.transition = 'opacity 0.14s ease';
      this.subtitlesEl.classList.remove('is-active');
    }

    window.HorrorAudio?.playCreatureCatchImpact();
  }

  updateCaughtSequence(dt) {
    this.caughtTimer += dt;
    const ct = this.caughtTimer;

    const baseY = getIslandElevation(ENCOUNTER_X, ENCOUNTER_Z) + 1.72;
    this.camera.position.set(ENCOUNTER_X, baseY, ENCOUNTER_Z);

    const yawLighthouse = Math.atan2(DIR_TO_LH_X, DIR_TO_LH_Z);
    const whipFrac = smoothstep(0.0, 0.36, ct);
    const yaw = yawLighthouse - whipFrac * Math.PI;

    const tremorStrength = smoothstep(0.16, 0.72, ct);
    const shakeX = (Math.random() - 0.5) * 0.12 * tremorStrength;
    const shakeY = (Math.random() - 0.5) * 0.12 * tremorStrength;

    if (this.creatureGroup) {
      const surge = smoothstep(0.06, 0.44, ct);
      const dist = THREE.MathUtils.lerp(3.8, 0.85, surge);
      const cx = ENCOUNTER_X - DIR_TO_LH_X * dist;
      const cz = ENCOUNTER_Z - DIR_TO_LH_Z * dist;
      const groundAtDist = getIslandElevation(cx, cz) + 0.12;
      // Align red eyes (local y = 3.52) just above camera lens eye height as it fills frame
      const cy = THREE.MathUtils.lerp(groundAtDist, baseY - 3.44, smoothstep(0.22, 0.44, ct));
      this.creatureGroup.position.set(cx, cy, cz);
      this.creatureGroup.lookAt(ENCOUNTER_X, cy, ENCOUNTER_Z);
      if (this.creatureEyes[2]) {
        this.creatureEyes[2].intensity = THREE.MathUtils.lerp(2.6, 6.2, surge);
      }
    }

    const lookDist = 4.0;
    const lookY = THREE.MathUtils.lerp(baseY + 0.9, baseY + 0.05, whipFrac);
    this.camera.lookAt(
      ENCOUNTER_X + Math.sin(yaw) * lookDist + shakeX,
      lookY + shakeY,
      ENCOUNTER_Z + Math.cos(yaw) * lookDist
    );
    this.camera.rotation.z += Math.sin(ct * 28.0) * 0.08 * tremorStrength;

    const targetFov = THREE.MathUtils.lerp(54, 66, smoothstep(0.12, 0.44, ct));
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 10));
    this.camera.updateProjectionMatrix();

    if (ct >= 0.22 && ct < 0.85) {
      this.shaderUniforms.uGlitch.value = 0.92;
      if (this.glitchOverlay) this.glitchOverlay.classList.add('is-active');
    } else {
      this.shaderUniforms.uGlitch.value = 0;
      if (this.glitchOverlay) this.glitchOverlay.classList.remove('is-active');
    }

    if (this.blackoutOverlay) {
      this.blackoutOverlay.style.opacity = `${smoothstep(0.74, 1.12, ct)}`;
    }

    if (ct >= 1.32 && !this.gameOverShown) {
      this.gameOverShown = true;
      if (this.gameOverOverlay) {
        this.gameOverOverlay.classList.add('is-active');
        this.gameOverOverlay.setAttribute('aria-hidden', 'false');
      }
    }
  }

  restartExperience() {
    this.resetWorldState();
    this.elapsedTime = 0;
    this.currentSceneIndex = 1;
    this.onSceneTransition(1);
    if (this.restartFilmBtn && typeof this.restartFilmBtn.blur === 'function') {
      this.restartFilmBtn.blur();
    }
  }

  onSceneTransition(idx) {
    switch (idx) {
      case 1:
        this.setSubtitles('YOU WAKE UP...', 'Cold salt water laps at your boots. The storm sky spins above.');
        window.HorrorAudio?.setEnvironmentMix('exterior');
        window.HorrorAudio?.setCadence('normal');
        break;
      case 2:
        this.setSubtitles('...TO AN ENDLESS OCEAN.', 'Beyond the jagged shoals, dark galleons drift without wind.');
        window.HorrorAudio?.playGhostShipHorn();
        break;
      case 3:
        this.setSubtitles('YOU SHOULD NOT HAVE COME HERE.', 'The words are carved fresh into the wet basalt.');
        break;
      case 4:
        this.setSubtitles("BUT IT'S NOT ALONE...", 'Something tall watches from the coastal mist.');
        this.jumpScareTriggered = false;
        break;
      case 5:
        this.setSubtitles('AND THEN... YOU SEE IT.', 'A sweeping light atop the cliff headland. You run.');
        window.HorrorAudio?.setCadence('injured_run');
        this.isLimping = true;
        break;
      case 6:
        this.setSubtitles('THE LIGHTHOUSE AWAITS...', '"STILL HERE? ... IT KNOWS YOU ARE HERE."');
        this.isLimping = false;
        window.HorrorAudio?.setCadence('normal');
        window.HorrorAudio?.playDoorCreak();
        break;
      case 7:
        this.setSubtitles('...AND THE TRUTH LIES WITHIN.', '"SOME THINGS SHOULD REMAIN LOST."');
        window.HorrorAudio?.setEnvironmentMix('interior');
        window.HorrorAudio?.playWaterDrip();
        break;
      case 8:
        this.setSubtitles('FLOOR II · THE STAIRCASE', '"THE STAIRS WERE SHORTER BEFORE."');
        this.isLimping = true;
        break;
      case 9:
        this.setSubtitles('FLOOR III · THE WINDOWS', '"THOSE SHIPS NEVER REACHED THE SHORE."');
        this.isLimping = false;
        window.HorrorAudio?.playGhostShipHorn();
        break;
      case 10:
        this.lastRadioBeat = -1;
        window.HorrorAudio?.setEnvironmentMix('signal');
        break;
      case 11:
        this.lastTerminalBeat = -1;
        this.exitSignalTriggered = false;
        this.cctvStation?.setHeroExitState(0);
        window.HorrorAudio?.setEnvironmentMix('cctv');
        this.setSubtitles('FLOOR V · LANTERN & CCTV CONTROL', 'Dead CRT monitors hum dimly beneath the rotating Fresnel lens.');
        break;
      case 12:
        window.HorrorAudio?.setEnvironmentMix('void');
        this.startVoidDissolution();
        this.setSubtitles('ERROR 404', '"YOU WERE NEVER MEANT TO EXIST HERE."');
        break;
    }
  }

  handleSequentialSceneBeats(idx, p) {
    // Scene 10: Complete 6-Transmission Sequence across 404.1 -> 404.9 MHz
    if (idx === 10) {
      const broadcasts = [
        { p: 0.00, freq: 404.1, line: 'Can anyone hear me?', whisper: false },
        { p: 0.17, freq: 404.2, line: 'The light is not for ships.', whisper: false },
        { p: 0.34, freq: 404.4, line: "You weren't supposed to come this far.", whisper: false },
        { p: 0.51, freq: 404.5, line: "I think the lighthouse is the thing we're looking for.", whisper: false },
        { p: 0.68, freq: 404.7, line: "This station doesn't exist.", whisper: false },
        { p: 0.84, freq: 404.9, line: 'The ocean is not outside.', whisper: true }
      ];
      let beat = 0;
      for (let i = 0; i < broadcasts.length; i++) {
        if (p >= broadcasts[i].p) beat = i;
      }
      if (beat !== this.lastRadioBeat) {
        this.lastRadioBeat = beat;
        const b = broadcasts[beat];
        this.drawRadioDial(b.freq, b.whisper ? 'ANOMALY' : 'CARRIER LOCK');
        this.setSubtitles(`FLOOR IV · ${b.freq.toFixed(1)} MHz`, `"${b.line}"`);
        window.HorrorAudio?.playRadioVoiceTransmission(b.line, b.whisper);
      }
    }

    // Scene 11: Floor V Abandoned CCTV Room & Monitor 09 Exit Unlock Sequence
    if (idx === 11) {
      let beat = 0;
      if (p >= 0.56) beat = 2;
      else if (p >= 0.40) beat = 1;

      if (beat !== this.lastTerminalBeat) {
        this.lastTerminalBeat = beat;
        this.cctvStation?.setHeroExitState(beat);
        if (beat === 1 && !this.exitSignalTriggered) {
          this.exitSignalTriggered = true;
          window.HorrorAudio?.playExitSignalChime();
          if (this.subtitlesEl) {
            this.subtitlesEl.style.transition = 'opacity 0.28s ease';
            this.subtitlesEl.classList.remove('is-active');
          }
        } else if (beat === 2 && this.subtitlesEl) {
          this.subtitlesEl.style.transition = 'opacity 0.28s ease';
          this.subtitlesEl.classList.remove('is-active');
        }
      }
    }
  }

  updateCameraAndCharacter(idx, p, dt) {
    const ease = smoothstep(0, 1, p);
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    let targetFov = 50;

    // Asymmetric injured limp cadence
    let limpBob = 0;
    let limpRoll = 0;
    if (this.isLimping) {
      this.limpCycle += dt * 5.6;
      const s = Math.sin(this.limpCycle);
      // Heavy favor on injured leg -> sharp downward dip every second half-cycle
      limpBob = Math.pow(Math.max(0, s), 1.6) * 0.16;
      limpRoll = s * 0.04;
      if (s > 0.92 && Math.sin(this.limpCycle - dt * 5.6) <= 0.92) {
        window.HorrorAudio?.playInjuredFootstep(idx >= 7 ? 'wood' : 'gravel');
      }
    }

    switch (idx) {
      case 1: {
        // Wake up on wet landing cove -> raise upright
        const gY = getIslandElevation(0, 16.0);
        const rise = smoothstep(0.32, 0.95, p);
        pos.set(0, THREE.MathUtils.lerp(gY + 0.42, gY + 1.72, rise), 16.0);

        // Eyelid shutters double-blink -> wide open
        if (this.eyelidTop && this.eyelidBottom) {
          let openFrac = smoothstep(0.06, 0.25, p);
          if (p > 0.26 && p < 0.36) {
            openFrac *= 1.0 - Math.sin(((p - 0.26) / 0.1) * Math.PI) * 0.65;
          } else if (p >= 0.36) {
            openFrac = smoothstep(0.36, 0.55, p);
          }
          this.eyelidTop.style.transform = `translateY(${-openFrac * 100}%)`;
          this.eyelidBottom.style.transform = `translateY(${openFrac * 100}%)`;
        }

        const lY = THREE.MathUtils.lerp(42.0, 2.2, ease);
        const lZ = THREE.MathUtils.lerp(-40.0, -140.0, ease);
        look.set(-2.0, lY, lZ);

        // Left arm trembles up into moon silhouette, then lowers as victim stands
        if (this.armLeft && this.armRight) {
          const raise = Math.sin(Math.min(1, p * 1.4) * Math.PI);
          this.armLeft.position.set(-0.22, -0.34 + raise * 0.22, -0.4);
          this.armLeft.rotation.set(-0.45 + raise * 0.35, 0.18, -0.14);
          this.armRight.position.set(0.28, -0.44, -0.46);
          this.armRight.rotation.set(0, 0, 0);
        }
        break;
      }

      case 2: {
        // Survey endless waves & 4 drifting ghost galleons
        const gY = getIslandElevation(0, 16.0);
        pos.set(THREE.MathUtils.lerp(0, 1.2, ease), gY + 1.72, THREE.MathUtils.lerp(16.0, 14.0, ease));
        look.set(THREE.MathUtils.lerp(-22, 16, ease), 1.6, -180.0);
        targetFov = 54;

        if (this.armLeft && this.armRight) {
          this.armLeft.position.set(-0.29, -0.44, -0.48);
          this.armLeft.rotation.set(0, 0, 0);
          this.armRight.position.set(0.29, -0.44, -0.48);
          this.armRight.rotation.set(0, 0, 0);
        }
        break;
      }

      case 3: {
        // Approach carved inscription basalt slab at (3.55, y, 9.5)
        const startY = getIslandElevation(1.2, 14.0) + 1.72;
        const endY = getIslandElevation(2.25, 11.45) + 1.18;
        pos.set(
          THREE.MathUtils.lerp(1.2, 2.25, ease),
          THREE.MathUtils.lerp(startY, endY, ease),
          THREE.MathUtils.lerp(14.0, 11.45, ease)
        );
        const targetY = getIslandElevation(3.55, 9.5) + 0.68;
        look.set(3.32, targetY, 9.95);
        targetFov = 46;

        // Bandaged left hand slowly reaches out next to inscription
        if (this.armLeft && this.armRight) {
          this.armLeft.position.set(-0.14, THREE.MathUtils.lerp(-0.4, -0.19, ease), THREE.MathUtils.lerp(-0.48, -0.35, ease));
          this.armLeft.rotation.set(-0.22, 0.3, -0.1);
        }
        break;
      }

      case 4: {
        // Encounter tall creature opposite lighthouse, lunge scare, then immediate 180° whip turn onto lighthouse
        const baseY = getIslandElevation(ENCOUNTER_X, ENCOUNTER_Z) + 1.72;
        const chestPulse = this.escapeState === 'awaiting_input' ? Math.sin(performance.now() * 0.011) * 0.025 : 0;
        pos.set(ENCOUNTER_X, baseY + chestPulse, ENCOUNTER_Z);

        const cGround = getIslandElevation(CREATURE_SPAWN_X, CREATURE_SPAWN_Z);
        const yawStart = Math.atan2(3.32 - ENCOUNTER_X, 9.95 - ENCOUNTER_Z);
        const yawCreature = Math.atan2(-DIR_TO_LH_X, -DIR_TO_LH_Z);
        let deltaToCreature = yawCreature - yawStart;
        while (deltaToCreature > Math.PI) deltaToCreature -= Math.PI * 2;
        while (deltaToCreature < -Math.PI) deltaToCreature += Math.PI * 2;

        if (p < 0.62) {
          const noticeFrac = smoothstep(0.0, 0.16, p);
          const yaw = yawStart + deltaToCreature * noticeFrac;
          const dist = THREE.MathUtils.lerp(3.5, 11.8, noticeFrac);
          const lookY = THREE.MathUtils.lerp(baseY - 0.5, cGround + 2.55, noticeFrac);
          look.set(ENCOUNTER_X + Math.sin(yaw) * dist, lookY, ENCOUNTER_Z + Math.cos(yaw) * dist);
          targetFov = THREE.MathUtils.lerp(46, 42, smoothstep(0.16, 0.48, p));

          if (this.creatureGroup) {
            if (p > 0.48 && !this.jumpScareTriggered) {
              this.jumpScareTriggered = true;
              window.HorrorAudio?.playCreatureJumpScare();
            }
            if (p > 0.48) {
              const lunge = smoothstep(0.48, 0.62, p);
              const lungeX = ENCOUNTER_X - DIR_TO_LH_X * 3.8;
              const lungeZ = ENCOUNTER_Z - DIR_TO_LH_Z * 3.8;
              const lungeY = getIslandElevation(lungeX, lungeZ) + 0.12;
              this.creatureGroup.position.lerpVectors(
                new THREE.Vector3(CREATURE_SPAWN_X, cGround + 0.12, CREATURE_SPAWN_Z),
                new THREE.Vector3(lungeX, lungeY, lungeZ),
                lunge
              );
              this.creatureGroup.lookAt(ENCOUNTER_X, this.creatureGroup.position.y, ENCOUNTER_Z);
              this.shaderUniforms.uGlitch.value = Math.sin(lunge * Math.PI) * 0.42;
              targetFov = 55;
            } else {
              this.creatureGroup.position.set(CREATURE_SPAWN_X, cGround + 0.12, CREATURE_SPAWN_Z);
              this.creatureGroup.lookAt(ENCOUNTER_X, cGround + 0.12, ENCOUNTER_Z);
              this.shaderUniforms.uGlitch.value = 0;
            }
          }
        } else {
          // Immediate 180-degree panic turn onto the lighthouse up the headland
          this.shaderUniforms.uGlitch.value = 0;
          const turn180 = smoothstep(0.62, 0.78, p);
          const yaw = yawCreature + turn180 * Math.PI;
          const lookDist = THREE.MathUtils.lerp(11.8, _toLhLen, turn180);
          const lookY = THREE.MathUtils.lerp(cGround + 2.55, LH_Y + 24.0, turn180);
          look.set(ENCOUNTER_X + Math.sin(yaw) * lookDist, lookY, ENCOUNTER_Z + Math.cos(yaw) * lookDist);
          targetFov = this.escapeState === 'awaiting_input'
            ? 54 + Math.sin(performance.now() * 0.008) * 1.1
            : 54;

          if (this.armLeft && this.armRight) {
            const raise = smoothstep(0.62, 0.78, p);
            this.armLeft.position.set(-0.24, -0.38 + raise * 0.08, -0.44);
            this.armLeft.rotation.set(-0.28 * raise, 0.14, -0.08);
            this.armRight.position.set(0.26, -0.4 + raise * 0.08, -0.45);
            this.armRight.rotation.set(-0.24 * raise, -0.1, 0.06);
          }

          if (p >= 0.78 && this.escapeState === 'idle') {
            this.beginEscapeCountdown();
          }
        }
        break;
      }

      case 5: {
        // Injured limping run along ridge trail up to lighthouse plateau while creature remains behind in fog
        this.shaderUniforms.uGlitch.value = 0;
        const { x, z } = sampleTrailXZ(ease * 0.94);
        const gY = getIslandElevation(x, z);
        pos.set(x, gY + 1.72 - limpBob, z);

        if (this.creatureGroup) {
          const chaseT = Math.max(0, ease * 0.35 - 0.06);
          const cPt = sampleTrailXZ(chaseT);
          const cY = getIslandElevation(cPt.x - DIR_TO_LH_X * 5.0, cPt.z - DIR_TO_LH_Z * 5.0) + 0.12;
          this.creatureGroup.position.set(cPt.x - DIR_TO_LH_X * 5.0, cY, cPt.z - DIR_TO_LH_Z * 5.0);
          this.creatureGroup.lookAt(x, cY, z);
        }

        // Seamless continuity from 180-deg lighthouse frame down toward arched doorway
        const lookTargetY = THREE.MathUtils.lerp(LH_Y + 24.0, LH_Y + 4.8, ease * ease);
        look.set(LH_X, lookTargetY, LH_Z + 8.0);
        targetFov = 54;

        if (this.armLeft && this.armRight) {
          const swing = Math.sin(this.limpCycle) * 0.085;
          this.armLeft.position.set(-0.22, -0.3 + swing, -0.42);
          this.armLeft.rotation.set(-0.25, 0.15, 0);
          this.armRight.position.set(0.24, -0.34 - swing, -0.44);
          this.armRight.rotation.set(-0.15, -0.1, 0);
        }
        break;
      }

      case 6: {
        // Outside Entrance Portal: wide shot of left pier ("STILL HERE?"), wooden door, wall lantern
        const stopStart = sampleTrailXZ(0.94);
        const cx = THREE.MathUtils.lerp(stopStart.x, LH_X - 0.55, ease);
        const cz = THREE.MathUtils.lerp(LH_Z + 14.8, LH_Z + 11.4, ease);
        pos.set(cx, LH_Y + 2.0, cz);

        // Gaze frames carved left stone pier clearly before centering on opening oak doorway
        const lookX = THREE.MathUtils.lerp(LH_X - 2.35, LH_X - 0.15, smoothstep(0.48, 0.95, p));
        look.set(lookX, LH_Y + 2.75, LH_Z + 8.6);
        targetFov = 54;

        if (this.doorPivot) {
          this.doorPivot.rotation.y = smoothstep(0.28, 0.95, p) * (-Math.PI * 0.62);
        }
        if (this.armRight && this.armLeft) {
          const reach = smoothstep(0.2, 0.55, p);
          this.armRight.position.set(0.18, -0.32 + reach * 0.16, -0.44 + reach * 0.12);
          this.armRight.rotation.set(-0.35 * reach, -0.18 * reach, 0.1);
          this.armLeft.position.set(-0.28, -0.42, -0.48);
        }
        break;
      }

      case 7: {
        // Pass through open doorway into Vaulted Entrance Hall
        pos.set(
          LH_X,
          LH_Y + 1.85,
          THREE.MathUtils.lerp(LH_Z + 11.0, LH_Z + 2.2, ease)
        );
        // Pan from salvaged desk (-1.6, -3.2) onto unobstructed curved wall carving (4.8, 2.85, -7.2)
        look.set(
          LH_X + THREE.MathUtils.lerp(-1.4, 4.45, ease),
          LH_Y + THREE.MathUtils.lerp(1.55, 2.82, ease),
          LH_Z + THREE.MathUtils.lerp(-3.2, -7.1, ease)
        );
        targetFov = 52;

        if (this.armRight && this.armLeft) {
          this.armLeft.position.set(-0.28, -0.42, -0.48);
          this.armRight.position.set(0.28, -0.42, -0.48);
          this.armRight.rotation.set(0, 0, 0);
        }
        break;
      }

      case 8: {
        // Ascending central spiral staircase 2.5 turns (PI*0.5 -> PI*5.5) arriving cleanly on North (-Z) side!
        const theta = THREE.MathUtils.lerp(Math.PI * 0.5, Math.PI * 5.5, ease);
        const hLocal = THREE.MathUtils.lerp(2.2, 26.2, ease) - limpBob;
        const rOrbit = 2.45;
        pos.set(LH_X + Math.cos(theta) * rOrbit, LH_Y + hLocal, LH_Z + Math.sin(theta) * rOrbit);

        const lookTheta = theta + 0.72;
        const stairLook = new THREE.Vector3(
          LH_X + Math.cos(lookTheta) * 2.4,
          LH_Y + hLocal + 2.8,
          LH_Z + Math.sin(lookTheta) * 2.4
        );
        const carvingGlance = Math.sin(smoothstep(0.28, 0.6, ease) * Math.PI);
        const wallTarget = new THREE.Vector3(LH_X - 8.15, LH_Y + 13.0, LH_Z);
        look.lerpVectors(stairLook, wallTarget, carvingGlance * 0.88);
        targetFov = 52;
        break;
      }

      case 9: {
        // Floor III Window Gallery: starts past newel column (LH_Z - 2.45) with unobstructed right stone wall -> mullions -> Ghost Ship!
        pos.set(
          LH_X,
          LH_Y + 26.8,
          THREE.MathUtils.lerp(LH_Z - 2.45, LH_Z - 5.2, ease)
        );
        // Frame right masonry pier blood carving cleanly before panning left out window onto crippled ghost galleon (66, 4, -56)
        const panShip = smoothstep(0.28, 0.85, p);
        look.set(
          LH_X + THREE.MathUtils.lerp(3.6, 0.5, panShip),
          THREE.MathUtils.lerp(LH_Y + 27.7, 7.0, panShip),
          THREE.MathUtils.lerp(LH_Z - 5.65, -56.0, panShip)
        );
        targetFov = 50;
        break;
      }

      case 10: {
        // Floor IV Signal Room: directly facing radio rack unobstructed on North (-Z) side
        pos.set(
          LH_X,
          LH_Y + 33.8,
          THREE.MathUtils.lerp(LH_Z - 1.15, LH_Z - 1.75, ease)
        );
        look.set(
          LH_X + Math.sin(p * Math.PI * 2) * 0.35,
          LH_Y + 33.55,
          LH_Z - 3.6
        );
        targetFov = 44;
        break;
      }

      case 11: {
        // Floor V Lantern Dome & Abandoned CCTV Control Room framing both Monitor wall and desk keyboard ESCAPE key
        const stand = smoothstep(0, 0.30, p);
        const pushMonitor = smoothstep(0.24, 0.62, p);
        pos.set(
          LH_X,
          LH_Y + THREE.MathUtils.lerp(45.8, 47.46, stand),
          THREE.MathUtils.lerp(LH_Z + 1.85, LH_Z - 0.85, pushMonitor)
        );
        // Glance up at Fresnel prism early, sweep CRT screens, then frame Monitor 09 + physical desk keyboard below it
        const glanceLens = Math.sin(Math.min(1, p * 2.6) * Math.PI) * 3.1;
        const crtPanX = Math.sin(smoothstep(0.16, 0.42, p) * Math.PI * 1.15) * 0.75;
        const lookY = LH_Y + THREE.MathUtils.lerp(47.22, 46.84, smoothstep(0.32, 0.55, p)) + glanceLens;
        look.set(LH_X + crtPanX, lookY, LH_Z - 2.85);
        targetFov = THREE.MathUtils.lerp(56, 54, smoothstep(0.30, 0.62, p));
        this.shaderUniforms.uGlitch.value = p < 0.40 ? 0.08 : 0;
        break;
      }

      case 12: {
        // Final Void Dissolution: glide back out through dissolving tower into broken monochrome web fragments
        pos.set(
          LH_X,
          LH_Y + 47.0,
          THREE.MathUtils.lerp(LH_Z - 0.85, LH_Z + 14.0, ease)
        );
        look.set(LH_X, LH_Y + 46.9, LH_Z - 3.5);
        targetFov = THREE.MathUtils.lerp(54, 56, ease);

        this.voidProgress = p;
        this.shaderUniforms.uVoidFactor.value = smoothstep(0.05, 0.55, p);
        this.shaderUniforms.uGlitch.value = Math.max(0, Math.sin(p * Math.PI * 3.0) * (1.0 - p * 0.4) * 0.85);

        if (this.scene.fog) {
          this.scene.fog.density = THREE.MathUtils.lerp(0.0085, 0.0004, smoothstep(0, 0.4, p));
        }
        if (p > 0.2 && this.glitchOverlay) this.glitchOverlay.classList.add('is-active');
        if (p > 0.52 && this.voidEnding) this.voidEnding.classList.add('is-active');
        if (p > 0.86 && this.blackoutOverlay) {
          this.blackoutOverlay.style.opacity = `${Math.min(1.0, (p - 0.86) * 7.0)}`;
        }
        break;
      }
    }

    this.camera.position.copy(pos);
    this.camera.lookAt(look);

    if (this.isLimping) this.camera.rotation.z += limpRoll;

    if (!this.reducedMotion) {
      const breathSway = this.isLimping ? 0.032 : 0.014;
      this.camera.position.x += Math.sin(this.elapsedTime * 2.1) * breathSway;
      this.camera.position.y += Math.cos(this.elapsedTime * 1.7) * (breathSway * 0.8);
    }

    const aspectBoost = (this.isMobileDevice && this.camera.aspect > 1.85)
      ? Math.min(6.5, (this.camera.aspect - 1.85) * 12)
      : 0;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov + aspectBoost, Math.min(1, dt * 3.5));
    this.camera.updateProjectionMatrix();
  }

  startVoidDissolution() {
    this.voidDissolving = true;
    this.voidProgress = 0;
    window.HorrorAudio?.playVoidStinger();

    if (this.beaconSpot) this.beaconSpot.intensity = 0;
    if (this.beaconBeamMat) this.beaconBeamMat.uniforms.uIntensity.value = 0;

    this.drawTerminalText([
      '"YOU THOUGHT YOU WERE',
      ' LOOKING FOR A PLACE."',
      '',
      '"BUT THIS PLACE WAS NEVER THERE."',
      '',
      '"THE LIGHTHOUSE IS THE ERROR."',
      '',
      'YOU WERE NEVER MEANT TO EXIST HERE.'
    ]);
  }

  resetWorldState() {
    this.voidDissolving = false;
    this.voidProgress = 0;
    this.jumpScareTriggered = false;
    this.isLimping = false;
    this.escapeState = 'idle';
    this.escapeStartClock = 0;
    this.escapePausedRemainingMs = null;
    this.caughtTimer = 0;
    this.gameOverShown = false;
    this.exitSignalTriggered = false;
    this.lastRadioBeat = -1;
    this.lastTerminalBeat = -1;
    this.shaderUniforms.uVoidFactor.value = 0;
    this.shaderUniforms.uGlitch.value = 0;

    if (this.scene.fog) this.scene.fog.density = 0.0085;
    if (this.worldGroup) this.worldGroup.position.y = 0;
    if (this.oceanMesh) this.oceanMesh.position.y = -0.15;
    if (this.islandMesh) this.islandMesh.position.y = 0;
    if (this.beaconSpot) this.beaconSpot.intensity = 42.0;
    if (this.beaconBeamMat) this.beaconBeamMat.uniforms.uIntensity.value = 0.65;
    if (this.doorPivot) this.doorPivot.rotation.y = 0;
    if (this.creatureGroup) {
      const cy = getIslandElevation(CREATURE_SPAWN_X, CREATURE_SPAWN_Z);
      this.creatureGroup.position.set(CREATURE_SPAWN_X, cy + 0.12, CREATURE_SPAWN_Z);
      this.creatureGroup.lookAt(ENCOUNTER_X, cy + 0.12, ENCOUNTER_Z);
      if (this.creatureEyes[2]) this.creatureEyes[2].intensity = 2.6;
    }
    if (this.escapePromptOverlay) {
      this.escapePromptOverlay.classList.remove('is-active');
      this.escapePromptOverlay.setAttribute('aria-hidden', 'true');
    }
    if (this.escapeTimerFill) this.escapeTimerFill.style.transform = 'scaleX(1)';
    if (this.gameOverOverlay) {
      this.gameOverOverlay.classList.remove('is-active');
      this.gameOverOverlay.setAttribute('aria-hidden', 'true');
    }
    if (this.cctvEscapeKeyBtn) {
      this.cctvEscapeKeyBtn.hidden = true;
      this.cctvEscapeKeyBtn.tabIndex = -1;
    }
    this.escapeKeyNavigating = false;
    if (this.canvas) this.canvas.style.cursor = '';
    if (this.cctvStation) this.cctvStation.reset();
    if (this.glitchOverlay) this.glitchOverlay.classList.remove('is-active');
    if (this.voidEnding) this.voidEnding.classList.remove('is-active');
    if (this.blackoutOverlay) this.blackoutOverlay.style.opacity = '0';
    this.voidFragments.forEach(({ mesh }) => { mesh.material.opacity = 0; });
  }

  // ── MAIN ANIMATION LOOP ──────────────────────────────────

  animate() {
    requestAnimationFrame(this.animate);

    if (this.isPortraitBlocked) {
      this.clock.getDelta();
      this.updateEscapeKeyHitbox();
      if (this._initialFrameRendered) return;
    }

    const dt = this.isPortraitBlocked ? 0 : Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    this.shaderUniforms.uTime.value = t;

    // 1. Update Story Timeline
    this.updateCinematicTimeline(dt);

    // 2. Scroll GPU ocean surface normal ripples
    if (this.oceanNormals && !this.voidDissolving) {
      this.oceanNormals.offset.set((t * 0.022) % 1, (t * 0.015) % 1);
    }

    // 3. Rock Ghost Ships gently in swells (unless Scene 12 freeze)
    if (!this.voidDissolving) {
      this.ghostShips.forEach(({ mesh, baseY, phase }) => {
        mesh.position.y = baseY + Math.sin(t * 0.8 + phase) * 0.42;
        mesh.rotation.z = Math.sin(t * 0.6 + phase) * 0.032;
        mesh.rotation.x = Math.cos(t * 0.5 + phase) * 0.022;
      });
    }

    // 4. Lightning Flash Controller (only outdoors / windows)
    if (!this.voidDissolving && this.currentSceneIndex <= 9) {
      if (t > this.nextLightningTime) {
        this.lightningTimer = 0.35;
        this.nextLightningTime = t + 7.5 + Math.random() * 11.0;
        window.HorrorAudio?.playThunderCrack();
      }
      if (this.lightningTimer > 0) {
        this.lightningTimer -= dt;
        const flash = (Math.random() > 0.35 ? 1.0 : 0.25) * Math.max(0, this.lightningTimer / 0.35);
        this.shaderUniforms.uLightning.value = flash;
        if (this.lightningLight) this.lightningLight.intensity = flash * 5.0;
      } else {
        this.shaderUniforms.uLightning.value = 0;
        if (this.lightningLight) this.lightningLight.intensity = 0;
      }
    }

    // 5. Rotate Fresnel Beacon & Volumetric Shaft
    if (this.beaconGroup && !this.voidDissolving) {
      this.beaconGroup.rotation.y = t * 0.95;
    }

    // 6. Rain Streaks (hide when enclosed inside Entrance / Staircase / Signal rooms)
    if (this.rainLines) {
      const inside = [7, 8, 10, 11].includes(this.currentSceneIndex) || this.voidDissolving;
      this.rainLines.visible = !inside;
      if (!inside) {
        const pos = this.rainLines.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 2) {
          let y1 = pos.getY(i) - dt * 52.0;
          let y2 = pos.getY(i + 1) - dt * 52.0;
          if (y1 < -2) {
            const top = 90 + Math.random() * 15;
            y1 = top;
            y2 = top - 1.55;
          }
          pos.setY(i, y1);
          pos.setY(i + 1, y2);
        }
        pos.needsUpdate = true;
      }
    }

    // 7. Mist Sprites Drift
    this.mistSprites.forEach(({ sprite, baseX, speed }) => {
      sprite.position.x = baseX + Math.sin(t * speed * 0.4) * 4.5;
      sprite.material.opacity = this.voidDissolving ? Math.max(0, 0.26 * (1 - this.voidProgress * 2.5)) : 0.26;
    });

    // 8. Interior Clutter & Signal Animations
    if (this.compassNeedle) this.compassNeedle.rotation.y = Math.sin(t * 2.4) * 0.9 + Math.cos(t * 7.1) * 0.25;
    if (this.currentSceneIndex === 7) {
      this.waterDrops.forEach(d => {
        d.mesh.position.y -= d.speed * dt;
        if (d.mesh.position.y < 0.2) d.mesh.position.y = 7.2;
      });
    }
    if (this.currentSceneIndex === 10) {
      this.drawOscilloscopeWave(t);
      this.reelMeshes.forEach(r => { r.rotation.y += dt * 1.4; });
    }
    if (this.cctvStation) {
      this.cctvStation.update(t, this.currentSceneIndex >= 10);
    }

    // 9. Flickering Lantern Lights
    this.flickerLights.forEach(({ light, base, speed }) => {
      light.intensity = Math.max(0, base + Math.sin(t * speed) * 0.35 + (Math.random() - 0.5) * 0.3);
    });

    // 10. Scene 12 Void Dissolution & Monochrome Broken Web Fragments
    if (this.voidDissolving) {
      const sinkRate = dt * 18.0 * smoothstep(0.15, 0.85, this.voidProgress);
      if (this.oceanMesh) this.oceanMesh.position.y -= sinkRate;
      if (this.islandMesh) this.islandMesh.position.y -= sinkRate * 0.7;

      const fragOpacity = smoothstep(0.12, 0.6, this.voidProgress) * 0.48;
      this.voidFragments.forEach(({ mesh, rotSpeed, floatSpeed }) => {
        mesh.rotation.x += rotSpeed.x;
        mesh.rotation.y += rotSpeed.y;
        mesh.position.y += floatSpeed * dt;
        mesh.material.opacity = fragOpacity;
      });
    }

    // 11. Render through Post-Processing Composer
    if (this.horrorPass) {
      this.horrorPass.uniforms.uTime.value = t;
      this.horrorPass.uniforms.uGlitch.value = this.shaderUniforms.uGlitch.value;
    }
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this._initialFrameRendered = true;

    // Keep accessible hitbox projected over the physical 3D ESCAPE key in Scene 11
    this.updateEscapeKeyHitbox();
  }

  onResize() {
    if (!this.camera || !this.renderer) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.syncOrientationState();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.35 : 1.75));
    this.renderer.setSize(w, h);
    if (this.composer) this.composer.setSize(w, h);
    if (this.bloomPass?.resolution) this.bloomPass.resolution.set(w, h);
    this.updateEscapeKeyHitbox();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new LastLighthouseCinematic());
} else {
  new LastLighthouseCinematic();
}
