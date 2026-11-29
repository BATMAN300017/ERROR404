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
 * 1. Wet Fractured Coastal Basalt & Shale Rock PBR Set
 */
export function createBasaltRockTextures(repeat = [4, 4]) {
  return buildPBRFromField(
    256,
    (u, v) => {
      const n1 = tiledFbm(u, v, 4, 4, 211);
      const strata = Math.abs(Math.sin((v * 5 + n1 * 1.4) * Math.PI * 2));
      const crack = 1.0 - Math.abs(tiledFbm(u, v, 8, 3, 509) * 2.0 - 1.0);
      return n1 * 0.55 + strata * 0.25 - Math.pow(crack, 4) * 0.3;
    },
    (u, v, h) => {
      const micro = tiledFbm(u, v, 16, 2, 709);
      const lichen = Math.max(0, tiledFbm(u, v, 6, 3, 919) - 0.66) * 3.0;
      const base = 18 + h * 42 + micro * 14;
      const r = base * 0.85 + lichen * 18;
      const g = base * 0.96 + lichen * 24;
      const b = base * 1.15 + lichen * 14;
      // Wet rocky highlights in slick faces, duller in crevices
      const rough = Math.max(0.18, Math.min(0.88, 0.55 - h * 0.35 + micro * 0.15));
      return [r, g, b, rough];
    },
    { normalStrength: 3.6, repeat }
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
      const grain = tiledFbm(u, v, 8, 4, 313);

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
      const lum = isMortar ? (16 + dampStreak * 12) : (42 + h * 48 - soot * 22);
      const r = lum * 0.88;
      const g = lum * 0.94;
      const b = lum * 1.04;
      const rough = isMortar ? 0.95 : Math.max(0.32, 0.78 - dampStreak * 0.32);
      return [r, g, b, rough];
    },
    { normalStrength: 4.5, repeat }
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
      const fibers = Math.sin((u * 40 + grain * 6.0) * Math.PI) * 0.5 + 0.5;
      return (0.45 + grain * 0.35 + fibers * 0.2) * seam;
    },
    (u, v, h) => {
      const warm = 26 + h * 36;
      return [warm * 1.15, warm * 0.88, warm * 0.68, Math.max(0.35, 0.86 - h * 0.25)];
    },
    { normalStrength: 3.0, repeat }
  );
}

/**
 * 4. Seamless Ocean Capillary Ripple Normal Map
 */
export function createOceanRippleNormalMap(size = 512) {
  const res = buildPBRFromField(
    size,
    (u, v) => {
      const n1 = tiledFbm(u, v, 4, 4, 901);
      const n2 = tiledFbm(u + 0.37, v + 0.71, 8, 3, 977);
      const swell = Math.sin((u * 4 + v * 2 + n1 * 0.9) * Math.PI * 2) * 0.25;
      const chop = Math.cos((u * 8 - v * 6 + n2 * 1.1) * Math.PI * 2) * 0.15;
      return 0.5 + swell + chop + (n2 - 0.5) * 0.45;
    },
    () => [10, 20, 35, 0.08],
    { normalStrength: 2.4, repeat: [12, 12] }
  );
  return res.normalMap;
}

/**
 * 5. Wet Pale Skin & Stained Gauze Bandage Textures (For 1st-Person Hands)
 */
export function createHandSkinAndGauzeTextures() {
  const skin = buildPBRFromField(
    256,
    (u, v) => tiledFbm(u, v, 12, 3, 255) * 0.7 + tiledFbm(u, v, 24, 2, 199) * 0.3,
    (u, v, h) => {
      const dirt = Math.max(0, tiledFbm(u, v, 4, 3, 733) - 0.55) * 70;
      const r = 178 - dirt + (h - 0.5) * 18;
      const g = 132 - dirt * 1.1 + (h - 0.5) * 15;
      const b = 114 - dirt * 1.15 + (h - 0.5) * 14;
      // Wet chilled sea spray lowers skin roughness
      return [r, g, b, Math.max(0.28, 0.52 - h * 0.18)];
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
      // Soaked crimson blood stain blooming through center of wrap
      const bloodNoise = tiledFbm(u, v, 4, 3, 941);
      const centerMask = Math.max(0, 1.0 - Math.hypot(u - 0.5, v - 0.5) * 2.1);
      const blood = Math.min(1, Math.max(0, centerMask * 1.15 + (bloodNoise - 0.5) * 0.45));
      const cleanR = 195 + h * 30;
      const cleanG = 186 + h * 26;
      const cleanB = 168 + h * 22;
      const r = cleanR * (1 - blood) + 88 * blood;
      const g = cleanG * (1 - blood) + 10 * blood;
      const b = cleanB * (1 - blood) + 12 * blood;
      return [r, g, b, 0.78 - blood * 0.35];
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

/**
 * 7. Transparent Wet-Blood / Scratched Surface Decal Texture
 *    No opaque backing plate—blends naturally over rocks & masonry!
 */
export function createBloodInscriptionTexture(lines, {
  width = 768,
  height = 384,
  font = '700 54px "Cormorant Garamond", Georgia, serif',
  color = '#a61414',
  glow = '#3b0404',
  dripCount = 14
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  // Subtle grime stain behind carved letters
  const stain = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, width * 0.48);
  stain.addColorStop(0, 'rgba(18, 4, 4, 0.38)');
  stain.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = stain;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;

  const lineList = Array.isArray(lines) ? lines : [lines];
  const lineH = 66;
  const startY = height / 2 - ((lineList.length - 1) * lineH) / 2;

  lineList.forEach((text, i) => {
    const y = startY + i * lineH;

    // Slight jagged double-pass carve look
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(40, 3, 3, 0.85)';
    ctx.fillText(text, width / 2 + 2, y + 2);

    ctx.shadowBlur = 5;
    ctx.fillStyle = color;
    ctx.fillText(text, width / 2, y);

    // Blood drips descending from letter baselines
    for (let d = 0; d < dripCount; d++) {
      const dx = width * 0.2 + hash2(d, i, 77) * width * 0.6;
      const dripLen = 14 + hash2(i, d, 91) * 44;
      const grad = ctx.createLinearGradient(dx, y + 18, dx, y + 18 + dripLen);
      grad.addColorStop(0, 'rgba(145, 16, 16, 0.88)');
      grad.addColorStop(1, 'rgba(65, 5, 5, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(dx - 1.5, y + 16, 3, dripLen);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
