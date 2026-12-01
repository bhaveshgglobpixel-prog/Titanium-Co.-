import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  BrushedTitaniumMaps,
  ChocolateWoodMaps,
  createBrushedTitaniumMaps,
  createChocolateWoodMaps,
  createForgeEmberTexture,
  createForgeEnvironment,
  createRawTitaniumSpongeMaps,
  createSteelMandrelMaps,
  RawTitaniumSpongeMaps,
  SteelMandrelMaps,
} from './proceduralTextures';
import { createTitaniumRing, TitaniumRingAsset } from './createTitaniumRing';

export interface HandOverlayFrame {
  visible: boolean;
  /** Viewport normalized coordinates [0..1] where the steel tweezer tips should sit */
  tipScreenX: number;
  tipScreenY: number;
  /** 0..1 opacity for smooth entry/exit */
  opacity: number;
  /** Subtle wrist rotation in degrees during carry, seating, and release */
  rotationDeg: number;
  /** Subtle release pull-back along tweezer axis (px factor) */
  scale: number;
  /** 0..1 sparkle burst right when diamond clicks into the 4 titanium prongs */
  seatFlash: number;
}

export interface TitaniumProcessTelemetry {
  progress: number;
  activeStep: number; // 0..4
  ringPhase: 'none' | 'mandrel' | 'quenched' | 'prongs' | 'setting' | 'diamond';
  temperatureC: number;
  heatIntensity: number; // 0..1
  showTempHud: boolean;
  hand: HandOverlayFrame;
}

export interface TitaniumProcessController {
  update: (
    progress: number,
    elapsedSec: number,
    pointerX: number,
    pointerY: number
  ) => TitaniumProcessTelemetry;
  setPrimaryTheme: (primaryHex: number, bounceHex: number) => void;
  resize: (width: number, height: number) => void;
  render: () => void;
  dispose: () => void;
}

interface CrystalSpec {
  mesh: THREE.Mesh;
  restPos: THREE.Vector3;
  meltPos: THREE.Vector3;
  baseScale: THREE.Vector3;
  restRot: THREE.Euler;
  phase: number;
  delay: number;
}

interface LiquidBeadSpec {
  mesh: THREE.Mesh;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  baseRadius: number;
  delay: number;
  phase: number;
}

const BENCH_Y = 0.0;
// Small, slender brushed stainless-steel US 0-13 mandrel (Size 6 at x = 0) matching the uploaded
// Stainless Steel Ring Mandrel Gallery 1:1, matched coaxially to the genuinely small titanium ring!
const FORGED_RING_SCALE = 0.156;
const FINAL_SMALL_RING_SCALE = 0.142;
const MANDREL_WRAP_RADIUS = 0.136;
const MANDREL_TAPER_SLOPE = 0.072;
const MANDREL_CENTER_Y = BENCH_Y + 0.34;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes physically authentic Grade-5 Ti-6Al-4V forging temperatures (°C)
 * continuously across all stages.
 */
export function evaluateProcessTemperature(p: number): number {
  const c = clamp01(p);
  if (c < 0.09) return 22;
  if (c < 0.21) return Math.round(THREE.MathUtils.lerp(22, 820, smoothstep(0.09, 0.21, c)));
  if (c < 0.31) return Math.round(THREE.MathUtils.lerp(820, 1668, smoothstep(0.21, 0.31, c)));
  if (c < 0.45) return 1668;
  if (c < 0.51) return Math.round(THREE.MathUtils.lerp(1668, 1080, smoothstep(0.45, 0.51, c)));
  if (c < 0.68) return 1080;
  if (c < 0.77) return Math.round(THREE.MathUtils.lerp(1080, 24, smoothstep(0.68, 0.77, c)));
  return 24;
}

/**
 * Creates razor-sharp angular crystalline raw Titanium sponge fragments matching real
 * Kroll-process crystalline titanium clusters (sharp flat metallic facets & fractured edges).
 */
function createCrystallineTitaniumGeometry(seedOffset: number): THREE.BufferGeometry {
  const geo = new THREE.OctahedronGeometry(1.0, 2);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();

  const pos = nonIndexed.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const qx = Math.round(v.x * 18) / 18;
    const qy = Math.round(v.y * 18) / 18;
    const qz = Math.round(v.z * 18) / 18;

    const ridge1 = Math.abs(
      Math.sin(qx * 6.8 + qy * 9.3 + qz * 7.7 + seedOffset * 4.17)
    );
    const ridge2 =
      Math.cos(qx * 11.4 - qz * 10.2 + seedOffset * 2.91) *
      Math.sin(qy * 8.6 + qx * 5.2 + seedOffset * 6.3);
    const disp = 0.68 + ridge1 * 0.44 + ridge2 * 0.22;

    v.multiplyScalar(disp);
    // Elongate crystal plates slightly for authentic jagged dendritic titanium look
    v.x *= 1.16;
    v.y *= 0.86;
    if (v.y < -0.46) {
      v.y = -0.46 + (v.y + 0.46) * 0.22;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Builds a high-subdivision sculpted surface-tension liquid titanium puddle geometry:
 * Flat grounded bottom, rounded liquid meniscus rim (authentic liquid metal contact angle > 90°),
 * and gently domed upper fluid surface ready for live GLSL capillary ripple & convective wave displacement.
 */
function createMoltenLiquidPuddleGeometry(): THREE.BufferGeometry {
  const radialRings = 34;
  const angularSegs = 68;
  const profilePts: THREE.Vector2[] = [];

  for (let i = 0; i <= radialRings; i++) {
    const t = i / radialRings; // 0 = top center -> 1 = bottom center
    if (t <= 0.62) {
      // Smooth fluid top dome (r: 0 -> 0.94, y: 0.24 -> 0.14)
      const u = t / 0.62;
      const r = u * 0.94;
      const y = 0.245 - 0.105 * Math.pow(u, 2.35);
      profilePts.push(new THREE.Vector2(Math.max(0.0001, r), y));
    } else if (t <= 0.88) {
      // Rounded liquid surface-tension meniscus curve (bulges out to r = 1.0 then tucks cleanly under!)
      const u = (t - 0.62) / 0.26;
      const ang = u * Math.PI * 0.92;
      const r = 0.91 + Math.sin(ang) * 0.095 - Math.max(0, u - 0.62) * 0.16;
      const y = 0.072 + Math.cos(ang) * 0.068;
      profilePts.push(new THREE.Vector2(Math.max(0.001, r), Math.max(0.002, y)));
    } else {
      // Grounded base closing cleanly underneath
      const u = (t - 0.88) / 0.12;
      const r = THREE.MathUtils.lerp(0.82, 0.0001, u);
      profilePts.push(new THREE.Vector2(r, 0.002));
    }
  }

  const geo = new THREE.LatheGeometry(profilePts, angularSegs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the exact slender brushed stainless-steel US 0..13 Ring Sizing Mandrel matching the
 * uploaded Stainless Steel Ring Mandrel Gallery silhouette 1:1:
 * - Graceful 2x conical brushed-steel shaft (`x = -0.64..+0.72`, 72.3% of length) from rounded nose tip (0)
 *   through Size 6 wrap station (`x = 0.0`, r = MANDREL_WRAP_RADIUS) up to Size 13 / US shoulder
 * - Crisp stepped collar transitioning into the sculpted concave mirror-chrome pinched neck & flared
 *   ergonomic handle (`x = +0.72..+1.24`, 27.7% of length) with emerald-green/yellow end cap!
 */
function createHalfJewelerMandrelGeometry(): THREE.BufferGeometry {
  const xStart = -0.64;
  const handleStartX = 0.72;
  const xEnd = 1.24;
  const rAtZero = MANDREL_WRAP_RADIUS;

  const profilePts: THREE.Vector2[] = [];
  const noseShoulderX = xStart + 0.078;
  const noseR = rAtZero + MANDREL_TAPER_SLOPE * noseShoulderX;
  const domeSteps = 16;
  for (let i = 0; i <= domeSteps; i++) {
    const t = i / domeSteps;
    const ang = t * (Math.PI * 0.5);
    const px = noseShoulderX - Math.cos(ang) * 0.078;
    const pr = Math.sin(ang) * noseR;
    profilePts.push(new THREE.Vector2(Math.max(0.0001, pr), px));
  }

  // Slender straight-tapered brushed stainless-steel US 0..13 sizing cone (real ~2x taper from 0 to 13 US)
  const shaftSteps = 48;
  for (let i = 1; i <= shaftSteps; i++) {
    const t = i / shaftSteps;
    const px = THREE.MathUtils.lerp(noseShoulderX, handleStartX, t);
    const pr = rAtZero + MANDREL_TAPER_SLOPE * px;
    profilePts.push(new THREE.Vector2(pr, px));
  }

  // Iconic sculpted mirror-chrome contoured handle: crisp shoulder bevel -> deep concave pinched waist
  // -> smooth ergonomic grip swell -> rounded chrome butt & green/yellow end cap!
  const collarBaseR = rAtZero + MANDREL_TAPER_SLOPE * handleStartX;
  const handleSteps = 34;
  for (let i = 1; i <= handleSteps; i++) {
    const t = i / handleSteps;
    const px = THREE.MathUtils.lerp(handleStartX, xEnd, t);
    let pr: number;
    if (t < 0.06) {
      // Crisp beveled metallic collar step below "US"
      const u = t / 0.06;
      pr = collarBaseR * (1.0 - 0.045 * u);
    } else if (t < 0.28) {
      // Deep sleek concave chrome neck pinch (signature silhouette in uploaded photo!)
      const u = (t - 0.06) / 0.22;
      const s = u * u * (3 - 2 * u);
      pr = THREE.MathUtils.lerp(collarBaseR * 0.955, collarBaseR * 0.695, s);
    } else if (t < 0.88) {
      // Graceful outward-flaring mirror-chrome palm handle
      const u = (t - 0.28) / 0.60;
      const s = Math.pow(u, 0.88);
      pr = THREE.MathUtils.lerp(collarBaseR * 0.695, collarBaseR * 1.03, s);
    } else {
      // Smooth rounded chrome butt into flat recessed green-and-yellow end cap
      const u = (t - 0.88) / 0.12;
      const round = Math.cos(u * Math.PI * 0.5);
      pr = collarBaseR * 1.03 * (0.24 + 0.76 * round);
    }
    profilePts.push(new THREE.Vector2(Math.max(0.0001, pr), px));
  }
  profilePts.push(new THREE.Vector2(0.0001, xEnd + 0.006));

  const radialSegs = 72;
  const geo = new THREE.LatheGeometry(profilePts, radialSegs);
  geo.rotateZ(-Math.PI / 2);

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
  const totalLen = xEnd - xStart;

  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    const pz = posAttr.getZ(i);
    const u = clamp01((px - xStart) / totalLen);
    const theta = Math.atan2(py, pz);
    const v = (theta + Math.PI) / (Math.PI * 2);
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

interface DynamicWrapBand {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  heatUniform: { value: number };
  updateWrap: (wrapAngleRad: number, thicknessScale: number) => void;
  dispose: () => void;
}

/**
 * Taper-aware, zero-GC procedural open comfort-fit hot Grade-5 Titanium band
 * that hugs the exact tapered exterior of the upper-half ring mandrel at Size 9 | 49
 * without ever clipping into the steel cone, wrapping symmetrically from bottom (theta = 0)
 * up both sides to seamless closure at 12 o'clock (theta = ±PI).
 */
function createMandrelWrapBand(
  mandrelRadius: number,
  taperSlope: number,
  titaniumMaps: BrushedTitaniumMaps
): DynamicWrapBand {
  const arcSegs = 72;
  const profileSegs = 16;
  const cols = profileSegs + 1;
  const rows = arcSegs + 1;
  const bodyVerts = rows * cols;
  const totalVerts = bodyVerts + 2;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const tipWeights = new Float32Array(totalVerts);

  const profCos = new Float32Array(cols);
  const profSin = new Float32Array(cols);
  for (let j = 0; j < cols; j++) {
    const phi = (j / profileSegs) * Math.PI * 2;
    profCos[j] = Math.cos(phi);
    profSin[j] = Math.sin(phi);
  }

  for (let i = 0; i < rows; i++) {
    const u = i / arcSegs;
    const s = u * 2 - 1;
    const absS = Math.abs(s);
    for (let j = 0; j < cols; j++) {
      const idx = i * cols + j;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = j / profileSegs;
      tipWeights[idx] = absS;
    }
  }
  const capStartIdx = bodyVerts;
  const capEndIdx = bodyVerts + 1;
  tipWeights[capStartIdx] = 1.0;
  tipWeights[capEndIdx] = 1.0;
  uvs[capStartIdx * 2] = 0;
  uvs[capStartIdx * 2 + 1] = 0.5;
  uvs[capEndIdx * 2] = 1;
  uvs[capEndIdx * 2 + 1] = 0.5;

  const indices: number[] = [];
  for (let i = 0; i < arcSegs; i++) {
    for (let j = 0; j < profileSegs; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }
  for (let j = 0; j < profileSegs; j++) {
    indices.push(capStartIdx, j, j + 1);
  }
  const lastRowOffset = arcSegs * cols;
  for (let j = 0; j < profileSegs; j++) {
    indices.push(capEndIdx, lastRowOffset + j + 1, lastRowOffset + j);
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const normAttr = new THREE.BufferAttribute(normals, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  normAttr.setUsage(THREE.DynamicDrawUsage);

  geo.setAttribute('position', posAttr);
  geo.setAttribute('normal', normAttr);
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aTipWeight', new THREE.BufferAttribute(tipWeights, 1));
  geo.setIndex(indices);

  const heatUniform = { value: 1.0 };

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xe2e7f0),
    map: titaniumMaps.albedoMap,
    roughnessMap: titaniumMaps.roughnessMap,
    metalness: 0.88,
    roughness: 0.18,
    envMapIntensity: 1.75,
    emissive: new THREE.Color(0xe85a12),
    emissiveIntensity: 0.22,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBandHeat = heatUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         attribute float aTipWeight;
         varying float vTipWeight;
         varying vec3 vBandWorldPos;
         varying vec3 vBandWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vTipWeight = aTipWeight;
         vec4 bw = modelMatrix * vec4(transformed, 1.0);
         vBandWorldPos = bw.xyz;
         vBandWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uBandHeat;
         varying float vTipWeight;
         varying vec3 vBandWorldPos;
         varying vec3 vBandWorldNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // Luminous real silver Grade-5 Titanium with subtle champagne-violet heat tint (NEVER black!)
         vec3 brightTi = vec3(0.86, 0.89, 0.94);
         vec3 warmTint = vec3(0.92, 0.78, 0.64);
         float hazBand = smoothstep(0.15, 0.55, vTipWeight);
         diffuseColor.rgb = mix(brightTi, warmTint, hazBand * uBandHeat * 0.45);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         if (uBandHeat > 0.005) {
           vec3 bv = normalize(cameraPosition - vBandWorldPos);
           float bFres = pow(1.0 - max(dot(normalize(vBandWorldNormal), bv), 0.0), 2.1);
           float tipBoost = smoothstep(0.24, 0.96, vTipWeight);
           vec3 deepForge = vec3(0.76, 0.24, 0.03);
           vec3 midForge = vec3(0.96, 0.48, 0.10);
           vec3 tipAmber = vec3(1.0, 0.76, 0.34);
           vec3 glowCol = mix(deepForge, midForge, tipBoost * 0.85);
           glowCol = mix(glowCol, tipAmber, smoothstep(0.68, 1.0, vTipWeight) * 0.78);
           totalEmissiveRadiance = glowCol * uBandHeat * (0.34 + tipBoost * 0.78 + bFres * 0.28);
         }`
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  let lastWrapAngle = -1;
  let lastThickness = -1;

  const updateWrap = (wrapAngleRad: number, thicknessScale: number) => {
    const clampedWrap = Math.max(0.06, Math.min(Math.PI, wrapAngleRad));
    if (
      Math.abs(clampedWrap - lastWrapAngle) < 0.0005 &&
      Math.abs(thicknessScale - lastThickness) < 0.002
    ) {
      return;
    }
    lastWrapAngle = clampedWrap;
    lastThickness = thicknessScale;

    const baseThick = 0.020 * thicknessScale;
    const baseHalfW = 0.019 * thicknessScale;
    const closeFactor = smoothstep(2.15, 2.96, clampedWrap);

    for (let i = 0; i < rows; i++) {
      const s = (i / arcSegs) * 2 - 1;
      const absS = Math.abs(s);
      const theta = s * clampedWrap;

      const radY = -Math.cos(theta);
      const radZ = Math.sin(theta);

      const isFusing = smoothstep(2.96, Math.PI, clampedWrap);
      const tipTaper =
        1.0 - smoothstep(0.76, 1.0, absS) * (0.30 - closeFactor * 0.14) * (1 - isFusing);
      const crownSwell =
        1.0 + smoothstep(0.66, 0.95, absS) * closeFactor * 0.24 * (1 - isFusing);

      const radialThick = baseThick * crownSwell * (0.86 + 0.14 * tipTaper);
      const halfAxialW = baseHalfW * tipTaper;

      for (let j = 0; j < cols; j++) {
        const cosP = profCos[j];
        const sinP = profSin[j];

        const xSign = sinP >= 0 ? 1 : -1;
        const localX = xSign * Math.pow(Math.abs(sinP), 0.88) * halfAxialW;

        const rInner = mandrelRadius + taperSlope * Math.max(localX, 0) + 0.005;

        let localR: number;
        if (cosP >= 0) {
          localR = rInner + radialThick * (0.34 + 0.66 * Math.pow(cosP, 0.82));
        } else {
          localR = rInner + radialThick * (0.34 * (1 - Math.pow(-cosP, 1.32)));
        }

        const idx = i * cols + j;
        positions[idx * 3] = localX;
        positions[idx * 3 + 1] = radY * localR;
        positions[idx * 3 + 2] = radZ * localR;

        const nx = sinP;
        const ny = radY * cosP;
        const nz = radZ * cosP;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        normals[idx * 3] = nx / nLen;
        normals[idx * 3 + 1] = ny / nLen;
        normals[idx * 3 + 2] = nz / nLen;
      }
    }

    const setCap = (capVertIdx: number, signS: number) => {
      const theta = signS * clampedWrap;
      const radY = -Math.cos(theta);
      const radZ = Math.sin(theta);
      const midR = mandrelRadius + 0.005 + baseThick * 0.5;
      positions[capVertIdx * 3] = 0;
      positions[capVertIdx * 3 + 1] = radY * midR;
      positions[capVertIdx * 3 + 2] = radZ * midR;
      const ty = Math.sin(theta) * signS;
      const tz = Math.cos(theta) * signS;
      normals[capVertIdx * 3] = 0;
      normals[capVertIdx * 3 + 1] = ty;
      normals[capVertIdx * 3 + 2] = tz;
    };
    setCap(capStartIdx, -1);
    setCap(capEndIdx, 1);

    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;
  };

  updateWrap(0.1, 1.0);

  return {
    mesh,
    material: mat,
    heatUniform,
    updateWrap,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Custom GLSL Physically-Inspired Liquid Molten Titanium ShaderMaterial:
 * - Organic amoeboid surface-tension contour + live capillary fluid ripples & perturbed normals
 * - True metallic liquid-mercury specular reflection bands (`reflect(-V, N)`) gliding across waves
 * - Saturated fiery molten copper-orange & liquid amber convection currents (strictly calibrated so
 *   ACES tone mapping NEVER bleaches the liquid into chalky flat white plastic!)
 */
function createMoltenLiquidMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
      uFluidity: { value: 1.0 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFluidity;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying float vWaveHeight;

      // Multi-directional liquid-metal capillary ripples & slow boiling swells
      float liquidWave(vec2 xz, float t) {
        float r = length(xz);
        float w1 = sin(r * 16.5 - t * 3.4) * 0.014;
        float w2 = sin(xz.x * 13.0 + xz.y * 9.5 + t * 2.6) * 0.009;
        float w3 = cos(xz.x * 10.5 - xz.y * 14.5 - t * 3.0) * 0.0075;
        float w4 = sin((xz.x * 6.0) * (xz.y * 6.0) + t * 2.1) * 0.005;
        return (w1 + w2 + w3 + w4);
      }

      void main() {
        vec3 pos = position;
        float topMask = smoothstep(0.02, 0.14, pos.y);
        float radial = length(pos.xz);
        float radialEdge = 1.0 - smoothstep(0.75, 1.02, radial);
        float waveMask = topMask * (0.35 + 0.65 * radialEdge) * uFluidity;

        // Organic flowing amoeboid puddle lobes (never looks like a stiff geometric disc!)
        float ang = atan(pos.z, pos.x);
        float organicLobe =
          (sin(ang * 3.0 + uTime * 0.85) * 0.065 +
           cos(ang * 5.0 - uTime * 1.15) * 0.036 +
           sin(ang * 2.0 - uTime * 0.55) * 0.048) * smoothstep(0.15, 0.7, radial) * uFluidity;
        vec2 radDir = normalize(pos.xz + vec2(0.0001));
        pos.xz += radDir * organicLobe;

        float h = liquidWave(pos.xz, uTime) * waveMask;
        pos.y += h;

        // Sharp finite-difference normal perturbation so studio reflections glide visibly over every ripple!
        float eps = 0.022;
        float hx = liquidWave(pos.xz + vec2(eps, 0.0), uTime) * waveMask;
        float hz = liquidWave(pos.xz + vec2(0.0, eps), uTime) * waveMask;
        vec3 n = normalize(normal + vec3((h - hx) / eps, 0.0, (h - hz) / eps) * 1.35);

        vLocalPos = pos;
        vWaveHeight = h;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * n);

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      uniform float uOpacity;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying float vWaveHeight;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += amp * noise2D(p);
          p = rot * p * 2.06;
          amp *= 0.5;
        }
        return v;
      }

      // Procedural mirror-glossy studio lightdome reflection for authentic heavy liquid-metal shine!
      vec3 sampleLiquidMetalEnv(vec3 R) {
        vec3 d = normalize(R);
        float az = atan(d.z, d.x);
        float el = asin(clamp(d.y, -1.0, 1.0));

        // Bright architectural studio light-strips & warm liquid-silver horizon gradient
        vec3 horizon = vec3(0.76, 0.66, 0.58);
        vec3 zenith = vec3(0.95, 0.97, 1.0);
        vec3 env = mix(horizon, zenith, smoothstep(-0.15, 0.85, d.y));

        // Crisp mirror reflection ribbons across undulating liquid waves (makes liquid motion unmistakable!)
        float strip1 = smoothstep(0.62, 0.92, sin(az * 3.0 + el * 4.5));
        float strip2 = smoothstep(0.72, 0.96, cos(az * 5.0 - el * 3.0));
        env += vec3(0.55, 0.52, 0.48) * strip1 + vec3(0.45, 0.48, 0.54) * strip2;

        // Subtle cool steel troughs between reflection bands (gives liquid chrome depth without black!)
        float trough = smoothstep(0.25, 0.85, -sin(az * 3.0 + el * 4.5));
        env *= mix(1.0, 0.52, trough);
        return env;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.6);

        // Domain-warped swirling liquid convection streams flowing dynamically in real time
        vec2 uv = vLocalPos.xz * 3.4;
        float t = uTime * 0.62;
        vec2 warp = vec2(
          fbm(uv + vec2(t * 0.72, -t * 0.48)),
          fbm(uv + vec2(-t * 0.58, t * 0.82) + vec2(4.2, 1.7))
        );
        float flow1 = fbm(uv * 1.45 + warp * 2.15 - vec2(0.0, t * 0.42));
        float flow2 = fbm(uv * 2.8 - warp * 1.65 + vec2(t * 0.48, t * 0.28));

        float radial = length(vLocalPos.xz);
        float centerHeat = 1.0 - smoothstep(0.18, 1.02, radial);

        // Real liquid molten titanium optical mix:
        // 1. Mirror-glossy liquid silver-titanium metallic reflection (gives genuine WET LIQUID METAL feel!)
        vec3 liquidMetalRefl = sampleLiquidMetalEnv(R) * vec3(0.96, 0.82, 0.70);

        // 2. Rich saturated incandescent molten copper-orange & amber currents (NEVER chalky white plastic!)
        vec3 deepCopper = vec3(0.62, 0.14, 0.02);
        vec3 moltenOrange = vec3(0.98, 0.36, 0.04);
        vec3 moltenAmber = vec3(1.0, 0.68, 0.16);
        vec3 brightGoldCrest = vec3(1.0, 0.88, 0.56);

        float magmaField = clamp(flow1 * 0.72 + flow2 * 0.34 + centerHeat * 0.28 + vWaveHeight * 14.0, 0.0, 1.0);
        vec3 moltenGlow = mix(deepCopper, moltenOrange, smoothstep(0.16, 0.48, magmaField));
        moltenGlow = mix(moltenGlow, moltenAmber, smoothstep(0.46, 0.78, magmaField));
        moltenGlow = mix(moltenGlow, brightGoldCrest, smoothstep(0.78, 0.97, magmaField));

        // Combine liquid metallic reflection + molten incandescence so surface reads as HEAVY GLOSSY LIQUID TITANIUM
        float liquidMirrorFactor = mix(0.44, 0.72, fresnel) * (1.0 - smoothstep(0.68, 0.96, magmaField) * 0.45);
        vec3 col = mix(moltenGlow * (0.72 + 0.32 * uHeat), liquidMetalRefl * 0.95, liquidMirrorFactor);

        // Crisp pinpoint wet specular glints strictly on liquid ripple crests (never floods whole puddle white!)
        vec3 L1 = normalize(vec3(0.42, 0.85, 0.38));
        vec3 L2 = normalize(vec3(-0.58, 0.72, 0.38));
        float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 110.0) * 1.15;
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 85.0) * 0.72;
        col += vec3(1.0, 0.94, 0.82) * (spec1 + spec2);

        // Subtle glowing liquid-orange meniscus rim right around the surface-tension boundary
        float meniscusGlow = smoothstep(0.62, 0.98, radial) * (1.0 - smoothstep(0.98, 1.08, radial));
        col += vec3(0.95, 0.38, 0.06) * meniscusGlow * 0.32;

        gl_FragColor = vec4(col, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

/**
 * Builds the 3D scene for the complete scroll-scrubbed Real Grade-5 Titanium
 * Ring Manufacturing Journey:
 * - Stage 01: Real stamped "FINE TITANIUM .999" bullion bar + sharp crystalline raw titanium sponge cluster
 * - Stage 02–03: Thermal oxide tint -> 1,668 °C live-rippling liquid molten titanium pool & coalescing liquid droplets
 * - Stage 04: Sleek UPPER-HALF ("aadha") JewelTech-style tapered ring mandrel (No. 1..18 / U 41..58) with ring wrapping at Size 9 | 49
 * - Stage 05: Quenched satin Grade-5 Titanium ring -> rising 4-prong basket -> real master jeweler's hand setting the 58-facet diamond!
 */
export function createTitaniumProcessScene(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  initialWidth: number,
  initialHeight: number
): TitaniumProcessController {
  const scene = new THREE.Scene();
  // Warm rich atelier espresso-walnut backdrop (ZERO harsh pitch black!)
  const bgColor = new THREE.Color(0x211814);
  scene.background = bgColor;
  scene.fog = new THREE.Fog(0x211814, 7.8, 19.5);

  let viewportWidth = initialWidth;
  const camera = new THREE.PerspectiveCamera(
    36,
    initialWidth / Math.max(initialHeight, 1),
    0.1,
    60
  );
  camera.position.set(0.0, 1.98, 2.74);

  const disposables: { dispose: () => void }[] = [];

  const envMap = createForgeEnvironment(renderer);
  scene.environment = envMap;
  disposables.push(envMap);

  const maxAnisotropy = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
  const woodMaps: ChocolateWoodMaps = createChocolateWoodMaps(maxAnisotropy);
  const spongeMaps: RawTitaniumSpongeMaps = createRawTitaniumSpongeMaps(maxAnisotropy);
  const titaniumMaps: BrushedTitaniumMaps = createBrushedTitaniumMaps(maxAnisotropy);
  const mandrelMaps: SteelMandrelMaps = createSteelMandrelMaps(maxAnisotropy);
  const emberTex = createForgeEmberTexture();
  disposables.push(woodMaps, spongeMaps, titaniumMaps, mandrelMaps, emberTex);

  // =========================================================================
  // 1. HORIZONTAL-GRAIN WARM WALNUT JEWELER'S WORKBENCH
  // =========================================================================
  const tableGeo = new THREE.PlaneGeometry(24, 8.2);
  tableGeo.rotateX(-Math.PI / 2);
  disposables.push(tableGeo);

  woodMaps.albedoMap.repeat.set(3.2, 2.2);
  woodMaps.roughnessMap.repeat.set(3.2, 2.2);
  woodMaps.bumpMap.repeat.set(3.2, 2.2);

  const tableMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xf0d6bc),
    map: woodMaps.albedoMap,
    roughnessMap: woodMaps.roughnessMap,
    bumpMap: woodMaps.bumpMap,
    bumpScale: 0.016,
    metalness: 0.02,
    roughness: 0.80,
    envMapIntensity: 0.48,
    transparent: true,
    opacity: 1,
  });
  disposables.push(tableMat);

  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.receiveShadow = !isSoftwareGl;
  tableMesh.position.set(0, BENCH_Y, 1.35);
  scene.add(tableMesh);

  // Warm radiant heat pool cast onto the wood workbench beneath liquid molten titanium
  const heatPoolGeo = new THREE.PlaneGeometry(4.0, 2.9);
  heatPoolGeo.rotateX(-Math.PI / 2);
  disposables.push(heatPoolGeo);

  const heatPoolMat = new THREE.MeshBasicMaterial({
    map: emberTex,
    color: new THREE.Color(0xff7b26),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(heatPoolMat);

  const heatPoolMesh = new THREE.Mesh(heatPoolGeo, heatPoolMat);
  heatPoolMesh.position.set(0, BENCH_Y + 0.005, 0);
  scene.add(heatPoolMesh);

  // Soft dark contact-shadow disc beneath workpieces
  const contactDiscGeo = new THREE.CircleGeometry(1.2, 48);
  contactDiscGeo.rotateX(-Math.PI / 2);
  disposables.push(contactDiscGeo);

  const contactDiscMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0.58 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = 1.0 - smoothstep(0.08, 1.0, d);
        gl_FragColor = vec4(0.03, 0.015, 0.008, a * a * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  disposables.push(contactDiscMat);

  const contactDisc = new THREE.Mesh(contactDiscGeo, contactDiscMat);
  contactDisc.position.set(0, BENCH_Y + 0.002, 0);
  scene.add(contactDisc);

  // =========================================================================
  // 2. STAGE 01–02: REAL STAMPED "FINE TITANIUM .999" INGOT + CRYSTALLINE TITANIUM CLUSTER
  // =========================================================================
  const feedstockGroup = new THREE.Group();
  scene.add(feedstockGroup);

  const feedstockHeatUniform = { value: 0 };

  const applyTitaniumThermalShader = (mat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFeedHeat = feedstockHeatUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vFeedWorldPos;
           varying vec3 vFeedWorldNormal;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vec4 fwp = modelMatrix * vec4(transformed, 1.0);
           vFeedWorldPos = fwp.xyz;
           vFeedWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uFeedHeat;
           varying vec3 vFeedWorldPos;
           varying vec3 vFeedWorldNormal;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           // Authentic Grade-5 Titanium thermal oxide iridescence (champagne straw -> violet -> steel blue)
           if (uFeedHeat > 0.03) {
             float oxide = smoothstep(0.03, 0.34, uFeedHeat) * (1.0 - smoothstep(0.42, 0.80, uFeedHeat));
             float band = fract(vFeedWorldPos.x * 2.4 + vFeedWorldPos.z * 2.1 + vFeedWorldPos.y * 4.5);
             vec3 tiStraw = vec3(0.90, 0.78, 0.56);
             vec3 tiViolet = vec3(0.56, 0.50, 0.82);
             vec3 tiBlue = vec3(0.46, 0.66, 0.92);
             vec3 tiOxide = mix(tiStraw, tiViolet, smoothstep(0.15, 0.52, band));
             tiOxide = mix(tiOxide, tiBlue, smoothstep(0.52, 0.88, band));
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * tiOxide * 1.15, oxide * 0.72);
           }`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           if (uFeedHeat > 0.14) {
             vec3 fv = normalize(cameraPosition - vFeedWorldPos);
             float fFres = pow(1.0 - max(dot(normalize(vFeedWorldNormal), fv), 0.0), 2.0);
             float glowAmt = smoothstep(0.14, 1.0, uFeedHeat);
             vec3 cherryGlow = vec3(0.88, 0.26, 0.04);
             vec3 moltenGlow = vec3(0.98, 0.56, 0.14);
             vec3 amberHot = vec3(1.0, 0.78, 0.36);
             vec3 col = mix(cherryGlow, moltenGlow, smoothstep(0.28, 0.74, glowAmt));
             col = mix(col, amberHot, smoothstep(0.72, 1.0, glowAmt));
             totalEmissiveRadiance += col * glowAmt * (0.48 + fFres * 0.52);
           }`
        );
    };
  };

  // 2A. Pure Centered Mound of Real Crystalline Silver Titanium Granules ("Dane") — NO rectangular block!
  const crystalGeos: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const g = createCrystallineTitaniumGeometry(k + 1);
    crystalGeos.push(g);
    disposables.push(g);
  }

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xedf2fa),
    map: spongeMaps.albedoMap,
    roughnessMap: spongeMaps.roughnessMap,
    bumpMap: spongeMaps.bumpMap,
    bumpScale: 0.024,
    metalness: 0.90,
    roughness: 0.13,
    clearcoat: 0.48,
    clearcoatRoughness: 0.11,
    flatShading: true,
    envMapIntensity: 1.92,
    emissive: new THREE.Color(0xe85a12),
    emissiveIntensity: 0,
  });
  applyTitaniumThermalShader(crystalMat);
  disposables.push(crystalMat);

  let crySeed = 31489;
  const cryRand = () => {
    crySeed = (crySeed * 16807) % 2147483647;
    return (crySeed - 1) / 2147483646;
  };

  const CRYSTAL_COUNT = 62;
  const crystalSpecs: CrystalSpec[] = [];

  for (let i = 0; i < CRYSTAL_COUNT; i++) {
    const frac = (i + 0.5) / CRYSTAL_COUNT;
    const angle = i * 2.3999632 + (cryRand() - 0.5) * 0.34;
    const radialNorm = Math.pow(frac, 0.55);
    // Centered natural mound of raw crystalline silver titanium granules right on the bench!
    const rx = Math.cos(angle) * radialNorm * 0.46 + (cryRand() - 0.5) * 0.048;
    const rz = Math.sin(angle) * radialNorm * 0.33 + (cryRand() - 0.5) * 0.042;

    const baseRad = 0.036 + cryRand() * 0.030;
    const moundBoost = Math.max(0, 1 - radialNorm * 1.05) * (i % 3 === 0 ? 0.088 : 0.036);
    const restY = BENCH_Y + baseRad * 0.56 + moundBoost;

    const geo = crystalGeos[i % crystalGeos.length];
    const mesh = new THREE.Mesh(geo, crystalMat);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;

    const restPos = new THREE.Vector3(rx, restY, rz);
    const meltPos = new THREE.Vector3(rx * 0.16, BENCH_Y + 0.036, rz * 0.16);
    const baseScale = new THREE.Vector3(
      baseRad * (0.94 + cryRand() * 0.36),
      baseRad * (0.72 + cryRand() * 0.32),
      baseRad * (0.88 + cryRand() * 0.36)
    );
    const restRot = new THREE.Euler(
      cryRand() * Math.PI * 2,
      cryRand() * Math.PI * 2,
      cryRand() * Math.PI * 2
    );

    mesh.position.copy(restPos);
    mesh.scale.copy(baseScale);
    mesh.rotation.copy(restRot);
    feedstockGroup.add(mesh);

    crystalSpecs.push({
      mesh,
      restPos,
      meltPos,
      baseScale,
      restRot,
      phase: cryRand() * Math.PI * 2,
      delay: radialNorm * 0.58,
    });
  }

  // =========================================================================
  // 3. STAGE 02–03: REAL FLOWING LIQUID MOLTEN TITANIUM POOL + COALESCING LIQUID BEADS
  // =========================================================================
  const moltenLiquidGeo = createMoltenLiquidPuddleGeometry();
  disposables.push(moltenLiquidGeo);

  const moltenLiquidMat = createMoltenLiquidMaterial();
  disposables.push(moltenLiquidMat);

  const moltenPoolMesh = new THREE.Mesh(moltenLiquidGeo, moltenLiquidMat);
  moltenPoolMesh.position.set(0, BENCH_Y + 0.002, 0);
  moltenPoolMesh.visible = false;
  scene.add(moltenPoolMesh);

  // 12 glossy liquid molten satellite beads that ooze from the melting ingot & crystals and merge into the liquid pool!
  const beadGeo = new THREE.SphereGeometry(1.0, 24, 18);
  disposables.push(beadGeo);

  const liquidBeadsGroup = new THREE.Group();
  scene.add(liquidBeadsGroup);

  const liquidBeads: LiquidBeadSpec[] = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (cryRand() - 0.5) * 0.32;
    const dist = 0.36 + cryRand() * 0.28;
    const mesh = new THREE.Mesh(beadGeo, moltenLiquidMat);
    mesh.visible = false;
    liquidBeadsGroup.add(mesh);
    liquidBeads.push({
      mesh,
      startPos: new THREE.Vector3(Math.cos(ang) * dist, BENCH_Y + 0.025, Math.sin(ang) * dist * 0.78),
      endPos: new THREE.Vector3(Math.cos(ang) * 0.08, BENCH_Y + 0.032, Math.sin(ang) * 0.06),
      baseRadius: 0.042 + cryRand() * 0.034,
      delay: (i % 4) * 0.024,
      phase: cryRand() * Math.PI * 2,
    });
  }

  // =========================================================================
  // 4. STAGE 04: COMPACT HALF ("AADHA") JEWELTECH RING SIZING MANDREL (No. 4..14 / U 44..54)
  //    + TAPER-MATCHED INCANDESCENT TITANIUM WRAP BAND AT SIZE 9 | 49
  // =========================================================================
  const mandrelPivot = new THREE.Group();
  mandrelPivot.position.set(0.0, MANDREL_CENTER_Y, 0.0);
  // Subtle graceful diagonal matching the uploaded Stainless Steel Ring Mandrel Gallery (0 tip elevated left, handle curving smoothly right)
  mandrelPivot.rotation.set(0.0, 0.12, -0.095);
  mandrelPivot.visible = false;
  scene.add(mandrelPivot);

  const mandrelGeo = createHalfJewelerMandrelGeometry();
  disposables.push(mandrelGeo);

  // Dual-finish Stainless Steel (brushed shaft via roughnessMap) + Mirror Chrome handle matching uploaded gallery
  const mandrelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf4f7fc),
    map: mandrelMaps.albedoMap,
    roughnessMap: mandrelMaps.roughnessMap,
    bumpMap: mandrelMaps.bumpMap,
    bumpScale: 0.015,
    metalness: 0.92,
    roughness: 1.0, // Driven cleanly by roughnessMap (satin brushed cone vs ultra-glossy mirror-chrome handle!)
    anisotropy: 0.62,
    anisotropyRotation: Math.PI * 0.5,
    clearcoat: 0.52,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.98,
  });
  disposables.push(mandrelMat);

  const mandrelMesh = new THREE.Mesh(mandrelGeo, mandrelMat);
  mandrelMesh.castShadow = !isSoftwareGl;
  mandrelMesh.receiveShadow = !isSoftwareGl;
  mandrelPivot.add(mandrelMesh);

  // Dynamic glowing hot titanium wrap band concentrically matching the compact half mandrel at Size 9 | 49 (x = 0)!
  const wrapBand = createMandrelWrapBand(
    MANDREL_WRAP_RADIUS,
    MANDREL_TAPER_SLOPE,
    titaniumMaps
  );
  disposables.push(wrapBand);
  wrapBand.mesh.castShadow = !isSoftwareGl;
  wrapBand.mesh.visible = false;
  mandrelPivot.add(wrapBand.mesh);

  // Precompute exact quaternion of the finished ring when seated coaxially on the compact half mandrel
  mandrelPivot.updateMatrixWorld(true);
  const mandrelCoaxialQuat = mandrelPivot.quaternion
    .clone()
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI * 0.5));

  // =========================================================================
  // 5. STAGE 05: RADIANT REAL SILVER GRADE-5 TITANIUM RING + RISING 4-PRONG BASKET + DIAMOND
  // =========================================================================
  const ringAsset: TitaniumRingAsset = createTitaniumRing(titaniumMaps);
  disposables.push(ringAsset);

  // Calibrated to radiant, bright real SILVER Grade-5 Titanium (ZERO black patches!)
  ringAsset.materials.polishedMetal.color.set(0xe8edf6);
  ringAsset.materials.polishedMetal.map = titaniumMaps.albedoMap;
  ringAsset.materials.polishedMetal.roughnessMap = titaniumMaps.roughnessMap;
  ringAsset.materials.polishedMetal.bumpMap = titaniumMaps.bumpMap;
  ringAsset.materials.polishedMetal.bumpScale = 0.0042;
  ringAsset.materials.polishedMetal.metalness = 0.88;
  ringAsset.materials.polishedMetal.roughness = 0.15;
  ringAsset.materials.polishedMetal.anisotropy = 0.86;
  ringAsset.materials.polishedMetal.anisotropyRotation = 0.0;
  ringAsset.materials.polishedMetal.clearcoat = 0.48;
  ringAsset.materials.polishedMetal.clearcoatRoughness = 0.12;
  ringAsset.materials.polishedMetal.envMapIntensity = 1.75;

  ringAsset.materials.galleryAccent.color.set(0xf2f6fc);
  ringAsset.materials.galleryAccent.roughness = 0.11;
  ringAsset.materials.galleryAccent.metalness = 0.88;

  const ringHeatUniform = { value: 0 };
  const ringTemperUniform = { value: 0 };

  ringAsset.materials.polishedMetal.onBeforeCompile = (shader) => {
    shader.uniforms.uRingHeat = ringHeatUniform;
    shader.uniforms.uRingTemper = ringTemperUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vRLocPos;
         varying vec3 vRWorldPos;
         varying vec3 vRWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vRLocPos = position;
         vec4 rwp = modelMatrix * vec4(transformed, 1.0);
         vRWorldPos = rwp.xyz;
         vRWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uRingHeat;
         uniform float uRingTemper;
         varying vec3 vRLocPos;
         varying vec3 vRWorldPos;
         varying vec3 vRWorldNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (uRingTemper > 0.005) {
           float band = 0.5 + 0.5 * sin(vRLocPos.x * 4.2 + vRLocPos.y * 3.1);
           vec3 straw = vec3(0.88, 0.78, 0.56);
           vec3 violet = vec3(0.48, 0.46, 0.74);
           vec3 steelBlue = vec3(0.42, 0.60, 0.86);
           vec3 q = mix(straw, violet, smoothstep(0.18, 0.55, band));
           q = mix(q, steelBlue, smoothstep(0.55, 0.88, band));
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * q * 1.12, uRingTemper * 0.72);
         }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         if (uRingHeat > 0.005) {
           vec3 rv = normalize(cameraPosition - vRWorldPos);
           float rFres = pow(1.0 - max(dot(normalize(vRWorldNormal), rv), 0.0), 1.9);
           vec3 forgeCopper = vec3(0.90, 0.26, 0.04);
           vec3 moltenAmber = vec3(1.0, 0.56, 0.14);
           vec3 col = mix(forgeCopper, moltenAmber, smoothstep(0.35, 1.0, uRingHeat));
           totalEmissiveRadiance += col * uRingHeat * (0.42 + rFres * 0.56);
         }`
      );
  };

  // Dedicated apex pivot at y = 0.945 for exact vertical extrusion of 4 prongs & twin gallery collars
  const BASKET_ANCHOR_Y = 0.945;
  const basketPivot = new THREE.Group();
  basketPivot.position.set(0, BASKET_ANCHOR_Y, 0);
  ringAsset.parts.settingGroup.add(basketPivot);

  const cathedralArches: THREE.Object3D[] = [];
  const childrenSnapshot = [...ringAsset.parts.settingGroup.children];
  for (const child of childrenSnapshot) {
    if (child === basketPivot) continue;
    if (child.name === 'CathedralArchLeft' || child.name === 'CathedralArchRight') {
      child.visible = false;
      cathedralArches.push(child);
    } else {
      basketPivot.add(child);
      child.position.y -= BASKET_ANCHOR_Y;
    }
  }

  const ringPivot = new THREE.Group();
  ringPivot.add(ringAsset.group);
  ringPivot.visible = false;
  scene.add(ringPivot);

  ringAsset.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow =
        !isSoftwareGl &&
        obj.name !== 'FingerSkinContactShadow' &&
        obj.name !== 'CathedralSkinDropShadow';
      obj.receiveShadow = !isSoftwareGl;
    }
  });

  // =========================================================================
  // 6. RISING THERMAL EMBER SPARKS (ZERO-GC)
  // =========================================================================
  const emberCount = 54;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberSeeds = new Float32Array(emberCount * 3);

  let eSeed = 91823;
  const nextRand = () => {
    eSeed = (eSeed * 16807) % 2147483647;
    return (eSeed - 1) / 2147483646;
  };

  for (let i = 0; i < emberCount; i++) {
    const angle = nextRand() * Math.PI * 2;
    const radial = 0.06 + nextRand() * 0.72;
    emberPositions[i * 3] = Math.cos(angle) * radial;
    emberPositions[i * 3 + 1] = BENCH_Y + 0.05 + nextRand() * 1.1;
    emberPositions[i * 3 + 2] = Math.sin(angle) * radial;

    emberSeeds[i * 3] = nextRand();
    emberSeeds[i * 3 + 1] = 0.35 + nextRand() * 0.78;
    emberSeeds[i * 3 + 2] = 0.45 + nextRand() * 0.88;
  }

  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  emberGeo.setAttribute('aSeed', new THREE.BufferAttribute(emberSeeds, 3));
  disposables.push(emberGeo);

  const emberMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uMap: { value: emberTex },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPixelRatio;
      varying float vAlpha;

      void main() {
        float life = fract(aSeed.x + uTime * 0.17 * aSeed.y);
        vec3 p = position;
        p.x += sin(uTime * 1.6 + aSeed.x * 11.0) * 0.08 * life;
        p.y = 0.06 + life * 1.68;
        p.z += cos(uTime * 1.3 + aSeed.y * 8.5) * 0.08 * life;

        vAlpha = sin(life * 3.14159) * uIntensity;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = (21.0 * aSeed.z * uPixelRatio) / max(-mvPosition.z, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 texColor = texture2D(uMap, gl_PointCoord);
        if (texColor.a * vAlpha < 0.01) discard;
        gl_FragColor = vec4(texColor.rgb, texColor.a * vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(emberMat);

  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  scene.add(emberPoints);

  // =========================================================================
  // 7. BRIGHT SILVER-JEWELRY STUDIO + BENCH + THERMAL LIGHTING RIG
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0x6b5344, 1.25);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.85);
  keyLight.position.set(2.4, 5.4, 3.8);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 15;
    keyLight.shadow.camera.left = -3.6;
    keyLight.shadow.camera.right = 3.6;
    keyLight.shadow.camera.top = 3.6;
    keyLight.shadow.camera.bottom = -3.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // Soft front-left silver jewelry fill light so raw titanium, half mandrel & finished ring shine bright silver!
  const frontFillLight = new THREE.DirectionalLight(0xf2f7ff, 1.65);
  frontFillLight.position.set(-2.6, 2.8, 4.4);
  scene.add(frontFillLight);

  const rimLight = new THREE.DirectionalLight(0xe4eeff, 1.95);
  rimLight.position.set(-4.0, 3.4, -3.2);
  scene.add(rimLight);

  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const overheadSoftbox = new THREE.RectAreaLight(0xffffff, 4.2, 6.4, 2.0);
    overheadSoftbox.position.set(0.2, 4.0, 1.4);
    overheadSoftbox.lookAt(0, 0.35, 0);
    scene.add(overheadSoftbox);

    const sideSoftbox = new THREE.RectAreaLight(0xf6f9ff, 2.8, 2.0, 3.6);
    sideSoftbox.position.set(-3.6, 1.9, 2.6);
    sideSoftbox.lookAt(0, 0.35, 0);
    scene.add(sideSoftbox);
  }

  const forgeLight = new THREE.PointLight(0xff7824, 0, 6.8, 1.75);
  forgeLight.position.set(0, 0.42, 0.15);
  scene.add(forgeLight);

  // Pre-allocated scratch helpers (ZERO GC in render loop!)
  const scratchCamPos = new THREE.Vector3();
  const scratchLookAt = new THREE.Vector3();
  const scratchGrade5Color = new THREE.Color(0xe8edf6);
  const scratchForgeAmber = new THREE.Color(0xe85a12);
  const forgeBgColor = new THREE.Color(0x211814);
  const primaryBurgundyColor = new THREE.Color(0x311521);
  const forgeGroundBounce = new THREE.Color(0x6b5344);
  const primaryGroundBounce = new THREE.Color(0x522539);
  const scratchPortraitEuler = new THREE.Euler();
  const scratchPortraitQuat = new THREE.Quaternion();
  const scratchDiamondWorld = new THREE.Vector3();
  const scratchDiamondNdc = new THREE.Vector3();

  const handFrame: HandOverlayFrame = {
    visible: false,
    tipScreenX: 0.5,
    tipScreenY: 0.5,
    opacity: 0,
    rotationDeg: 0,
    scale: 1,
    seatFlash: 0,
  };

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  return {
    update(progress, elapsedSec, pointerX, pointerY) {
      const p = clamp01(progress);

      // -------------------------------------------------------------------
      // Stage Envelopes
      // -------------------------------------------------------------------
      const feedstockHeat = smoothstep(0.09, 0.27, p);
      const feedstockSlump = smoothstep(0.21, 0.34, p);
      const feedstockDissolve = 1 - smoothstep(0.27, 0.35, p);

      // Liquid molten titanium puddle spreads outward as ingot + crystals liquefy (0.20..0.34),
      // ripples vibrantly as pure 1,668 °C liquid titanium (0.34..0.48), then feeds smoothly into the wrap band (0.48..0.56)
      const liquidSpread = smoothstep(0.20, 0.34, p);
      const liquidFeedOut = 1 - smoothstep(0.49, 0.56, p);
      const liquidEnv = liquidSpread * liquidFeedOut;

      // Sleek UPPER-HALF ("aadha") JewelTech mandrel glides cleanly in from the right (0.43..0.50),
      // holds steady while molten titanium wraps around Size 9 | 49 (0.50..0.685), withdraws smoothly (0.69..0.765)
      const mandrelEnter = smoothstep(0.43, 0.50, p);
      const mandrelExit = smoothstep(0.69, 0.765, p);
      const mandrelVisible = mandrelEnter > 0.005 && mandrelExit < 0.995;

      const wrapGrow = smoothstep(0.50, 0.685, p);
      const wrapIn = smoothstep(0.495, 0.535, p);
      const wrapActive = wrapIn > 0.005 && p < 0.692;

      const ringActive = p >= 0.692;
      const ringHeat = 1 - smoothstep(0.695, 0.765, p);
      const ringTemper =
        smoothstep(0.73, 0.76, p) * (1 - smoothstep(0.765, 0.805, p));

      const prongExtrude = smoothstep(0.78, 0.86, p);

      const diamondAppear = smoothstep(0.865, 0.888, p);
      const handApproach = smoothstep(0.865, 0.905, p);
      const handLower = smoothstep(0.902, 0.942, p);
      const handWithdraw = smoothstep(0.946, 0.982, p);

      const thermalLevel = clamp01(
        Math.max(
          smoothstep(0.11, 0.25, p) * feedstockDissolve * 0.95,
          liquidEnv * 1.2,
          (wrapActive ? wrapIn : 0) * 0.95,
          (ringActive ? ringHeat : 0) * 0.85
        )
      );

      // -------------------------------------------------------------------
      // A. Update Centered Mound of Raw Crystalline Titanium Granules ("Dane")
      // -------------------------------------------------------------------
      feedstockGroup.visible = feedstockDissolve > 0.005;
      if (feedstockGroup.visible) {
        feedstockHeatUniform.value = feedstockHeat;
        const glowEmissive = smoothstep(0.18, 0.95, feedstockHeat) * 0.88;

        crystalMat.emissiveIntensity = glowEmissive;
        crystalMat.roughness = THREE.MathUtils.lerp(0.13, 0.09, feedstockHeat);

        // Crystalline titanium granules soften, slump downward, and liquefy into the central molten pool
        for (let i = 0; i < crystalSpecs.length; i++) {
          const c = crystalSpecs[i];
          const localSlump = smoothstep(0.20 + c.delay * 0.09, 0.33 + c.delay * 0.04, p);
          const localDis = 1 - smoothstep(0.26 + c.delay * 0.05, 0.345 + c.delay * 0.03, p);

          c.mesh.position.lerpVectors(c.restPos, c.meltPos, localSlump);
          const sXZ = localDis * THREE.MathUtils.lerp(1.0, 0.36, localSlump);
          const sY = localDis * THREE.MathUtils.lerp(1.0, 0.16, localSlump);
          c.mesh.scale.set(c.baseScale.x * sXZ, c.baseScale.y * sY, c.baseScale.z * sXZ);
          c.mesh.rotation.set(
            c.restRot.x + localSlump * 0.35,
            c.restRot.y + localSlump * 0.45,
            c.restRot.z
          );
        }
      }

      // -------------------------------------------------------------------
      // B. Update Live-Rippling Liquid Molten Titanium Pool & Coalescing Liquid Beads
      // -------------------------------------------------------------------
      moltenLiquidMat.uniforms.uTime.value = elapsedSec;
      moltenLiquidMat.uniforms.uHeat.value = THREE.MathUtils.lerp(
        0.85,
        1.15,
        smoothstep(0.26, 0.38, p)
      );
      moltenLiquidMat.uniforms.uFluidity.value = THREE.MathUtils.lerp(
        0.55,
        1.2,
        smoothstep(0.24, 0.38, p)
      );

      moltenPoolMesh.visible = liquidEnv > 0.006;
      if (moltenPoolMesh.visible) {
        const pulse = 1.0 + Math.sin(elapsedSec * 2.8) * 0.018;
        const drawForMandrel = smoothstep(0.45, 0.55, p);
        // Wide glossy liquid puddle (r ≈ 0.56) that draws inward & upward into the mandrel wrap band!
        const radXZ =
          THREE.MathUtils.lerp(0.18, 0.56, liquidSpread) *
          THREE.MathUtils.lerp(1.0, 0.42, drawForMandrel) *
          liquidFeedOut *
          pulse;
        const heightY =
          THREE.MathUtils.lerp(0.25, 0.54, liquidSpread) *
          THREE.MathUtils.lerp(1.0, 0.78, drawForMandrel) *
          liquidFeedOut;
        moltenPoolMesh.scale.set(radXZ, heightY, radXZ * 0.88);
        moltenPoolMesh.position.set(0, BENCH_Y + 0.002, 0);
        moltenLiquidMat.uniforms.uOpacity.value = clamp01(liquidEnv * 1.4);
      }

      // Coalescing satellite liquid titanium droplets sliding smoothly into the molten pool (0.20..0.38)
      const beadsActive = p >= 0.19 && p <= 0.40;
      liquidBeadsGroup.visible = beadsActive;
      if (beadsActive) {
        for (let i = 0; i < liquidBeads.length; i++) {
          const b = liquidBeads[i];
          const appear = smoothstep(0.20 + b.delay, 0.255 + b.delay, p);
          const merge = smoothstep(0.255 + b.delay, 0.365 + b.delay * 0.6, p);
          const fadeOut = 1 - smoothstep(0.33 + b.delay * 0.6, 0.375 + b.delay * 0.6, p);
          const s = appear * fadeOut;

          b.mesh.visible = s > 0.01;
          if (b.mesh.visible) {
            b.mesh.position.lerpVectors(b.startPos, b.endPos, merge);
            const stretch = 1.0 + Math.sin(merge * Math.PI) * 0.35;
            const r = b.baseRadius * s;
            b.mesh.scale.set(r * stretch, r * 0.46, r * (1.0 / Math.sqrt(stretch)));
          }
        }
      }

      // -------------------------------------------------------------------
      // C. Update Real Full-Size JewelTech Ring Mandrel Entering Halfway From Right Side
      // -------------------------------------------------------------------
      mandrelPivot.visible = mandrelVisible;
      if (mandrelVisible) {
        // Real-size mandrel glides in from the RIGHT edge of the website so its working upper half
        // enters cleanly while the thicker lower shaft extends off the right side of the viewport!
        const slideInOffset = (1 - mandrelEnter) * 3.35;
        const slideOutOffset = mandrelExit * 3.65;
        mandrelMesh.position.set(slideInOffset + slideOutOffset, 0, 0);
        mandrelMesh.rotation.x = 0.0;

        wrapBand.mesh.visible = wrapActive;
        if (wrapActive) {
          const wrapAngleRad = THREE.MathUtils.lerp(0.14, Math.PI, wrapGrow);
          const thicknessScale = THREE.MathUtils.lerp(0.75, 1.0, smoothstep(0.50, 0.58, p));
          wrapBand.updateWrap(wrapAngleRad, thicknessScale);
          wrapBand.heatUniform.value = THREE.MathUtils.lerp(0.95, 0.78, smoothstep(0.65, 0.692, p));
          wrapBand.material.emissiveIntensity = 0.24;
        }
      }

      // -------------------------------------------------------------------
      // D. Update Small Radiant SILVER Grade-5 Titanium Ring + Small 4-Prong Basket & Small Diamond
      // -------------------------------------------------------------------
      ringPivot.visible = ringActive;
      if (ringActive) {
        // Starts small right off the slender chrome mandrel and settles even more delicately once diamond seats
        const postDiamondShrink = smoothstep(0.944, 0.988, p);
        const activeRingScale = THREE.MathUtils.lerp(
          FORGED_RING_SCALE,
          FINAL_SMALL_RING_SCALE,
          postDiamondShrink
        );
        ringPivot.scale.setScalar(activeRingScale);

        const settleOntoBench = smoothstep(0.70, 0.77, p);
        const turnToPortrait = smoothstep(0.715, 0.79, p);
        const climaxShowcaseTurn = smoothstep(0.95, 1.0, p) * 0.32;
        const idleBreath = Math.sin(elapsedSec * 0.55) * 0.035 * smoothstep(0.94, 0.99, p);

        const benchContactY = BENCH_Y + 0.992 * activeRingScale + 0.18 + postDiamondShrink * 0.08;
        const curY = THREE.MathUtils.lerp(MANDREL_CENTER_Y, benchContactY, settleOntoBench);
        ringPivot.position.set(0, curY, 0);

        scratchPortraitEuler.set(
          -0.04 + pointerY * 0.05 * turnToPortrait,
          climaxShowcaseTurn + idleBreath + pointerX * 0.14 * turnToPortrait,
          0.0
        );
        scratchPortraitQuat.setFromEuler(scratchPortraitEuler);
        ringPivot.quaternion.copy(mandrelCoaxialQuat).slerp(scratchPortraitQuat, turnToPortrait);

        ringHeatUniform.value = ringHeat;
        ringTemperUniform.value = ringTemper;
        ringAsset.materials.polishedMetal.color.copy(scratchGrade5Color);
        ringAsset.materials.polishedMetal.roughness = THREE.MathUtils.lerp(0.15, 0.26, ringHeat);
        ringAsset.materials.polishedMetal.metalness = THREE.MathUtils.lerp(0.88, 0.76, ringHeat);
        ringAsset.materials.polishedMetal.emissive.copy(scratchForgeAmber);
        ringAsset.materials.polishedMetal.emissiveIntensity = ringHeat * 0.42;

        // Delicate, petite 4-prong basket matched cleanly to the small solitaire diamond
        const basketFadeIn = smoothstep(0.75, 0.78, p);
        basketPivot.visible = basketFadeIn > 0.01;
        if (basketPivot.visible) {
          const sy = THREE.MathUtils.lerp(0.05, 0.64, prongExtrude);
          const sxz = THREE.MathUtils.lerp(0.56, 0.64, prongExtrude) * basketFadeIn;
          basketPivot.scale.set(sxz, sy, sxz);
        }

        for (let c = 0; c < cathedralArches.length; c++) {
          cathedralArches[c].visible = false;
        }

        // Genuinely small, refined 58-facet solitaire diamond seated flush inside the petite 4 prongs
        ringAsset.parts.diamondMesh.visible = diamondAppear > 0.01;
        if (ringAsset.parts.diamondMesh.visible) {
          const localX = THREE.MathUtils.lerp(0.62, 0.0, handApproach);
          const hoverY = THREE.MathUtils.lerp(1.74, 1.48, handApproach);
          const localY = THREE.MathUtils.lerp(hoverY, 1.227, handLower);
          const localZ = THREE.MathUtils.lerp(0.08, 0.0, handApproach);

          ringAsset.parts.diamondMesh.position.set(localX, localY, localZ);
          ringAsset.parts.diamondMesh.scale.setScalar(
            THREE.MathUtils.lerp(0.46, 0.58, diamondAppear)
          );
          ringAsset.parts.diamondMesh.rotation.y =
            elapsedSec * 0.18 * smoothstep(0.935, 0.97, p);
          ringAsset.materials.diamondShader.uniforms.uTime.value = elapsedSec;
        }
      }

      // -------------------------------------------------------------------
      // E. Smooth Background Transition to Website Primary Burgundy (#311521) After Ring Forms!
      // -------------------------------------------------------------------
      const primaryBgBlend = smoothstep(0.72, 0.84, p);
      bgColor.copy(forgeBgColor).lerp(primaryBurgundyColor, primaryBgBlend);
      scene.background = bgColor;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(bgColor);
      }
      renderer.setClearColor(bgColor, 1);
      hemiLight.groundColor.copy(forgeGroundBounce).lerp(primaryGroundBounce, primaryBgBlend);

      const tableOpacity = 1 - primaryBgBlend;
      tableMat.opacity = tableOpacity;
      tableMesh.visible = tableOpacity > 0.01;

      const heatShimmer = 1.0 + Math.sin(elapsedSec * 5.2) * 0.045;
      heatPoolMat.opacity = thermalLevel * 0.62 * tableOpacity;
      const heatPoolScale = THREE.MathUtils.lerp(0.72, 1.24, thermalLevel) * heatShimmer;
      heatPoolMesh.scale.set(heatPoolScale, heatPoolScale, 1);

      const shadowScale =
        p < 0.34
          ? THREE.MathUtils.lerp(0.88, 0.62, feedstockSlump)
          : p < 0.69
            ? 0.38
            : 0.28;
      contactDisc.scale.setScalar(shadowScale);
      contactDiscMat.uniforms.uOpacity.value =
        THREE.MathUtils.lerp(0.58, 0.22, thermalLevel) * tableOpacity;
      contactDisc.visible = tableOpacity > 0.01;

      forgeLight.intensity = thermalLevel * 4.2 * heatShimmer;
      forgeLight.position.set(0, p >= 0.47 && p < 0.69 ? 0.32 : 0.34, 0.18);

      emberMat.uniforms.uTime.value = elapsedSec;
      emberMat.uniforms.uIntensity.value = thermalLevel * 0.58;

      // -------------------------------------------------------------------
      // F. Choreographed Camera Arc
      // -------------------------------------------------------------------
      const desktopRatio = clamp01((viewportWidth - 768) / 560);
      const leftOffset = -0.20 * desktopRatio;

      // Stage 01: Crisp studio macro of raw crystalline silver titanium granules
      let camX = 0.04 + leftOffset;
      let camY = 1.84;
      let camZ = 2.48;
      let lookX = leftOffset * 0.9;
      let lookY = 0.08;
      let lookZ = 0.0;

      // Stage 03: Low grazing cinematic view across the live-rippling liquid molten titanium puddle!
      const tLiquidCam = smoothstep(0.30, 0.43, p);
      camX = THREE.MathUtils.lerp(camX, 0.06 + leftOffset, tLiquidCam);
      camY = THREE.MathUtils.lerp(camY, 0.92, tLiquidCam);
      camZ = THREE.MathUtils.lerp(camZ, 2.52, tLiquidCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.14, tLiquidCam);

      // Stage 04: Exact brushed stainless-steel US 0-13 mandrel entering cleanly from the RIGHT side
      // showing 0..13 US + contoured mirror-chrome neck while leaving the left half completely open for copy!
      const tMandrelCam = smoothstep(0.44, 0.52, p);
      camX = THREE.MathUtils.lerp(camX, -0.52 * desktopRatio, tMandrelCam);
      camY = THREE.MathUtils.lerp(camY, 0.68, tMandrelCam);
      camZ = THREE.MathUtils.lerp(camZ, 2.82, tMandrelCam);
      lookX = THREE.MathUtils.lerp(lookX, -0.50 * desktopRatio, tMandrelCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.34, tMandrelCam);

      // Stage 05A–B: Clean portrait of genuinely small upright silver Grade-5 Titanium ring against primary burgundy (#311521)
      const tRingCam = smoothstep(0.70, 0.80, p);
      camX = THREE.MathUtils.lerp(camX, 0.0 + leftOffset * 0.55, tRingCam);
      camY = THREE.MathUtils.lerp(camY, 0.56, tRingCam);
      camZ = THREE.MathUtils.lerp(camZ, 2.48, tRingCam);
      lookX = THREE.MathUtils.lerp(lookX, 0.0 + leftOffset * 0.55, tRingCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.34, tRingCam);

      // Stage 05C–D: Centered stage for real-hand small diamond placement -> petite delicate solitaire reveal!
      const tSettingCenter = smoothstep(0.86, 0.92, p);
      const tFinalPoise = smoothstep(0.944, 0.988, p);
      camX = THREE.MathUtils.lerp(camX, 0.0, tSettingCenter);
      camY = THREE.MathUtils.lerp(camY, THREE.MathUtils.lerp(0.56, 0.50, tFinalPoise), tSettingCenter);
      camZ = THREE.MathUtils.lerp(camZ, THREE.MathUtils.lerp(2.52, 2.74, tFinalPoise), tSettingCenter);
      lookX = THREE.MathUtils.lerp(lookX, 0.0, tSettingCenter);
      lookY = THREE.MathUtils.lerp(lookY, THREE.MathUtils.lerp(0.36, 0.30, tFinalPoise), tSettingCenter);

      scratchCamPos.set(
        camX + pointerX * 0.12 + Math.sin(elapsedSec * 0.35) * 0.012,
        camY - pointerY * 0.07 + Math.cos(elapsedSec * 0.28) * 0.008,
        camZ
      );
      scratchLookAt.set(lookX, lookY, lookZ);
      camera.position.copy(scratchCamPos);
      camera.lookAt(scratchLookAt);
      camera.updateMatrixWorld(true);

      // -------------------------------------------------------------------
      // G. Project Live 3D Diamond Position -> Exact 2D Screen Lock for Real Jeweler Hand!
      // -------------------------------------------------------------------
      const handOpacityIn = smoothstep(0.865, 0.892, p);
      const handOpacityOut = 1 - smoothstep(0.955, 0.985, p);
      const handOpacity = handOpacityIn * handOpacityOut;

      if (handOpacity > 0.005 && ringPivot.visible) {
        ringPivot.updateMatrixWorld(true);
        ringAsset.parts.diamondMesh.getWorldPosition(scratchDiamondWorld);
        scratchDiamondWorld.y += 0.010;
        scratchDiamondNdc.copy(scratchDiamondWorld).project(camera);

        const baseScreenX = (scratchDiamondNdc.x + 1) * 0.5;
        const baseScreenY = (1 - scratchDiamondNdc.y) * 0.5;

        const releaseDriftX = handWithdraw * 0.34;
        const releaseDriftY = -handWithdraw * 0.14;

        handFrame.visible = true;
        handFrame.tipScreenX = baseScreenX + releaseDriftX;
        handFrame.tipScreenY = baseScreenY + releaseDriftY;
        handFrame.opacity = handOpacity;
        handFrame.rotationDeg =
          THREE.MathUtils.lerp(-4.5, 0.0, handApproach) +
          handLower * 1.8 +
          handWithdraw * 4.5;
        // Full, commanding, natural real-hand scale (never tiny or awkwardly cut off mid-screen!)
        handFrame.scale = THREE.MathUtils.lerp(1.06, 1.0, handApproach);
      } else {
        handFrame.visible = false;
        handFrame.opacity = 0;
      }

      handFrame.seatFlash =
        smoothstep(0.932, 0.945, p) * (1 - smoothstep(0.946, 0.968, p));

      const activeStep =
        p >= 0.70 ? 4 : p >= 0.44 ? 3 : p >= 0.27 ? 2 : p >= 0.11 ? 1 : 0;
      const ringPhase: TitaniumProcessTelemetry['ringPhase'] =
        p >= 0.96
          ? 'diamond'
          : p >= 0.865
            ? 'setting'
            : p >= 0.78
              ? 'prongs'
              : p >= 0.70
                ? 'quenched'
                : p >= 0.44
                  ? 'mandrel'
                  : 'none';
      const temperatureC = evaluateProcessTemperature(p);
      const showTempHud = p >= 0.09 && p < 0.77;

      return {
        progress: p,
        activeStep,
        ringPhase,
        temperatureC,
        heatIntensity: thermalLevel,
        showTempHud,
        hand: handFrame,
      };
    },

    setPrimaryTheme(primaryHex, bounceHex) {
      primaryBurgundyColor.setHex(primaryHex);
      primaryGroundBounce.setHex(bounceHex);
    },

    resize(width, height) {
      viewportWidth = width;
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    },

    render() {
      renderer.render(scene, camera);
    },

    dispose() {
      disposables.forEach((item) => item.dispose());
    },
  };
}
