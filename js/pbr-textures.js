/**
 * pbr-textures.js — Procedural Tileable PBR Texture & Surface Decal Generator
 *
 * Synthesizes seamless 512x512 albedo, Sobel tangent-space normal, and
 * roughness maps directly in memory so every 3D surface (basalt cliffs,
 * lighthouse masonry, weathered oak, ocean chop, gauze bandages, mist,
 * and blood inscriptions) has aligned physical shading with zero tiling seams.
 */

import * as THREE from '/js/vendor/three.module.js';

// Deterministic 2D hash -> [0, 1)
export function hash2(ix, iy, seed = 1337) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Smoothstep interpolation
function smooth(t) {
  return t * t * (3 - 2 * t);
}

// Non-periodic smooth 2D value noise
export function valueNoise2D(x, y, seed = 1337) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  const u = a + (b - a) * fx;
  const v = c + (d - c) * fx;
  return u + (v - u) * fy;
}

// Periodic (tileable over period) value noise
export function periodicNoise2D(x, y, period, seed = 1337) {
  const ix = ((Math.floor(x) % period) + period) % period;
  const iy = ((Math.floor(y) % period) + period) % period;
  const ix1 = (ix + 1) % period;
  const iy1 = (iy + 1) % period;
  const fx = smooth(x - Math.floor(x));
  const fy = smooth(y - Math.floor(y));

  const a = hash2(ix, iy, seed);
  const b = hash2(ix1, iy, seed);
  const c = hash2(ix, iy1, seed);
  const d = hash2(ix1, iy1, seed);

  const u = a + (b - a) * fx;
  const v = c + (d - c) * fx;
  return u + (v - u) * fy;
}

// Non-periodic multi-octave fBm -> [0, 1]
export function fbm2D(x, y, octaves = 5, seed = 1337) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise2D(x * freq, y * freq, seed + o * 71);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

// Ridged multifractal for sharp basalt crags -> [0, 1]
export function ridgedFbm2D(x, y, octaves = 4, seed = 404) {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const n = valueNoise2D(x * freq, y * freq, seed + o * 97);
    const r = 1.0 - Math.abs(n * 2.0 - 1.0);
    sum += amp * (r * r);
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
}

// Tileable fBm over normalized u, v in [0, 1)
export function tiledFbm(u, v, baseFreq = 6, octaves = 5, seed = 101) {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * periodicNoise2D(u * freq, v * freq, freq, seed + o * 59);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

/**
 * Convert a continuous [0..1] tileable heightfield into a Sobel tangent-space NormalMap
 * plus aligned Albedo and Roughness textures.
 */
function buildPBRFromField(size, heightFn, shadeFn, { normalStrength = 3.2, repeat = [1, 1] } = {}) {
  const height = new Float32Array(size * size);
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');
  const aImg = aCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const h = heightFn(u, v);
      height[y * size + x] = h;
      const [r, g, b, rough] = shadeFn(u, v, h);
      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, r));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, g));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, b));
      aImg.data[idx + 3] = 255;

      const rv = Math.max(0, Math.min(255, Math.floor(rough * 255)));
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Sobel filter for seamless tangent normal map
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const nCtx = normCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);

  const sampleH = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t  = sampleH(x,     y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l  = sampleH(x - 1, y);
      const r  = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b  = sampleH(x,     y + 1);
      const br = sampleH(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * normalStrength;
      let ny = -dy * normalStrength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      nImg.data[idx]     = Math.floor((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const configureTex = (canvas, isSRGB) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: configureTex(albedoCanvas, true),
    normalMap: configureTex(normCanvas, false),
    roughnessMap: configureTex(roughCanvas, false)
  };
}

/**
 * 1. Rough Weathered Coastal Basalt & Eroded Cracked Stone PBR Set
 *    Designed to use with material.roughness = 1.0 & metalness = 0.0
 */
export function createBasaltRockTextures(repeat = [3, 3]) {
  return buildPBRFromField(
    512,
    (u, v) => {
      const macro = tiledFbm(u, v, 4, 4, 211);
      const cracks = 1.0 - Math.abs(tiledFbm(u, v, 8, 4, 509) * 2.0 - 1.0);
      const deepFissure = Math.pow(cracks, 3.5);
      const grain = tiledFbm(u, v, 24, 3, 709);
      const pits = Math.max(0, tiledFbm(u, v, 16, 3, 947) - 0.56) * 1.6;
      return macro * 0.45 + grain * 0.35 - deepFissure * 0.38 - pits * 0.25;
    },
    (u, v, h) => {
      const micro = tiledFbm(u, v, 24, 3, 709);
      const dampPatch = tiledFbm(u + 0.19, v + 0.43, 4, 3, 331);
      const lichen = Math.max(0, tiledFbm(u, v, 6, 3, 919) - 0.68) * 2.4;

      // Dark cold charcoal-slate rock albedo with dusty salt mineral flecks
      const tone = 24 + Math.max(0, Math.min(1, h + 0.15)) * 34 + micro * 12;
      const r = tone * 0.88 + lichen * 15;
      const g = tone * 0.94 + lichen * 21;
      const b = tone * 1.06 + lichen * 13;

      // True natural rough basalt: mostly 0.80-0.96, subtly lower (0.52-0.68) only in irregular rain-damp pockets
      const isDamp = dampPatch > 0.58 ? (dampPatch - 0.58) / 0.42 : 0;
      const baseRough = 0.82 + micro * 0.14 - isDamp * 0.28;
      const rough = Math.max(0.50, Math.min(0.97, baseRough));
      return [r, g, b, rough];
    },
    { normalStrength: 3.4, repeat }
  );
}

/**
 * 1b. Shoreline Wet Muddy Sand, Shingle Gravel & Sparse Tide Puddles PBR Set
 */
export function createShorelineBeachTextures(repeat = [18, 18]) {
  return buildPBRFromField(
    512,
    (u, v) => {
      const ripple = Math.sin((u * 6 + tiledFbm(u, v, 4, 3, 149) * 1.2) * Math.PI * 2) * 0.08;
      const gravel = tiledFbm(u, v, 16, 4, 389);
      const grit = tiledFbm(u, v, 32, 2, 773);
      const depression = tiledFbm(u + 0.27, v + 0.61, 4, 3, 521);
      return depression * 0.42 + gravel * 0.34 + grit * 0.24 + ripple;
    },
    (u, v, h) => {
      const pebble = tiledFbm(u, v, 24, 3, 613);
      const wetPatch = tiledFbm(u + 0.11, v + 0.37, 4, 3, 829);

      // Dark wet coastal sand & coarse slate gravel (muddy cold charcoal-brown/slate)
      const base = 22 + Math.max(0, h) * 26 + pebble * 14;
      const isPuddle = h < 0.34 && wetPatch > 0.52;

      const r = base * (isPuddle ? 0.62 : 0.92);
      const g = base * (isPuddle ? 0.68 : 0.94);
      const b = base * (isPuddle ? 0.78 : 1.02);

      // Sand/gravel stays rough (0.72-0.90); only shallow sunken puddles drop gently to ~0.38-0.52
      const rough = isPuddle
        ? Math.max(0.36, 0.54 - (0.34 - h) * 0.8)
        : Math.max(0.70, Math.min(0.92, 0.76 + pebble * 0.16));
      return [r, g, b, rough];
    },
    { normalStrength: 2.8, repeat }
  );
}

/**
 * 2. Weathered Coursed Granite Lighthouse Masonry PBR Set
 */
export function createLighthouseMasonryTextures(repeat = [6, 12]) {
  const rows = 8;
  const cols = 4;

  return buildPBRFromField(
    512,
    (u, v) => {
      const row = Math.floor(v * rows);
      const rowFrac = (v * rows) - row;
      const offsetU = (row % 2) * 0.5 / cols;
      const uShifted = (u + offsetU) % 1;
      const col = Math.floor(uShifted * cols);
      const colFrac = (uShifted * cols) - col;

      const blockSeed = hash2(col, row, 883);
      const grain = tiledFbm(u, v, 16, 4, 313);

      // Mortar joints
      const edgeY = Math.min(rowFrac, 1 - rowFrac);
      const edgeX = Math.min(colFrac, 1 - colFrac) * (rows / cols);
      const mortarMask = Math.min(1, Math.min(edgeX, edgeY) / 0.085);

      const faceHeight = 0.45 + blockSeed * 0.22 + grain * 0.33;
      return faceHeight * mortarMask;
    },
    (u, v, h) => {
      const dampStreak = tiledFbm(u, v * 0.5, 4, 3, 601);
      const isMortar = h < 0.16;
      const soot = Math.max(0, 0.55 - dampStreak) * 0.6;
      const lum = isMortar ? (16 + dampStreak * 12) : (38 + h * 42 - soot * 20);
      const r = lum * 0.88;
      const g = lum * 0.94;
      const b = lum * 1.04;
      const rough = isMortar ? 0.97 : Math.max(0.72, 0.94 - dampStreak * 0.18);
      return [r, g, b, rough];
    },
    { normalStrength: 4.2, repeat }
  );
}

/**
 * 3. Aged Sea-Soaked Oak Plank PBR Set (Doors, Stair Treads, Floorboards)
 */
export function createWeatheredWoodTextures(repeat = [2, 2]) {
  const planks = 6;
  return buildPBRFromField(
    256,
    (u, v) => {
      const pIdx = Math.floor(u * planks);
      const pFrac = (u * planks) - pIdx;
      const seam = Math.min(1, Math.min(pFrac, 1 - pFrac) / 0.05);
      const grain = tiledFbm(u * 4.0, v * 0.5, 8, 4, 444 + pIdx * 17);
      const fibers = Math.sin((u * 44 + grain * 6.5) * Math.PI) * 0.5 + 0.5;
      return (0.45 + grain * 0.35 + fibers * 0.2) * seam;
    },
    (u, v, h) => {
      const warm = 28 + h * 34;
      const rough = Math.max(0.72, Math.min(0.92, 0.88 - h * 0.14));
      return [warm * 1.12, warm * 0.86, warm * 0.66, rough];
    },
    { normalStrength: 3.0, repeat }
  );
}

/**
 * 4. Seamless Storm Ocean Capillary & Wind-Chop Normal Map (Breaks Moonlight into Sharp Sparkles)
 */
export function createOceanRippleNormalMap(size = 512) {
  const res = buildPBRFromField(
    size,
    (u, v) => {
      const n1 = tiledFbm(u, v, 6, 4, 901);
      const n2 = tiledFbm(u + 0.37, v + 0.71, 12, 3, 977);
      const n3 = tiledFbm(u + 0.13, v + 0.29, 24, 2, 1031);
      const swell = Math.sin((u * 6 + v * 4 + n1 * 1.1) * Math.PI * 2) * 0.18;
      const chop = Math.cos((u * 14 - v * 10 + n2 * 1.4) * Math.PI * 2) * 0.14;
      return 0.5 + swell + chop + (n2 - 0.5) * 0.36 + (n3 - 0.5) * 0.24;
    },
    () => [10, 20, 35, 0.26],
    { normalStrength: 3.4, repeat: [26, 26] }
  );
  return res.normalMap;
}

/**
 * 5. Chilled Wet Pale Skin & Stained Matte Gauze Bandage Textures
 */
export function createHandSkinAndGauzeTextures() {
  const skin = buildPBRFromField(
    256,
    (u, v) => tiledFbm(u, v, 12, 3, 255) * 0.7 + tiledFbm(u, v, 24, 2, 199) * 0.3,
    (u, v, h) => {
      const dirt = Math.max(0, tiledFbm(u, v, 4, 3, 733) - 0.55) * 70;
      const r = 172 - dirt + (h - 0.5) * 18;
      const g = 128 - dirt * 1.1 + (h - 0.5) * 15;
      const b = 112 - dirt * 1.15 + (h - 0.5) * 14;
      return [r, g, b, Math.max(0.56, 0.74 - h * 0.14)];
    },
    { normalStrength: 1.4, repeat: [2, 2] }
  );

  const gauze = buildPBRFromField(
    256,
    (u, v) => {
      const weaveX = Math.sin(u * Math.PI * 64) * 0.5 + 0.5;
      const weaveY = Math.sin(v * Math.PI * 64) * 0.5 + 0.5;
      const fold = tiledFbm(u, v, 4, 3, 811);
      return (weaveX * 0.25 + weaveY * 0.25) + fold * 0.5;
    },
    (u, v, h) => {
      const bloodNoise = tiledFbm(u, v, 4, 3, 941);
      const centerMask = Math.max(0, 1.0 - Math.hypot(u - 0.5, v - 0.5) * 2.1);
      const blood = Math.min(1, Math.max(0, centerMask * 1.15 + (bloodNoise - 0.5) * 0.45));
      const cleanR = 185 + h * 26;
      const cleanG = 176 + h * 22;
      const cleanB = 160 + h * 20;
      const r = cleanR * (1 - blood) + 84 * blood;
      const g = cleanG * (1 - blood) + 10 * blood;
      const b = cleanB * (1 - blood) + 12 * blood;
      return [r, g, b, 0.90 - blood * 0.12];
    },
    { normalStrength: 2.2, repeat: [1, 1] }
  );

  return { skin, gauze };
}

/**
 * 6. Soft Organic Fog/Mist Particle Texture (Multi-lobe wispy silhouette)
 */
export function createSoftMistTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const dist = Math.hypot(nx, ny);
      const radial = Math.max(0, 1 - dist);
      const wisp = fbm2D(x * 0.025 + 4, y * 0.025 + 9, 4, 515);
      const alpha = Math.pow(radial, 1.7) * Math.max(0, wisp * 1.45 - 0.25);
      const idx = (y * size + x) * 4;
      img.data[idx] = 175;
      img.data[idx + 1] = 200;
      img.data[idx + 2] = 225;
      img.data[idx + 3] = Math.max(0, Math.min(255, Math.floor(alpha * 255)));
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Hand-scratched uppercase vector glyph strokes in normalized [0..1, 0..1] cell space
const SCRATCH_GLYPHS = {
  A: [[0.12, 0.98, 0.48, 0.04], [0.48, 0.04, 0.88, 0.98], [0.22, 0.62, 0.78, 0.60]],
  B: [[0.14, 0.04, 0.14, 0.98], [0.14, 0.06, 0.72, 0.12], [0.72, 0.12, 0.78, 0.34], [0.78, 0.34, 0.14, 0.48], [0.14, 0.48, 0.80, 0.62], [0.80, 0.62, 0.74, 0.92], [0.74, 0.92, 0.14, 0.98]],
  C: [[0.84, 0.16, 0.44, 0.04], [0.44, 0.04, 0.16, 0.30], [0.16, 0.30, 0.16, 0.72], [0.16, 0.72, 0.44, 0.96], [0.44, 0.96, 0.86, 0.86]],
  D: [[0.14, 0.04, 0.14, 0.98], [0.14, 0.04, 0.66, 0.14], [0.66, 0.14, 0.86, 0.50], [0.86, 0.50, 0.66, 0.88], [0.66, 0.88, 0.14, 0.98]],
  E: [[0.16, 0.04, 0.16, 0.98], [0.16, 0.04, 0.82, 0.04], [0.16, 0.48, 0.68, 0.48], [0.16, 0.98, 0.84, 0.98]],
  F: [[0.16, 0.04, 0.16, 0.98], [0.16, 0.04, 0.84, 0.04], [0.16, 0.48, 0.70, 0.48]],
  G: [[0.82, 0.16, 0.44, 0.04], [0.44, 0.04, 0.14, 0.30], [0.14, 0.30, 0.16, 0.74], [0.16, 0.74, 0.48, 0.96], [0.48, 0.96, 0.86, 0.82], [0.86, 0.82, 0.86, 0.54], [0.86, 0.54, 0.52, 0.54]],
  H: [[0.16, 0.04, 0.16, 0.98], [0.84, 0.04, 0.84, 0.98], [0.16, 0.50, 0.84, 0.48]],
  I: [[0.50, 0.04, 0.50, 0.98], [0.24, 0.04, 0.76, 0.04], [0.24, 0.98, 0.76, 0.98]],
  J: [[0.76, 0.04, 0.76, 0.76], [0.76, 0.76, 0.54, 0.98], [0.54, 0.98, 0.24, 0.84]],
  K: [[0.16, 0.04, 0.16, 0.98], [0.82, 0.06, 0.18, 0.52], [0.34, 0.44, 0.86, 0.98]],
  L: [[0.18, 0.04, 0.18, 0.98], [0.18, 0.98, 0.84, 0.98]],
  M: [[0.12, 0.98, 0.16, 0.04], [0.16, 0.04, 0.50, 0.58], [0.50, 0.58, 0.84, 0.04], [0.84, 0.04, 0.88, 0.98]],
  N: [[0.16, 0.98, 0.16, 0.04], [0.16, 0.04, 0.84, 0.98], [0.84, 0.98, 0.84, 0.04]],
  O: [[0.48, 0.04, 0.16, 0.28], [0.16, 0.28, 0.16, 0.74], [0.16, 0.74, 0.48, 0.98], [0.48, 0.98, 0.84, 0.74], [0.84, 0.74, 0.84, 0.28], [0.84, 0.28, 0.48, 0.04]],
  P: [[0.16, 0.04, 0.16, 0.98], [0.16, 0.04, 0.76, 0.10], [0.76, 0.10, 0.82, 0.36], [0.82, 0.36, 0.16, 0.50]],
  Q: [[0.48, 0.04, 0.16, 0.28], [0.16, 0.28, 0.16, 0.74], [0.16, 0.74, 0.48, 0.98], [0.48, 0.98, 0.84, 0.74], [0.84, 0.74, 0.84, 0.28], [0.84, 0.28, 0.48, 0.04], [0.58, 0.66, 0.90, 1.02]],
  R: [[0.16, 0.04, 0.16, 0.98], [0.16, 0.04, 0.74, 0.10], [0.74, 0.10, 0.80, 0.36], [0.80, 0.36, 0.16, 0.48], [0.44, 0.46, 0.86, 0.98]],
  S: [[0.82, 0.14, 0.46, 0.04], [0.46, 0.04, 0.18, 0.24], [0.18, 0.24, 0.52, 0.48], [0.52, 0.48, 0.82, 0.72], [0.82, 0.72, 0.50, 0.98], [0.50, 0.98, 0.14, 0.86]],
  T: [[0.10, 0.06, 0.90, 0.06], [0.50, 0.06, 0.50, 0.98]],
  U: [[0.16, 0.04, 0.16, 0.76], [0.16, 0.76, 0.48, 0.98], [0.48, 0.98, 0.84, 0.76], [0.84, 0.76, 0.84, 0.04]],
  V: [[0.14, 0.04, 0.50, 0.98], [0.50, 0.98, 0.86, 0.04]],
  W: [[0.10, 0.04, 0.28, 0.98], [0.28, 0.98, 0.50, 0.42], [0.50, 0.42, 0.72, 0.98], [0.72, 0.98, 0.90, 0.04]],
  X: [[0.14, 0.04, 0.86, 0.98], [0.86, 0.04, 0.14, 0.98]],
  Y: [[0.14, 0.04, 0.50, 0.50], [0.86, 0.04, 0.50, 0.50], [0.50, 0.50, 0.50, 0.98]],
  Z: [[0.14, 0.06, 0.86, 0.06], [0.86, 0.06, 0.14, 0.96], [0.14, 0.96, 0.88, 0.96]],
  '?': [[0.22, 0.20, 0.46, 0.04], [0.46, 0.04, 0.78, 0.18], [0.78, 0.18, 0.52, 0.48], [0.52, 0.48, 0.48, 0.68], [0.48, 0.84, 0.52, 0.94]],
  '.': [[0.44, 0.84, 0.56, 0.92], [0.52, 0.82, 0.46, 0.94]],
  '\'': [[0.52, 0.04, 0.44, 0.30]],
  ',': [[0.54, 0.82, 0.42, 1.04]],
  '!': [[0.50, 0.04, 0.50, 0.68], [0.50, 0.84, 0.50, 0.96]],
  '-': [[0.20, 0.50, 0.80, 0.50]]
};

/**
 * 7. Physical Hand-Scratched / Blood-Smeared Stone Carving Decal Generator
 *    Produces aligned albedo map + Sobel tangent normalMap + wetness roughnessMap
 *    using uneven hand-tremor vector strokes (ZERO digital/computer fonts!).
 */
export function createCarvedBloodInscription(lines, {
  width = 1024,
  height = 512,
  scale = 1.0,
  seed = 404
} = {}) {
  const lineList = (Array.isArray(lines) ? lines : [lines]).map(s => String(s).toUpperCase());
  const heightBuf = new Float32Array(width * height); // recessed stone gouge depth [0..1]
  const smearBuf = new Float32Array(width * height);  // finger smear & gravity drip blood density [0..1]
  const wetBuf = new Float32Array(width * height);    // wet blood specular mask [0..1]

  const stampScratchDisk = (cx, cy, radius, grooveDepth, bloodAmt, wetAmt) => {
    const minX = Math.max(0, Math.floor(cx - radius));
    const maxX = Math.min(width - 1, Math.ceil(cx + radius));
    const minY = Math.max(0, Math.floor(cy - radius));
    const maxY = Math.min(height - 1, Math.ceil(cy + radius));
    const r2 = radius * radius;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r2) {
          const w = 1.0 - Math.sqrt(d2) / radius;
          const idx = y * width + x;
          // Sharp V-groove profile
          const g = Math.pow(w, 1.35) * grooveDepth;
          if (g > heightBuf[idx]) heightBuf[idx] = g;
          const b = Math.min(1.0, smearBuf[idx] + Math.pow(w, 0.9) * bloodAmt);
          smearBuf[idx] = b;
          if (wetAmt > wetBuf[idx]) wetBuf[idx] = wetAmt * w;
        }
      }
    }
  };

  const traceJaggedStroke = (x0, y0, x1, y1, strokeSeed, radius = 4.2, bleed = 0.85) => {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(6, Math.ceil(dist / 2.2));
    // Overshoot slightly on sharp frantic knife/stone drags
    const over = (hash2(strokeSeed, 7, seed) - 0.35) * 0.12;
    const sx = x0 - (x1 - x0) * over;
    const sy = y0 - (y1 - y0) * over;
    const ex = x1 + (x1 - x0) * over;
    const ey = y1 + (y1 - y0) * over;

    const nx = -(ey - sy) / (dist || 1);
    const ny = (ex - sx) / (dist || 1);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const midTremble = (fbm2D(t * 7.5 + strokeSeed, strokeSeed * 0.3, 2, seed) - 0.5) * 6.5;
      const px = sx + (ex - sx) * t + nx * midTremble;
      const py = sy + (ey - sy) * t + ny * midTremble;
      // Taper slightly near endpoints so chisel ends look pinched
      const pinch = Math.sin(Math.min(1, t) * Math.PI) * 0.45 + 0.55;
      stampScratchDisk(px, py, radius * pinch, 0.92 * pinch, bleed * 0.72, 0.38);

      // Occasional ragged double-scratch pass where hand slipped
      if (i % 4 === 0 && hash2(i, strokeSeed, seed) > 0.65) {
        stampScratchDisk(px + nx * 3.5, py + ny * 3.5, radius * 0.52, 0.45, bleed * 0.45, 0.25);
      }
    }
  };

  const traceBloodDrip = (startX, startY, dripSeed) => {
    const length = 22 + hash2(dripSeed, 31, seed) * 95;
    const thickness = 1.6 + hash2(dripSeed, 59, seed) * 2.1;
    let x = startX;
    for (let dy = 0; dy < length; dy += 2.0) {
      const y = startY + dy;
      if (y >= height - 4) break;
      const t = dy / length;
      x += (fbm2D(x * 0.08, y * 0.08, 2, dripSeed) - 0.5) * 1.4;
      const rad = thickness * (1.0 - t * 0.65) + (t > 0.88 ? 1.2 : 0.0); // pooling droplet at tip
      const wet = 0.72 * (1.0 - t * 0.35);
      stampScratchDisk(x, y, rad, 0.08, 0.75 * (1.0 - t * 0.4), wet);
    }
  };

  // Layout all scratched lines organically while guaranteeing all characters stay inside canvas bounds
  const maxChars = Math.max(...lineList.map(l => l.length), 1);
  let baseLineH = Math.min(148, (height * 0.72) / Math.max(1, lineList.length)) * scale;
  let charBaseW = baseLineH * 0.54;
  const maxAllowedW = width * 0.86;
  const estLongestW = maxChars * charBaseW * 1.16;
  if (estLongestW > maxAllowedW) {
    const shrink = maxAllowedW / estLongestW;
    charBaseW *= shrink;
    baseLineH *= shrink;
  }
  const startY = height * 0.5 - ((lineList.length - 1) * baseLineH * 1.08) * 0.5;

  lineList.forEach((line, lIdx) => {
    const estWidth = line.length * charBaseW * 1.12;
    let cursorX = width * 0.5 - estWidth * 0.5 + (hash2(lIdx, 3, seed) - 0.5) * 14;
    const lineCenterY = startY + lIdx * baseLineH * 1.08;

    for (let cIdx = 0; cIdx < line.length; cIdx++) {
      const ch = line[cIdx];
      const charSeed = lIdx * 131 + cIdx * 37 + seed;
      const jitterH = baseLineH * (0.82 + hash2(charSeed, 1, seed) * 0.32);
      const jitterW = charBaseW * (0.84 + hash2(charSeed, 2, seed) * 0.30);
      const baseOffY = (hash2(charSeed, 3, seed) - 0.5) * baseLineH * 0.18;
      const slant = (hash2(charSeed, 4, seed) - 0.5) * 0.24;

      if (ch === ' ') {
        cursorX += charBaseW * (0.68 + hash2(charSeed, 5, seed) * 0.35);
        continue;
      }

      const strokes = SCRATCH_GLYPHS[ch] || SCRATCH_GLYPHS['-'];
      const topY = lineCenterY - jitterH * 0.5 + baseOffY;

      strokes.forEach((seg, sIdx) => {
        const ax = cursorX + seg[0] * jitterW + (0.5 - seg[1]) * jitterH * slant;
        const ay = topY + seg[1] * jitterH;
        const bx = cursorX + seg[2] * jitterW + (0.5 - seg[3]) * jitterH * slant;
        const by = topY + seg[3] * jitterH;

        traceJaggedStroke(ax, ay, bx, by, charSeed * 19 + sIdx, Math.max(5.2, 7.4 * scale), 0.98);

        // Occasional desperate finger smear & gravity blood drip from bottom of stroke
        if (sIdx === 0 && hash2(charSeed, 11, seed) > 0.38) {
          traceBloodDrip((ax + bx) * 0.5, Math.max(ay, by), charSeed + sIdx * 7);
        }
      });

      // Uneven finger smear blotch behind jagged strokes
      if (hash2(charSeed, 17, seed) > 0.42) {
        const sx = cursorX + jitterW * 0.5;
        const sy = topY + jitterH * 0.55;
        stampScratchDisk(sx, sy, jitterW * 0.85, 0.05, 0.42, 0.62);
      }

      cursorX += jitterW * (1.02 + hash2(charSeed, 9, seed) * 0.26);
    }
  });

  // Render final Color+Alpha Canvas + Roughness Canvas + Sobel Normal Canvas
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d');
  const aImg = aCtx.createImageData(width, height);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(width, height);

  const normCanvas = document.createElement('canvas');
  normCanvas.width = width;
  normCanvas.height = height;
  const nCtx = normCanvas.getContext('2d');
  const nImg = nCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const pIdx = idx * 4;

      const gouge = heightBuf[idx]; // 0 = intact stone, 1 = deep chisel trough
      const grainBreak = fbm2D(x * 0.14, y * 0.14, 3, seed);
      const blood = Math.min(1.0, smearBuf[idx] * (0.55 + grainBreak * 0.7));
      const wet = wetBuf[idx];

      // Only draw visible decal where stone was scratched, smeared, or dripped upon
      const alphaFloat = Math.min(1.0, gouge * 1.15 + blood * 0.92);
      if (alphaFloat < 0.03) {
        aImg.data[pIdx + 3] = 0;
        rImg.data[pIdx] = rImg.data[pIdx + 1] = rImg.data[pIdx + 2] = 225;
        rImg.data[pIdx + 3] = 255;
        nImg.data[pIdx] = 128; nImg.data[pIdx + 1] = 128; nImg.data[pIdx + 2] = 255; nImg.data[pIdx + 3] = 255;
        continue;
      }

      // Deep clotted crimson inside gouges -> rich dried & fresh wet arterial blood + chipped pale stone scratch shoulders
      const deepDark = 1.0 - gouge * 0.16;
      const freshHighlight = wet * 1.25;
      const chipRim = (gouge > 0.06 && gouge < 0.44) ? (1.0 - blood) * 118 : 0;
      const rCol = (138 + freshHighlight * 102) * deepDark * (0.34 + blood * 0.66) + chipRim;
      const gCol = (14 + freshHighlight * 16) * deepDark * (0.34 + blood * 0.66) + chipRim * 1.04;
      const bCol = (16 + freshHighlight * 16) * deepDark * (0.34 + blood * 0.66) + chipRim * 1.12;

      aImg.data[pIdx]     = Math.max(0, Math.min(255, Math.floor(rCol)));
      aImg.data[pIdx + 1] = Math.max(0, Math.min(255, Math.floor(gCol)));
      aImg.data[pIdx + 2] = Math.max(0, Math.min(255, Math.floor(bCol)));
      aImg.data[pIdx + 3] = Math.max(0, Math.min(255, Math.floor(alphaFloat * 252)));

      // Wet smears glint subtly (0.24..0.42), dried scratched ridges remain chalky/matte (0.76..0.90)
      const roughVal = Math.max(0.24, Math.min(0.94, 0.84 - wet * 0.56 + gouge * 0.1));
      const rByte = Math.floor(roughVal * 255);
      rImg.data[pIdx] = rImg.data[pIdx + 1] = rImg.data[pIdx + 2] = rByte;
      rImg.data[pIdx + 3] = 255;

      // Sobel tangent normal from recessed depth (-heightBuf) -> illuminated chiseled lips!
      const hL = x > 0 ? -heightBuf[idx - 1] : 0;
      const hR = x < width - 1 ? -heightBuf[idx + 1] : 0;
      const hT = y > 0 ? -heightBuf[idx - width] : 0;
      const hB = y < height - 1 ? -heightBuf[idx + width] : 0;
      const dx = (hR - hL) * 4.5;
      const dy = (hB - hT) * 4.5;
      let nx = -dx;
      let ny = dy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nImg.data[pIdx]     = Math.floor((nx / len * 0.5 + 0.5) * 255);
      nImg.data[pIdx + 1] = Math.floor((ny / len * 0.5 + 0.5) * 255);
      nImg.data[pIdx + 2] = Math.floor((nz / len * 0.5 + 0.5) * 255);
      nImg.data[pIdx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const mkTex = (cv, srgb) => {
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: mkTex(albedoCanvas, true),
    normalMap: mkTex(normCanvas, false),
    roughnessMap: mkTex(roughCanvas, false)
  };
}

// Legacy alias preserving compatibility
export function createBloodInscriptionTexture(lines, opts = {}) {
  return createCarvedBloodInscription(lines, opts).map;
}
