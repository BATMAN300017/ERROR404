/**
 * shaders-horror.js — Custom GLSL Shaders & Material Hooks for The Last Lighthouse
 *
 * Provides:
 *  - StormSkyShader: Drifting procedural storm clouds, hazy cratered moon, silver rims, lightning scatter
 *  - enhanceOceanMaterial: GPU 4-wave Gerstner storm ocean + analytic normals + shore/crest foam
 *  - enhanceSailMaterial: Wind-fluttering cloth deformation for ghost galleons
 *  - createVolumetricBeamMaterial: Soft Fresnel-faded atmospheric light shaft shader
 *  - CinematicHorrorShader: Post-processing color grade, film grain, vignette, and CRT aberration
 */

import * as THREE from '/js/vendor/three.module.js';

/**
 * 1. Procedural Storm Sky & Backlit Moon Dome Shader
 */
export function createStormSkyMaterial(moonDir = new THREE.Vector3(0.0, 0.34, -0.94).normalize()) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uLightning: { value: 0 },
      uVoidFactor: { value: 0 },
      uMoonDir: { value: moonDir.clone().normalize() }
    },
    vertexShader: /* glsl */`
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform float uLightning;
      uniform float uVoidFactor;
      uniform vec3 uMoonDir;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.04 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -0.2, 1.0);

        // Deep stormy twilight horizon to abyssal zenith
        vec3 zenithCol = vec3(0.012, 0.022, 0.042);
        vec3 midCol = vec3(0.032, 0.062, 0.105);
        vec3 horizonCol = vec3(0.055, 0.095, 0.145);

        vec3 skyCol = mix(horizonCol, midCol, smoothstep(0.0, 0.35, elev));
        skyCol = mix(skyCol, zenithCol, smoothstep(0.28, 0.9, elev));

        // Planar cloud projection
        float proj = max(0.12, abs(dir.y) + 0.18);
        vec2 cloudUV = dir.xz / proj * 1.45;
        float n1 = fbm(cloudUV + vec2(uTime * 0.012, -uTime * 0.008));
        float n2 = fbm(cloudUV * 2.1 - vec2(uTime * 0.018, uTime * 0.01));
        float cloudDensity = smoothstep(0.32, 0.82, n1 * 0.68 + n2 * 0.32);

        // Moon disk & soft cratered surface veiled by clouds (clamped naturally without glare)
        float moonDot = max(0.0, dot(dir, normalize(uMoonDir)));
        float moonDisk = smoothstep(0.9982, 0.9986, moonDot);
        float moonCorona = pow(moonDot, 48.0) * 0.16 + pow(moonDot, 220.0) * 0.28;

        // Crater modulation inside moon disk
        vec2 moonPlane = (dir.xy - uMoonDir.xy) * 28.0;
        float maria = 0.72 + 0.28 * fbm(moonPlane * 3.8);
        vec3 moonCol = vec3(0.68, 0.76, 0.86) * maria;

        // Backlit cloud rim glow around the moon
        float cloudEdge = clamp(1.0 - cloudDensity * 0.88, 0.10, 1.0);
        float scatter = pow(moonDot, 14.0) * (0.14 + (1.0 - cloudDensity) * 0.22);
        vec3 silverGlow = vec3(0.28, 0.40, 0.56) * (moonCorona + scatter * 0.45);

        // Dark storm cloud underbellies + sheet lightning illumination
        vec3 darkCloudCol = vec3(0.012, 0.022, 0.038);
        vec3 litCloudCol = vec3(0.16, 0.24, 0.36) * (0.20 + moonCorona * 0.5 + uLightning * 2.0);

        skyCol += silverGlow;
        skyCol += moonCol * moonDisk * 0.78 * mix(0.32, 1.0, cloudEdge);
        skyCol = mix(skyCol, mix(darkCloudCol, litCloudCol, pow(cloudEdge, 1.6) * 0.5 + uLightning * 0.5), cloudDensity * smoothstep(-0.04, 0.22, elev));

        // Lightning flash sky wash
        skyCol += vec3(0.42, 0.56, 0.78) * uLightning * 0.38 * (1.0 - cloudDensity * 0.5);

        // Horizon mist blend so distant ocean vanishes organically into storm haze
        float horizonMist = smoothstep(0.16, -0.02, elev);
        skyCol = mix(skyCol, vec3(0.025, 0.048, 0.078), horizonMist);

        // Dissolve sky smoothly into empty void in Scene 12
        skyCol = mix(skyCol, vec3(0.005, 0.008, 0.014), uVoidFactor);

        gl_FragColor = vec4(skyCol, 1.0);
      }
    `
  });
}

/**
 * 2. GPU Gerstner Wave + Shoreline Surf Hook for MeshStandardMaterial
 *    Retains Three.js directional/point shadows, FogExp2, and PMREM environment reflections!
 */
export function enhanceOceanMaterial(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uVoidFactor = uniforms.uVoidFactor;
    shader.uniforms.uIslandCenter = uniforms.uIslandCenter;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */`
        #include <common>
        uniform float uTime;
        uniform float uVoidFactor;
        attribute float aCoastProximity;
        varying float vWaveCrest;
        varying float vCoastFoam;
        varying vec3 vWorldOceanPos;

        vec3 gerstnerWave(vec2 pos, vec2 dir, float steepness, float wavelength, float speed, float time, inout vec3 tangent, inout vec3 binormal) {
          float k = 6.2831853 / wavelength;
          float c = sqrt(9.8 / k) * speed;
          vec2 d = normalize(dir);
          float f = k * (dot(d, pos) - c * time);
          float a = steepness / k;

          float cosF = cos(f);
          float sinF = sin(f);

          tangent += vec3(
            -d.x * d.x * (steepness * sinF),
            d.x * (steepness * cosF),
            -d.x * d.y * (steepness * sinF)
          );
          binormal += vec3(
            -d.x * d.y * (steepness * sinF),
            d.y * (steepness * cosF),
            -d.y * d.y * (steepness * sinF)
          );

          return vec3(d.x * (a * cosF), a * sinF, d.y * (a * cosF));
        }
        `
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */`
        #include <beginnormal_vertex>
        vec3 wPosRaw = (modelMatrix * vec4(position, 1.0)).xyz;
        vec3 gTangent = vec3(1.0, 0.0, 0.0);
        vec3 gBinormal = vec3(0.0, 0.0, 1.0);
        float swellScale = (1.0 - uVoidFactor * 0.96);

        vec3 disp = vec3(0.0);
        disp += gerstnerWave(wPosRaw.xz, vec2(0.82, 0.57), 0.19 * swellScale, 36.0, 0.88, uTime, gTangent, gBinormal);
        disp += gerstnerWave(wPosRaw.xz, vec2(-0.48, 0.88), 0.16 * swellScale, 21.0, 1.05, uTime, gTangent, gBinormal);
        disp += gerstnerWave(wPosRaw.xz, vec2(0.28, -0.96), 0.12 * swellScale, 12.5, 1.25, uTime, gTangent, gBinormal);
        disp += gerstnerWave(wPosRaw.xz, vec2(0.95, -0.31), 0.09 * swellScale, 6.8,  1.45, uTime, gTangent, gBinormal);

        objectNormal = normalize(cross(gBinormal, gTangent));
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */`
        #include <begin_vertex>
        transformed += disp;
        vWaveCrest = smoothstep(0.65, 2.05, disp.y);
        vCoastFoam = aCoastProximity;
        vWorldOceanPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */`
        #include <common>
        uniform float uTime;
        uniform float uVoidFactor;
        varying float vWaveCrest;
        varying float vCoastFoam;
        varying vec3 vWorldOceanPos;

        float surfHash(vec2 p) {
          p = fract(p * vec2(234.12, 567.89));
          p += dot(p, p + 19.3);
          return fract(p.x * p.y);
        }
        float surfNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(surfHash(i), surfHash(i + vec2(1.0, 0.0)), u.x),
            mix(surfHash(i + vec2(0.0, 1.0)), surfHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */`
        #include <color_fragment>
        float foamTex = surfNoise(vWorldOceanPos.xz * 0.55 + vec2(uTime * 0.28, -uTime * 0.21)) * 0.6
                      + surfNoise(vWorldOceanPos.xz * 1.85 - vec2(uTime * 0.42, uTime * 0.29)) * 0.4;
        float crestFoam = smoothstep(0.48, 0.90, vWaveCrest * 0.72 + foamTex * 0.38) * vWaveCrest * 0.45;
        float shoreWave = sin(vCoastFoam * 22.0 - uTime * 2.8 + foamTex * 4.5) * 0.5 + 0.5;
        float shoreFoam = smoothstep(0.32, 0.92, vCoastFoam * 0.85 + shoreWave * 0.32) * smoothstep(0.35, 0.78, foamTex) * vCoastFoam;
        float totalFoam = clamp((crestFoam + shoreFoam) * (1.0 - uVoidFactor), 0.0, 0.72);

        // Cold deep slate-navy seawater -> broken cold seafoam
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.46, 0.54), totalFoam);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */`
        #include <roughnessmap_fragment>
        // Break broad glossy pools into shifting choppy pockets of wind-roughened water (0.26..0.54)
        float microChop = surfNoise(vWorldOceanPos.xz * 1.15 + vec2(-uTime * 0.35, uTime * 0.22));
        roughnessFactor = clamp(roughnessFactor + microChop * 0.22 + vWaveCrest * 0.14 + vCoastFoam * 0.35, 0.24, 0.78);
        `
      );
  };
  material.customProgramCacheKey = () => 'horror-gerstner-ocean-v2';
}

/**
 * 3. Wind-Rippled Tattered Sail Vertex Displacement Hook
 */
export function enhanceSailMaterial(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */`
        #include <begin_vertex>
        float billow = sin(uv.y * 3.14159);
        float flutter = sin(uv.x * 7.0 + uv.y * 4.0 + uTime * 3.4) * 0.35 * billow;
        transformed.x += (billow * 1.15 + flutter);
        `
      );
  };
  material.customProgramCacheKey = () => 'ghost-sail-wind-v1';
}

/**
 * 4. Soft Volumetric Lighthouse Light Beam Shader (No Hard Cone Triangle Edges)
 */
export function createVolumetricBeamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uColor: { value: new THREE.Color(0xffe19c) },
      uIntensity: { value: 0.42 },
      uTime: { value: 0.0 }
    },
    vertexShader: /* glsl */`
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;

      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        // Edge-softening Fresnel falloff (fades smoothly to zero along cone silhouettes)
        float fresnel = pow(abs(dot(n, v)), 2.2);

        // Longitudinal attenuation from lens tip outward (vUv.y == 1 at base or tip depending on cone orientation)
        // ConeGeometry has vUv.y = 1.0 at apex, 0.0 at open base
        float axial = smoothstep(0.0, 0.96, vUv.y);
        float nearPinch = smoothstep(1.0, 0.94, vUv.y);

        // Subtle drifting fog wisps moving through the light shaft
        float dust = 0.85 + 0.15 * sin(vUv.y * 18.0 - uTime * 1.8 + vUv.x * 12.56);

        float alpha = fresnel * pow(axial, 1.4) * nearPinch * dust * uIntensity;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.65));
      }
    `
  });
}

/**
 * 5. Post-Processing Filmic Horror Grading + Chromatic Aberration + CRT Glitch Pass
 */
export const CinematicHorrorShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0.0 },
    uGlitch: { value: 0.0 },
    uVignette: { value: 0.40 },
    uGrain: { value: 0.018 },
    uTintCold: { value: new THREE.Color(0.86, 0.93, 1.02) }
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGlitch;
    uniform float uVignette;
    uniform float uGrain;
    uniform vec3 uTintCold;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 uv = vUv;

      // Subtle CRT horizontal tear jitter during horror spikes / Scene 12
      if (uGlitch > 0.01) {
        float row = floor(uv.y * 140.0);
        float tear = step(0.92 - uGlitch * 0.25, rand(vec2(row, floor(uTime * 18.0))));
        uv.x += tear * (rand(vec2(row, uTime)) - 0.5) * 0.06 * uGlitch;
      }

      // Chromatic aberration stronger near frame borders + glitch pulses
      vec2 fromCenter = uv - 0.5;
      float distSq = dot(fromCenter, fromCenter);
      float ca = (0.0012 + uGlitch * 0.012) * (0.4 + distSq * 1.8);

      float r = texture2D(tDiffuse, uv + vec2(ca, 0.0)).r;
      float g = texture2D(tDiffuse, uv).g;
      float b = texture2D(tDiffuse, uv - vec2(ca, 0.0)).b;
      vec3 col = vec3(r, g, b);

      // Desaturate slightly and cool shadows for Atlantic storm look
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(luma), col, 0.86);
      col *= mix(uTintCold, vec3(1.0), smoothstep(0.15, 0.85, luma));

      // Scanline overlay when CRT glitch builds
      if (uGlitch > 0.02) {
        float scan = sin(uv.y * 920.0 + uTime * 20.0) * 0.5 + 0.5;
        col *= 1.0 - (uGlitch * 0.22 * scan);
      }

      // Film grain
      float grainVal = (rand(uv + fract(uTime)) - 0.5) * uGrain;
      col += grainVal;

      // Soft cinematic lens vignette
      float vig = smoothstep(0.92, 0.25, length(fromCenter) * (1.1 + uVignette * 0.4));
      col *= mix(1.0 - uVignette * 0.72, 1.0, vig);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `
};
