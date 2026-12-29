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
  RawTitaniumSpongeMaps,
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
  /** Subtle release pull-back scale factor */
  scale: number;
  /** 0..1 sparkle burst right when diamond clicks into the 4 titanium prongs */
  seatFlash: number;
}

export type ProcessPhaseId =
  | 'liquid'
  | 'printing'
  | 'setting'
  | 'completed';

export interface TitaniumProcessTelemetry {
  progress: number;
  activeStep: number; // 0..3
  phase: ProcessPhaseId;
  /** Sub-stage indicator inside Step 01: 'raw' -> 'heating' -> 'liquid' */
  meltSubStage: 'raw' | 'heating' | 'liquid';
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
  setPrimaryTheme: (
    primaryHex: number,
    bounceHex: number,
    cleanSolidBackdrop?: boolean
  ) => void;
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
  delay: number;
}

interface LiquidBeadSpec {
  mesh: THREE.Mesh;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  baseRadius: number;
  delay: number;
}

interface LaserSparkSpec {
  mesh: THREE.Mesh;
  angle: number;
  speed: number;
  lift: number;
  phaseOffset: number;
}

const BENCH_Y = 0.0;
/** Single parent scale for the entire 3D printer assembly (~54% so full frame sits cleanly below heading divider) */
const PRINTER_SCALE = 0.54;
/** Local ring scale inside printerGroup so world scale stays bold at 0.283 * 0.54 = 0.1528 */
const PRINT_RING_LOCAL_SCALE = 0.283;
const PRINT_RING_WORLD_SCALE = PRINT_RING_LOCAL_SCALE * PRINTER_SCALE;
const SETTING_RING_SCALE = 0.168;
const FINAL_RING_SCALE = 0.3;

const BED_TOP_Y = 0.094;
const PRINT_RING_LOCAL_CENTER_Y = 0.48;
const PRINT_RING_WORLD_CENTER_Y = BENCH_Y + PRINT_RING_LOCAL_CENTER_Y * PRINTER_SCALE;
const NOZZLE_PARK_Y = 1.05;
const LASER_GAP_LOCAL = 0.032;

const BAND_BOT_LOCAL_Y = PRINT_RING_LOCAL_CENTER_Y - 0.993 * PRINT_RING_LOCAL_SCALE; // ~0.1990
const BAND_INNER_BOT_LOCAL_Y = PRINT_RING_LOCAL_CENTER_Y - 0.875 * PRINT_RING_LOCAL_SCALE; // ~0.2324
const BAND_INNER_TOP_LOCAL_Y = PRINT_RING_LOCAL_CENTER_Y + 0.875 * PRINT_RING_LOCAL_SCALE; // ~0.7276
const BAND_TOP_LOCAL_Y = PRINT_RING_LOCAL_CENTER_Y + 0.967 * PRINT_RING_LOCAL_SCALE; // ~0.7537
const CROWN_BASE_TOP_LOCAL_Y = PRINT_RING_LOCAL_CENTER_Y + 1.08 * PRINT_RING_LOCAL_SCALE; // ~0.7856
const PRINT_MAX_LOCAL_Y = PRINT_RING_LOCAL_CENTER_Y + 1.52 * PRINT_RING_LOCAL_SCALE; // ~0.9102

const NUM_BAND_LAYERS = 64;
const NUM_CROWN_BASE_LAYERS = 6;
const NUM_PRONG_LAYERS = 16;

const STAGE1_FADE_START = 0.232;
const STAGE1_FADE_END = 0.272;
const PRINTER_IN_START = 0.284;
const PRINTER_IN_END = 0.308;
const PRINT_START_P = 0.308;
const PRINT_END_P = 0.498;
const PRINTER_OUT_START = 0.516;
const PRINTER_OUT_END = 0.552;

const PRONG_ANGLES = [
  Math.PI * 0.25, // quadrant 0: +X, +Z (.x)
  Math.PI * 0.75, // quadrant 1: -X, +Z (.y)
  Math.PI * 1.25, // quadrant 2: -X, -Z (.z)
  Math.PI * 1.75, // quadrant 3: +X, -Z (.w)
];

const PRONG_CURVE_PROFILE: [number, number][] = [
  [0.96, 0.145],
  [1.10, 0.245],
  [1.25, 0.37],
  [1.39, 0.448],
  [1.482, 0.398],
  [1.52, 0.392],
];

function sampleProngRadiusLocal(printerLocalY: number): number {
  const ringY = (printerLocalY - PRINT_RING_LOCAL_CENTER_Y) / PRINT_RING_LOCAL_SCALE;
  if (ringY <= PRONG_CURVE_PROFILE[0][0]) return PRONG_CURVE_PROFILE[0][1] * PRINT_RING_LOCAL_SCALE;
  for (let i = 0; i < PRONG_CURVE_PROFILE.length - 1; i++) {
    const [y0, r0] = PRONG_CURVE_PROFILE[i];
    const [y1, r1] = PRONG_CURVE_PROFILE[i + 1];
    if (ringY <= y1) {
      const t = (ringY - y0) / Math.max(0.0001, y1 - y0);
      return THREE.MathUtils.lerp(r0, r1, t) * PRINT_RING_LOCAL_SCALE;
    }
  }
  return PRONG_CURVE_PROFILE[PRONG_CURVE_PROFILE.length - 1][1] * PRINT_RING_LOCAL_SCALE;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Physically grounded temperatures (°C) across the 4-stage process:
 * - Step 01: Raw cool titanium ore (24 °C) -> Induction Heating (24 -> 1,668 °C) -> Liquid Titanium (1,668 °C)
 * - Step 02: 3D Printing DMLS Titanium Powder Bed (420 °C preheat)
 * - Step 03: Hand Diamond Setting (22 °C room temperature atelier bench)
 * - Step 04: Full Completed Ring Preview (22 °C studio presentation)
 */
export function evaluateProcessTemperature(p: number): number {
  const c = clamp01(p);
  if (c < 0.05) return 24;
  if (c < 0.165) {
    return Math.round(THREE.MathUtils.lerp(24, 1668, smoothstep(0.05, 0.165, c)));
  }
  if (c < STAGE1_FADE_END) return 1668;
  if (c < PRINT_START_P) {
    return Math.round(THREE.MathUtils.lerp(1668, 420, smoothstep(STAGE1_FADE_END, PRINT_START_P, c)));
  }
  if (c < PRINTER_OUT_START) return 420;
  if (c < PRINTER_OUT_END) {
    return Math.round(THREE.MathUtils.lerp(420, 22, smoothstep(PRINTER_OUT_START, PRINTER_OUT_END, c)));
  }
  return 22;
}

/**
 * Jagged, raw rough aerospace Grade-5 titanium sponge/ore chunks.
 */
function createRawTitaniumChunkGeometry(seedOffset: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();

  const pos = nonIndexed.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const qx = Math.round(v.x * 12) / 12;
    const qy = Math.round(v.y * 12) / 12;
    const qz = Math.round(v.z * 12) / 12;
    const ridge1 = Math.abs(Math.sin(qx * 7.4 + qy * 10.1 + qz * 6.9 + seedOffset * 3.91));
    const ridge2 = Math.cos(qx * 13.2 - qy * 8.4 + qz * 11.7 + seedOffset * 1.73) * 0.5 + 0.5;
    const disp = 0.66 + ridge1 * 0.36 + ridge2 * 0.22;
    v.multiplyScalar(disp);
    v.x *= 1.18;
    v.y *= 0.82;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  nonIndexed.computeBoundingBox();
  if (nonIndexed.boundingBox) {
    // Shift geometry vertically so its bottom vertex sits flush at local y = 0
    nonIndexed.translate(0, -nonIndexed.boundingBox.min.y, 0);
  }
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Organic, uneven, rounded liquid molten titanium puddle resting directly on the bench surface.
 * Uses multi-harmonic radial asymmetry so there is no hard circular edge.
 */
function createMoltenLiquidPuddleGeometry(): THREE.BufferGeometry {
  const radialRings = 30;
  const angularSegs = 72;
  const profilePts: THREE.Vector2[] = [];

  for (let i = 0; i <= radialRings; i++) {
    const t = i / radialRings;
    if (t <= 0.68) {
      const u = t / 0.68;
      const r = u * 0.90;
      const y = 0.14 - 0.032 * Math.pow(u, 2.4);
      profilePts.push(new THREE.Vector2(Math.max(0.0001, r), y));
    } else if (t <= 0.92) {
      const u = (t - 0.68) / 0.24;
      const ang = u * Math.PI * 0.96;
      const r = 0.89 + Math.sin(ang) * 0.10 - Math.max(0, u - 0.55) * 0.14;
      const y = 0.052 + Math.cos(ang) * 0.052;
      profilePts.push(new THREE.Vector2(Math.max(0.001, r), Math.max(0.0, y)));
    } else {
      const u = (t - 0.92) / 0.08;
      const r = THREE.MathUtils.lerp(0.83, 0.0001, u);
      profilePts.push(new THREE.Vector2(r, 0.0));
    }
  }

  const geo = new THREE.LatheGeometry(profilePts, angularSegs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.04) {
      const ang = Math.atan2(z, x);
      const lobe =
        1.0 +
        Math.sin(ang * 2.0 + 0.45) * 0.11 +
        Math.cos(ang * 3.0 - 0.8) * 0.085 +
        Math.sin(ang * 5.0 + 1.3) * 0.045;
      pos.setX(i, x * lobe);
      pos.setZ(i, z * lobe);
    }
    if (y < 0.002) pos.setY(i, 0.0);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Soft radial contact shadow texture placed directly on the walnut bench under the raw titanium pile.
 */
function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0.0, 'rgba(6, 4, 3, 0.72)');
  grad.addColorStop(0.42, 'rgba(8, 5, 4, 0.44)');
  grad.addColorStop(0.74, 'rgba(10, 6, 4, 0.15)');
  grad.addColorStop(1.0, 'rgba(10, 6, 4, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Live rippling & swirling incandescent liquid molten titanium shader.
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

      float liquidWave(vec2 xz, float t) {
        float r = length(xz);
        float w1 = sin(r * 17.0 - t * 3.3) * 0.014;
        float w2 = sin(xz.x * 13.5 + xz.y * 9.8 + t * 2.5) * 0.0085;
        float w3 = cos(xz.x * 11.0 - xz.y * 14.0 - t * 2.9) * 0.007;
        return w1 + w2 + w3;
      }

      void main() {
        vec3 pos = position;
        float topMask = smoothstep(0.02, 0.14, pos.y);
        float radial = length(pos.xz);
        float radialEdge = 1.0 - smoothstep(0.75, 1.02, radial);
        float waveMask = topMask * (0.35 + 0.65 * radialEdge) * uFluidity;

        float ang = atan(pos.z, pos.x);
        float organicLobe =
          (sin(ang * 3.0 + uTime * 0.45) * 0.038 +
           cos(ang * 5.0 - uTime * 0.65) * 0.022 +
           sin(ang * 2.0 - uTime * 0.32) * 0.03) * smoothstep(0.18, 0.78, radial) * uFluidity;
        vec2 radDir = normalize(pos.xz + vec2(0.0001));
        pos.xz += radDir * organicLobe;

        float h = liquidWave(pos.xz, uTime) * waveMask * 0.68;
        pos.y = max(0.0, pos.y + h);

        float eps = 0.02;
        float hx = liquidWave(pos.xz + vec2(eps, 0.0), uTime) * waveMask;
        float hz = liquidWave(pos.xz + vec2(0.0, eps), uTime) * waveMask;
        vec3 n = normalize(normal + vec3((h - hx) / eps, 0.0, (h - hz) / eps) * 1.45);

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
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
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

      vec3 sampleLiquidMetalEnv(vec3 R) {
        vec3 d = normalize(R);
        float az = atan(d.z, d.x);
        float el = asin(clamp(d.y, -1.0, 1.0));
        vec3 horizon = vec3(0.72, 0.64, 0.58);
        vec3 zenith = vec3(0.95, 0.97, 1.0);
        vec3 env = mix(horizon, zenith, smoothstep(-0.15, 0.85, d.y));
        float strip1 = smoothstep(0.60, 0.92, sin(az * 3.0 + el * 4.5));
        float strip2 = smoothstep(0.72, 0.96, cos(az * 5.0 - el * 3.0));
        env += vec3(0.58, 0.52, 0.46) * strip1 + vec3(0.45, 0.48, 0.54) * strip2;
        float trough = smoothstep(0.25, 0.85, -sin(az * 3.0 + el * 4.5));
        env *= mix(1.0, 0.48, trough);
        return env;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.5);

        vec2 uv = vLocalPos.xz * 3.6;
        float t = uTime * 0.65;
        vec2 warp = vec2(
          fbm(uv + vec2(t * 0.72, -t * 0.48)),
          fbm(uv + vec2(-t * 0.58, t * 0.82) + vec2(4.2, 1.7))
        );
        float flow1 = fbm(uv * 1.5 + warp * 2.2 - vec2(0.0, t * 0.42));
        float flow2 = fbm(uv * 2.9 - warp * 1.65 + vec2(t * 0.48, t * 0.28));

        float radial = length(vLocalPos.xz);
        float centerHeat = 1.0 - smoothstep(0.16, 1.02, radial);

        vec3 liquidMetalRefl = sampleLiquidMetalEnv(R) * vec3(0.94, 0.84, 0.76);
        vec3 darkCrust = vec3(0.26, 0.09, 0.04);
        vec3 deepCopper = vec3(0.74, 0.18, 0.02);
        vec3 moltenOrange = vec3(1.0, 0.42, 0.05);
        vec3 moltenGold = vec3(1.0, 0.74, 0.22);
        vec3 whiteHotCore = vec3(1.0, 0.93, 0.72);

        float magmaField = clamp(flow1 * 0.68 + flow2 * 0.34 + centerHeat * 0.32 + vWaveHeight * 14.0, 0.0, 1.0);
        vec3 moltenGlow = mix(darkCrust, deepCopper, smoothstep(0.08, 0.32, magmaField));
        moltenGlow = mix(moltenGlow, moltenOrange, smoothstep(0.30, 0.58, magmaField));
        moltenGlow = mix(moltenGlow, moltenGold, smoothstep(0.56, 0.82, magmaField));
        moltenGlow = mix(moltenGlow, whiteHotCore, smoothstep(0.82, 0.98, magmaField));

        float liquidMirrorFactor = mix(0.56, 0.82, fresnel) * (1.0 - smoothstep(0.68, 0.96, magmaField) * 0.45);
        vec3 col = mix(moltenGlow * (0.72 + 0.34 * uHeat), liquidMetalRefl * 1.04, liquidMirrorFactor);

        vec3 L1 = normalize(vec3(0.42, 0.85, 0.38));
        vec3 L2 = normalize(vec3(-0.58, 0.72, 0.38));
        float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 130.0) * 1.45;
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 96.0) * 0.92;
        col += vec3(1.0, 0.96, 0.88) * (spec1 + spec2);

        float meniscusGlow = smoothstep(0.72, 0.98, radial) * (1.0 - smoothstep(0.98, 1.12, radial));
        col += vec3(0.98, 0.44, 0.08) * meniscusGlow * 0.28;

        gl_FragColor = vec4(col, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Generates realistic granular dark metallic titanium powder bed textures (albedo + bump) for the DMLS 3D printer.
 */
function createPowderBedMaps(maxAnisotropy: number): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  aCtx.fillStyle = '#24272d';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let s = 91823;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < 18000; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.7 + rnd() * 1.4;
    const shade = Math.round(28 + rnd() * 34);
    aCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
    aCtx.fillRect(x, y, r, r);

    const bShade = Math.round(92 + rnd() * 78);
    bCtx.fillStyle = `rgb(${bShade}, ${bShade}, ${bShade})`;
    bCtx.fillRect(x, y, r, r);
  }

  for (let y = 0; y < size; y += 3) {
    const alpha = 0.04 + rnd() * 0.05;
    aCtx.fillStyle = `rgba(180, 192, 210, ${alpha})`;
    aCtx.fillRect(0, y, size, 1);
  }

  aCtx.strokeStyle = 'rgba(210, 224, 240, 0.12)';
  aCtx.lineWidth = 1;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i, size);
    aCtx.stroke();
    aCtx.beginPath();
    aCtx.moveTo(0, i);
    aCtx.lineTo(size, i);
    aCtx.stroke();
  }

  aCtx.strokeStyle = 'rgba(255, 178, 108, 0.28)';
  aCtx.lineWidth = 1.25;
  for (const r of [64, 118, 172]) {
    aCtx.beginPath();
    aCtx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    aCtx.stroke();
  }

  const albedoMap = new THREE.CanvasTexture(aCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = maxAnisotropy;
  albedoMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return {
    albedoMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      bumpMap.dispose();
    },
  };
}



interface DmlsPrintUniforms {
  uPrintMode: { value: number };
  uLayerPrevY: { value: number };
  uLayerNextY: { value: number };
  uLeftDoneY: { value: number };
  uRightDoneY: { value: number };
  uSweepX: { value: number };
  uSweepDir: { value: number };
  uSweepSide: { value: number };
  uProngClipY: { value: THREE.Vector4 };
  uCrownBaseTopY: { value: number };
  uHotPointLocal: { value: THREE.Vector3 };
  uLaserActive: { value: number };
  uPrinterInverseMatrix: { value: THREE.Matrix4 };
  uSolidBottomEndY: { value: number };
  uSolidTopStartY: { value: number };
}

/**
 * Injects a deterministic scroll-driven DMLS 3D-printing shader in printerGroup local coordinates:
 * - Strictly discards everything above the current layer.
 * - Tracks Left and Right band walls independently so the side the nozzle has not reached stays one layer lower.
 * - Tracks all 4 prongs individually via uProngClipY (vec4).
 * - Illuminates ONLY a tight amber-orange hot spot right under uHotPointLocal, cooling quickly to silver titanium.
 */
function applyDmlsBuildShader(
  mat: THREE.MeshPhysicalMaterial,
  uniforms: DmlsPrintUniforms
): void {
  mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPrintMode = uniforms.uPrintMode;
    shader.uniforms.uLayerPrevY = uniforms.uLayerPrevY;
    shader.uniforms.uLayerNextY = uniforms.uLayerNextY;
    shader.uniforms.uLeftDoneY = uniforms.uLeftDoneY;
    shader.uniforms.uRightDoneY = uniforms.uRightDoneY;
    shader.uniforms.uSweepX = uniforms.uSweepX;
    shader.uniforms.uSweepDir = uniforms.uSweepDir;
    shader.uniforms.uSweepSide = uniforms.uSweepSide;
    shader.uniforms.uProngClipY = uniforms.uProngClipY;
    shader.uniforms.uCrownBaseTopY = uniforms.uCrownBaseTopY;
    shader.uniforms.uHotPointLocal = uniforms.uHotPointLocal;
    shader.uniforms.uLaserActive = uniforms.uLaserActive;
    shader.uniforms.uPrinterInverseMatrix = uniforms.uPrinterInverseMatrix;
    shader.uniforms.uSolidBottomEndY = uniforms.uSolidBottomEndY;
    shader.uniforms.uSolidTopStartY = uniforms.uSolidTopStartY;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform mat4 uPrinterInverseMatrix;
         varying vec3 vPrintLocalPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 pWorld = modelMatrix * vec4(transformed, 1.0);
         vPrintLocalPos = (uPrinterInverseMatrix * pWorld).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uPrintMode;
         uniform float uLayerPrevY;
         uniform float uLayerNextY;
         uniform float uLeftDoneY;
         uniform float uRightDoneY;
         uniform float uSweepX;
         uniform float uSweepDir;
         uniform float uSweepSide;
         uniform vec4 uProngClipY;
         uniform float uCrownBaseTopY;
         uniform vec3 uHotPointLocal;
         uniform float uLaserActive;
         uniform float uSolidBottomEndY;
         uniform float uSolidTopStartY;
         varying vec3 vPrintLocalPos;`
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
         if (uPrintMode < 0.5) {
           discard;
         } else if (uPrintMode < 1.5) {
           // Band horizontal layer slicing (left/right side tracked independently)
           if (vPrintLocalPos.y > uLayerNextY) discard;
           if (vPrintLocalPos.y > uLayerPrevY) {
             if (uLayerNextY <= uSolidBottomEndY || uLayerNextY >= uSolidTopStartY) {
               // Bottom & top solid arcs where finger bore is closed: continuous single sweep
               bool kept = uSweepDir > 0.0
                 ? (vPrintLocalPos.x <= uSweepX + 0.008)
                 : (vPrintLocalPos.x >= uSweepX - 0.008);
               if (!kept) discard;
             } else if (vPrintLocalPos.x < 0.0) {
               if (uLeftDoneY < uLayerNextY - 0.0002) {
                 if (uSweepSide < -0.5) {
                   bool kept = uSweepDir > 0.0
                     ? (vPrintLocalPos.x <= uSweepX + 0.006)
                     : (vPrintLocalPos.x >= uSweepX - 0.006);
                   if (!kept) discard;
                 } else {
                   discard;
                 }
               }
             } else {
               if (uRightDoneY < uLayerNextY - 0.0002) {
                 if (uSweepSide > 0.5) {
                   bool kept = uSweepDir > 0.0
                     ? (vPrintLocalPos.x <= uSweepX + 0.006)
                     : (vPrintLocalPos.x >= uSweepX - 0.006);
                   if (!kept) discard;
                 } else {
                   discard;
                 }
               }
             }
           }
         } else if (uPrintMode < 2.5) {
           // Crown base collar & 4 individual prongs
           if (vPrintLocalPos.y > uCrownBaseTopY) {
             float qClip = uProngClipY.x;
             if (vPrintLocalPos.x < 0.0 && vPrintLocalPos.z >= 0.0) qClip = uProngClipY.y;
             else if (vPrintLocalPos.x < 0.0 && vPrintLocalPos.z < 0.0) qClip = uProngClipY.z;
             else if (vPrintLocalPos.x >= 0.0 && vPrintLocalPos.z < 0.0) qClip = uProngClipY.w;
             if (vPrintLocalPos.y > qClip) discard;
           } else if (vPrintLocalPos.y > uLayerNextY) {
             discard;
           } else if (vPrintLocalPos.y > uLayerPrevY) {
             bool kept = uSweepDir > 0.0
               ? (vPrintLocalPos.x <= uSweepX + 0.01)
               : (vPrintLocalPos.x >= uSweepX - 0.01);
             if (!kept) discard;
           }
         }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Authentic fine 15-micron DMLS sintered metal micro-layer striations
         float layerRipple = sin(vPrintLocalPos.y * 540.0) * 0.5 + 0.5;
         diffuseColor.rgb *= mix(0.93, 1.05, layerRipple);

         // Tight localized amber-orange melt pool strictly around the active nozzle print point
         if (uLaserActive > 0.01 && uPrintMode > 0.5 && uPrintMode < 2.5) {
           float dNozzle = length(vPrintLocalPos - uHotPointLocal);
           float hotCore = exp(-dNozzle * dNozzle * 1450.0);
           float coolingOrange = exp(-dNozzle * 38.0) * smoothstep(0.085, 0.0, dNozzle);
           vec3 coolOrange = vec3(0.78, 0.22, 0.02) * coolingOrange * 0.95;
           vec3 hotAmber = vec3(1.0, 0.68, 0.18) * hotCore * 2.25;
           totalEmissiveRadiance += (coolOrange + hotAmber) * uLaserActive;
         }`
      );
  };
  mat.needsUpdate = true;
}

/**
 * Builds the complete 4-stage live scroll-scrubbed Titanium Ring Creation 3D Scene:
 * - STEP 01: RAW ROUGH TITANIUM -> INDUCTION HEATING -> LIQUID TITANIUM
 * - STEP 02: PRECISION 3D PRINTING (Actual upright solitaire titanium ring + 4 prongs sintered layer-by-layer)
 * - STEP 03: HAND DIAMOND SETTING (Macro 4-prong titanium crown + real jeweller's hand setting the 58-facet diamond)
 * - STEP 04: FULL RING PREVIEW (Ring scales cleanly smaller & pulls back into poised full studio showcase)
 */
export function createTitaniumProcessScene(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  initialWidth: number,
  initialHeight: number
): TitaniumProcessController {
  const scene = new THREE.Scene();
  const bgColor = new THREE.Color(0x361a11);
  scene.background = bgColor;
  scene.fog = new THREE.Fog(0x361a11, 7.6, 19.5);
  let useCleanSolidBackdrop = false;

  let viewportWidth = initialWidth;
  const camera = new THREE.PerspectiveCamera(
    36,
    initialWidth / Math.max(initialHeight, 1),
    0.1,
    60
  );
  camera.position.set(0.0, 1.55, 2.6);

  const disposables: { dispose: () => void }[] = [];

  const envMap = createForgeEnvironment(renderer);
  scene.environment = envMap;
  disposables.push(envMap);

  const maxAnisotropy = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
  const woodMaps: ChocolateWoodMaps = createChocolateWoodMaps(maxAnisotropy);
  const spongeMaps: RawTitaniumSpongeMaps = createRawTitaniumSpongeMaps(maxAnisotropy);
  const titaniumMaps: BrushedTitaniumMaps = createBrushedTitaniumMaps(maxAnisotropy);
  const emberTex = createForgeEmberTexture();
  const powderBedMaps = createPowderBedMaps(maxAnisotropy);
  const contactShadowTex = createSoftContactShadowTexture();
  disposables.push(woodMaps, spongeMaps, titaniumMaps, emberTex, powderBedMaps, contactShadowTex);

  // =========================================================================
  // 0. INDUSTRIAL ATELIER BENCH SURFACE & THERMAL POOL
  // =========================================================================
  const tableGeo = new THREE.PlaneGeometry(24, 9.0);
  tableGeo.rotateX(-Math.PI / 2);
  disposables.push(tableGeo);

  woodMaps.albedoMap.repeat.set(3.2, 2.2);
  woodMaps.roughnessMap.repeat.set(3.2, 2.2);
  woodMaps.bumpMap.repeat.set(3.2, 2.2);

  const tableMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xcfb59e),
    map: woodMaps.albedoMap,
    roughnessMap: woodMaps.roughnessMap,
    bumpMap: woodMaps.bumpMap,
    bumpScale: 0.016,
    metalness: 0.08,
    roughness: 0.8,
    envMapIntensity: 0.52,
    transparent: true,
    opacity: 1,
  });
  disposables.push(tableMat);

  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.receiveShadow = !isSoftwareGl;
  tableMesh.position.set(0, BENCH_Y, 1.35);
  tableMesh.renderOrder = 0; // Always draw the walnut bench BEFORE fading puddles & printer
  scene.add(tableMesh);

  const heatPoolGeo = new THREE.PlaneGeometry(4.2, 3.1);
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
  heatPoolMesh.renderOrder = 1;
  scene.add(heatPoolMesh);

  // =========================================================================
  // 1. STEP 01 — RAW ROUGH TITANIUM -> INDUCTION HEATING -> LIQUID TITANIUM
  //    (Directly on the walnut bench — zero dish, coils, ring, or base plate)
  // =========================================================================
  const liquidStageGroup = new THREE.Group();
  scene.add(liquidStageGroup);

  // Soft contact shadow directly under the raw titanium pile / puddle on the bench
  const pileShadowGeo = new THREE.PlaneGeometry(1.26, 1.06);
  pileShadowGeo.rotateX(-Math.PI / 2);
  const pileShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  disposables.push(pileShadowGeo, pileShadowMat);

  const pileShadowMesh = new THREE.Mesh(pileShadowGeo, pileShadowMat);
  pileShadowMesh.position.set(0, BENCH_Y + 0.002, 0);
  pileShadowMesh.renderOrder = 1;
  liquidStageGroup.add(pileShadowMesh);

  const chunkGeos: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const g = createRawTitaniumChunkGeometry(k + 1);
    chunkGeos.push(g);
    disposables.push(g);
  }

  const rawChunkMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xbfc6d0),
    map: spongeMaps.albedoMap,
    roughnessMap: spongeMaps.roughnessMap,
    bumpMap: spongeMaps.bumpMap,
    bumpScale: 0.036,
    metalness: 0.88,
    roughness: 0.34,
    flatShading: true,
    envMapIntensity: 1.65,
    emissive: new THREE.Color(0x9c1604),
    emissiveIntensity: 0,
    transparent: true,
    opacity: 1,
  });
  disposables.push(rawChunkMat);

  let seed = 41891;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const crystalSpecs: CrystalSpec[] = [];
  for (let i = 0; i < 54; i++) {
    const frac = (i + 0.5) / 54;
    const angle = i * 2.39996 + (nextRand() - 0.5) * 0.34;
    const radialNorm = Math.pow(frac, 0.58);
    const rx = Math.cos(angle) * radialNorm * 0.42;
    const rz = Math.sin(angle) * radialNorm * 0.35;
    const baseRad = 0.036 + nextRand() * 0.034;
    // Center chunks mound subtly above the bottom-layer chunks resting flush on BENCH_Y
    const pileLift = radialNorm < 0.55 ? (0.55 - radialNorm) * 0.085 : 0;
    const restY = BENCH_Y + pileLift;

    const mesh = new THREE.Mesh(chunkGeos[i % chunkGeos.length], rawChunkMat);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    const restPos = new THREE.Vector3(rx, restY, rz);
    const meltPos = new THREE.Vector3(rx * 0.2, BENCH_Y, rz * 0.2);
    const baseScale = new THREE.Vector3(
      baseRad * (0.88 + nextRand() * 0.42),
      baseRad * (0.72 + nextRand() * 0.38),
      baseRad * (0.88 + nextRand() * 0.42)
    );
    // Keep pitch/roll modest so bottom-aligned chunk geometry sits firmly on the bench without floating
    const restRot = new THREE.Euler(
      (nextRand() - 0.5) * 0.28,
      nextRand() * Math.PI * 2,
      (nextRand() - 0.5) * 0.28
    );
    mesh.position.copy(restPos);
    mesh.scale.copy(baseScale);
    mesh.rotation.copy(restRot);
    mesh.renderOrder = 2;
    liquidStageGroup.add(mesh);
    crystalSpecs.push({ mesh, restPos, meltPos, baseScale, restRot, delay: radialNorm * 0.48 });
  }

  const moltenLiquidGeo = createMoltenLiquidPuddleGeometry();
  const moltenLiquidMat = createMoltenLiquidMaterial();
  disposables.push(moltenLiquidGeo, moltenLiquidMat);

  const moltenPoolMesh = new THREE.Mesh(moltenLiquidGeo, moltenLiquidMat);
  moltenPoolMesh.position.set(0, BENCH_Y + 0.002, 0);
  moltenPoolMesh.renderOrder = 3; // Draw strictly AFTER the bench so fade never cuts a hole
  moltenPoolMesh.visible = false;
  liquidStageGroup.add(moltenPoolMesh);

  const beadGeo = new THREE.SphereGeometry(1.0, 20, 16);
  disposables.push(beadGeo);
  const liquidBeads: LiquidBeadSpec[] = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.2;
    const dist = 0.36 + nextRand() * 0.16;
    const mesh = new THREE.Mesh(beadGeo, moltenLiquidMat);
    mesh.renderOrder = 3;
    mesh.visible = false;
    liquidStageGroup.add(mesh);
    liquidBeads.push({
      mesh,
      startPos: new THREE.Vector3(
        Math.cos(ang) * dist,
        BENCH_Y + 0.012,
        Math.sin(ang) * dist * 0.86
      ),
      endPos: new THREE.Vector3(
        Math.cos(ang) * 0.07,
        BENCH_Y + 0.016,
        Math.sin(ang) * 0.07
      ),
      baseRadius: 0.032 + nextRand() * 0.022,
      delay: (i % 4) * 0.012,
    });
  }

  // =========================================================================
  // 2. STEP 02 — PRECISION 3D PRINTING (FULL PRINTER AT ~60% SCALE, CENTERED Z=0)
  // =========================================================================
  const printerGroup = new THREE.Group();
  printerGroup.scale.setScalar(PRINTER_SCALE);
  printerGroup.visible = false;
  scene.add(printerGroup);

  const anodizedBodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x20242c),
    metalness: 0.84,
    roughness: 0.34,
    clearcoat: 0.22,
    envMapIntensity: 1.45,
    transparent: true,
    opacity: 1,
  });
  const machinedSteelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xd4dce7),
    map: titaniumMaps.albedoMap,
    roughnessMap: titaniumMaps.roughnessMap,
    metalness: 0.94,
    roughness: 0.2,
    envMapIntensity: 1.85,
    transparent: true,
    opacity: 1,
  });
  const powderBedMat = new THREE.MeshStandardMaterial({
    map: powderBedMaps.albedoMap,
    bumpMap: powderBedMaps.bumpMap,
    bumpScale: 0.012,
    metalness: 0.64,
    roughness: 0.58,
    envMapIntensity: 1.15,
    transparent: true,
    opacity: 1,
  });
  disposables.push(anodizedBodyMat, machinedSteelMat, powderBedMat);

  // Soft contact shadow grounded under the printer base
  const printerShadowGeo = new THREE.PlaneGeometry(1.56, 1.24);
  printerShadowGeo.rotateX(-Math.PI / 2);
  const printerShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  disposables.push(printerShadowGeo, printerShadowMat);
  const printerShadow = new THREE.Mesh(printerShadowGeo, printerShadowMat);
  printerShadow.position.set(0, 0.002, 0);
  printerShadow.renderOrder = 1;
  printerGroup.add(printerShadow);

  // Machined CNC chamber base & recessed titanium powder bed
  const plateBaseGeo = new THREE.BoxGeometry(1.28, 0.08, 1.02);
  const buildBedGeo = new THREE.BoxGeometry(1.0, 0.016, 0.8);
  const boltGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.02, 6);
  disposables.push(plateBaseGeo, buildBedGeo, boltGeo);

  const plateBase = new THREE.Mesh(plateBaseGeo, anodizedBodyMat);
  plateBase.position.set(0, 0.04, 0);
  plateBase.receiveShadow = !isSoftwareGl;
  printerGroup.add(plateBase);

  const buildBed = new THREE.Mesh(buildBedGeo, powderBedMat);
  buildBed.position.set(0, 0.086, 0);
  buildBed.receiveShadow = !isSoftwareGl;
  printerGroup.add(buildBed);

  for (const sx of [-0.55, 0.55]) {
    for (const sz of [-0.42, 0.42]) {
      const bolt = new THREE.Mesh(boltGeo, machinedSteelMat);
      bolt.position.set(sx, 0.088, sz);
      printerGroup.add(bolt);
    }
  }

  // Twin Z-axis columns & linear steel guide rods aligned ON THE EXACT Z = 0 PLANE as the ring
  const pillarGeo = new THREE.BoxGeometry(0.088, 1.38, 0.12);
  const railRodGeo = new THREE.CylinderGeometry(0.017, 0.017, 1.34, 16);
  disposables.push(pillarGeo, railRodGeo);

  for (const side of [-1, 1] as const) {
    const pillar = new THREE.Mesh(pillarGeo, anodizedBodyMat);
    pillar.position.set(side * 0.59, 0.77, 0.0);
    pillar.castShadow = !isSoftwareGl;
    printerGroup.add(pillar);

    const rod = new THREE.Mesh(railRodGeo, machinedSteelMat);
    rod.position.set(side * 0.505, 0.77, 0.0);
    printerGroup.add(rod);
  }

  // Top frame bar directly spanning both side posts at Z = 0
  const topArchGeo = new THREE.BoxGeometry(1.3, 0.072, 0.15);
  disposables.push(topArchGeo);
  const topArch = new THREE.Mesh(topArchGeo, anodizedBodyMat);
  topArch.position.set(0, 1.48, 0.0);
  printerGroup.add(topArch);

  // Moving Z-elevator gantry bridge centered at Z = 0 (always rides ABOVE active layer, never intersects ring)
  const gantryBridge = new THREE.Group();
  gantryBridge.position.set(0, NOZZLE_PARK_Y, 0);
  printerGroup.add(gantryBridge);

  const crossBeamGeo = new THREE.BoxGeometry(1.12, 0.06, 0.11);
  const crossRodGeo = new THREE.CylinderGeometry(0.013, 0.013, 1.06, 14);
  crossRodGeo.rotateZ(Math.PI / 2);
  const endCarriageGeo = new THREE.BoxGeometry(0.075, 0.09, 0.09);
  disposables.push(crossBeamGeo, crossRodGeo, endCarriageGeo);

  const crossBeam = new THREE.Mesh(crossBeamGeo, anodizedBodyMat);
  crossBeam.position.set(0, 0.27, 0);
  gantryBridge.add(crossBeam);

  const crossRod = new THREE.Mesh(crossRodGeo, machinedSteelMat);
  crossRod.position.set(0, 0.215, 0);
  gantryBridge.add(crossRod);

  for (const side of [-1, 1] as const) {
    const collar = new THREE.Mesh(endCarriageGeo, machinedSteelMat);
    collar.position.set(side * 0.505, 0.245, 0);
    gantryBridge.add(collar);
  }

  // Print head group whose local ORIGIN (0, 0, 0) IS the exact nozzle tip
  const printHead = new THREE.Group();
  gantryBridge.add(printHead);

  const headHousingGeo = new THREE.BoxGeometry(0.15, 0.145, 0.14);
  const lensCollarGeo = new THREE.TorusGeometry(0.036, 0.007, 12, 24);
  lensCollarGeo.rotateX(Math.PI / 2);
  const nozzleConeGeo = new THREE.ConeGeometry(0.034, 0.078, 24);
  nozzleConeGeo.rotateX(Math.PI);
  const zArmGeo = new THREE.BoxGeometry(0.055, 0.03, 0.18);
  disposables.push(headHousingGeo, lensCollarGeo, nozzleConeGeo, zArmGeo);

  const zArm = new THREE.Mesh(zArmGeo, machinedSteelMat);
  zArm.position.set(0, 0.20, 0);
  printHead.add(zArm);

  const headHousing = new THREE.Mesh(headHousingGeo, anodizedBodyMat);
  headHousing.position.set(0, 0.145, 0);
  printHead.add(headHousing);

  const lensCollar = new THREE.Mesh(lensCollarGeo, machinedSteelMat);
  lensCollar.position.set(0, 0.072, 0);
  printHead.add(lensCollar);

  const nozzleCone = new THREE.Mesh(nozzleConeGeo, machinedSteelMat);
  nozzleCone.position.set(0, 0.039, 0);
  printHead.add(nozzleCone);

  // Ultra-short precision sintering laser beam hanging straight down from nozzle tip (local y = 0)
  const laserCoreGeo = new THREE.CylinderGeometry(0.0022, 0.004, 1.0, 10, 1, true);
  laserCoreGeo.translate(0, -0.5, 0);
  const laserHaloGeo = new THREE.CylinderGeometry(0.0056, 0.013, 1.0, 12, 1, true);
  laserHaloGeo.translate(0, -0.5, 0);

  const laserCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff6e0),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const laserHaloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff922b),
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(laserCoreGeo, laserHaloGeo, laserCoreMat, laserHaloMat);

  const laserCore = new THREE.Mesh(laserCoreGeo, laserCoreMat);
  laserCore.scale.set(1, LASER_GAP_LOCAL, 1);
  laserCore.renderOrder = 14;
  printHead.add(laserCore);

  const laserHalo = new THREE.Mesh(laserHaloGeo, laserHaloMat);
  laserHalo.scale.set(1, LASER_GAP_LOCAL, 1);
  laserHalo.renderOrder = 14;
  printHead.add(laserHalo);

  // Compact sinter glow dot pinned strictly to active printPoint
  const sinterSpotGeo = new THREE.SphereGeometry(0.02, 14, 12);
  const sinterSpotMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffc966),
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(sinterSpotGeo, sinterSpotMat);
  const sinterSpot = new THREE.Mesh(sinterSpotGeo, sinterSpotMat);
  sinterSpot.renderOrder = 14;
  printerGroup.add(sinterSpot);

  const sparkGeo = new THREE.SphereGeometry(0.006, 6, 6);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffb84d),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(sparkGeo, sparkMat);

  const laserSparks: LaserSparkSpec[] = [];
  for (let i = 0; i < 16; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat);
    mesh.visible = false;
    mesh.renderOrder = 14;
    printerGroup.add(mesh);
    laserSparks.push({
      mesh,
      angle: (i / 16) * Math.PI * 2 + nextRand() * 0.4,
      speed: 0.13 + nextRand() * 0.15,
      lift: 0.10 + nextRand() * 0.13,
      phaseOffset: nextRand(),
    });
  }

  // Shared deterministic shader uniforms for the printed solitaire ring
  const printShaderUniforms: DmlsPrintUniforms = {
    uPrintMode: { value: 0 },
    uLayerPrevY: { value: -10.0 },
    uLayerNextY: { value: -10.0 },
    uLeftDoneY: { value: -10.0 },
    uRightDoneY: { value: -10.0 },
    uSweepX: { value: 0.0 },
    uSweepDir: { value: 1.0 },
    uSweepSide: { value: 0.0 },
    uProngClipY: { value: new THREE.Vector4(-10, -10, -10, -10) },
    uCrownBaseTopY: { value: CROWN_BASE_TOP_LOCAL_Y },
    uHotPointLocal: { value: new THREE.Vector3(0, 0, 0) },
    uLaserActive: { value: 0.0 },
    uPrinterInverseMatrix: { value: new THREE.Matrix4() },
    uSolidBottomEndY: { value: BAND_INNER_BOT_LOCAL_Y + 0.008 },
    uSolidTopStartY: { value: BAND_INNER_TOP_LOCAL_Y - 0.004 },
  };

  const printedRingAsset: TitaniumRingAsset = createTitaniumRing(titaniumMaps);
  disposables.push(printedRingAsset);

  // Hide diamond & cathedral arches during metal 3D printing
  printedRingAsset.parts.diamondMesh.visible = false;
  for (const child of printedRingAsset.parts.settingGroup.children) {
    if (child.name === 'CathedralArchLeft' || child.name === 'CathedralArchRight') {
      child.visible = false;
    }
  }

  printedRingAsset.materials.polishedMetal.color.set(0xd2dae4);
  printedRingAsset.materials.polishedMetal.map = spongeMaps.albedoMap;
  printedRingAsset.materials.polishedMetal.roughnessMap = spongeMaps.roughnessMap;
  printedRingAsset.materials.polishedMetal.bumpMap = spongeMaps.bumpMap;
  printedRingAsset.materials.polishedMetal.bumpScale = 0.0085;
  printedRingAsset.materials.polishedMetal.metalness = 0.9;
  printedRingAsset.materials.polishedMetal.roughness = 0.28;
  printedRingAsset.materials.polishedMetal.clearcoat = 0.2;
  printedRingAsset.materials.polishedMetal.envMapIntensity = 1.65;
  applyDmlsBuildShader(printedRingAsset.materials.polishedMetal, printShaderUniforms);

  printedRingAsset.materials.galleryAccent.color.set(0xd7dfe8);
  printedRingAsset.materials.galleryAccent.bumpMap = spongeMaps.bumpMap;
  printedRingAsset.materials.galleryAccent.bumpScale = 0.007;
  printedRingAsset.materials.galleryAccent.metalness = 0.9;
  printedRingAsset.materials.galleryAccent.roughness = 0.26;
  applyDmlsBuildShader(printedRingAsset.materials.galleryAccent, printShaderUniforms);

  const printedRingPivot = new THREE.Group();
  printedRingPivot.position.set(0, PRINT_RING_LOCAL_CENTER_Y, 0);
  printedRingPivot.rotation.set(0, 0, 0);
  printedRingPivot.scale.setScalar(PRINT_RING_LOCAL_SCALE);
  printedRingPivot.add(printedRingAsset.group);
  printerGroup.add(printedRingPivot);

  // Fine industrial DMLS support pins — each individually bottom-pivoted so they print one by one left-to-right!
  const supportPinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x9ca5b2),
    metalness: 0.86,
    roughness: 0.36,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 1,
  });
  disposables.push(supportPinMat);

  const supportPinsGroup = new THREE.Group();
  printerGroup.add(supportPinsGroup);

  const pinSpecs: { x: number; h: number }[] = [
    { x: -0.180, h: 0.174 },
    { x: -0.120, h: 0.136 },
    { x: -0.060, h: 0.115 },
    { x: 0.0, h: 0.109 },
    { x: 0.060, h: 0.115 },
    { x: 0.120, h: 0.136 },
    { x: 0.180, h: 0.174 },
  ];
  const supportPinMeshes: THREE.Mesh[] = [];
  for (const pin of pinSpecs) {
    const pinGeo = new THREE.CylinderGeometry(0.0036, 0.007, pin.h, 8);
    // Translate geometry so local y = 0 sits flush at the bed top for clean bottom-up scaling
    pinGeo.translate(0, pin.h * 0.5, 0);
    disposables.push(pinGeo);
    const pinMesh = new THREE.Mesh(pinGeo, supportPinMat);
    pinMesh.position.set(pin.x, BED_TOP_Y, 0);
    pinMesh.visible = false;
    supportPinsGroup.add(pinMesh);
    supportPinMeshes.push(pinMesh);
  }

  // Ensure ALL printer structural parts & supports ALWAYS draw strictly AFTER the bench (renderOrder = 10)
  // and the solid printed ring draws strictly AFTER the fading printer frame (renderOrder = 12)
  printerGroup.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      obj !== printerShadow &&
      obj !== laserCore &&
      obj !== laserHalo &&
      obj !== sinterSpot
    ) {
      obj.renderOrder = 10;
    }
  });
  printedRingAsset.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.renderOrder = 12;
    }
  });
  for (const sp of laserSparks) {
    sp.mesh.renderOrder = 14;
  }

  // =========================================================================
  // 3. STEP 03 REAL HAND DIAMOND SETTING -> STEP 04 FULL PREVIEW
  // =========================================================================
  const ringAsset: TitaniumRingAsset = createTitaniumRing(titaniumMaps);
  disposables.push(ringAsset);

  ringAsset.materials.polishedMetal.color.set(0xeaf0f8);
  ringAsset.materials.polishedMetal.map = titaniumMaps.albedoMap;
  ringAsset.materials.polishedMetal.roughnessMap = titaniumMaps.roughnessMap;
  ringAsset.materials.polishedMetal.bumpMap = titaniumMaps.bumpMap;
  ringAsset.materials.polishedMetal.bumpScale = 0.0038;
  ringAsset.materials.polishedMetal.metalness = 0.92;
  ringAsset.materials.polishedMetal.roughness = 0.14;
  ringAsset.materials.polishedMetal.anisotropy = 0.84;
  ringAsset.materials.polishedMetal.clearcoat = 0.56;
  ringAsset.materials.polishedMetal.clearcoatRoughness = 0.1;
  ringAsset.materials.polishedMetal.envMapIntensity = 1.9;

  ringAsset.materials.galleryAccent.color.set(0xf2f6fc);
  ringAsset.materials.galleryAccent.roughness = 0.11;
  ringAsset.materials.galleryAccent.metalness = 0.92;

  const ringHeatUniform = { value: 0 };
  ringAsset.materials.polishedMetal.onBeforeCompile = (shader) => {
    shader.uniforms.uRingHeat = ringHeatUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vRWorldPos;
         varying vec3 vRWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 rwp = modelMatrix * vec4(transformed, 1.0);
         vRWorldPos = rwp.xyz;
         vRWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uRingHeat;
         varying vec3 vRWorldPos;
         varying vec3 vRWorldNormal;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         if (uRingHeat > 0.005) {
           vec3 rv = normalize(cameraPosition - vRWorldPos);
           float rFres = pow(1.0 - max(dot(normalize(vRWorldNormal), rv), 0.0), 1.9);
           vec3 forgeCopper = vec3(0.92, 0.28, 0.04);
           vec3 moltenAmber = vec3(1.0, 0.62, 0.18);
           vec3 col = mix(forgeCopper, moltenAmber, smoothstep(0.3, 1.0, uRingHeat));
           totalEmissiveRadiance += col * uRingHeat * (0.45 + rFres * 0.55);
         }`
      );
  };

  // Keep the 4-prong basket intact on the ring as it emerges from the printer!
  const BASKET_ANCHOR_Y = 0.945;
  const basketPivot = new THREE.Group();
  basketPivot.position.set(0, BASKET_ANCHOR_Y, 0);
  ringAsset.parts.settingGroup.add(basketPivot);

  const cathedralArches: THREE.Object3D[] = [];
  for (const child of [...ringAsset.parts.settingGroup.children]) {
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

  // =========================================================================
  // 5. RISING THERMAL EMBER SPARKS (ZERO-GC)
  // =========================================================================
  const emberCount = 58;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberSeeds = new Float32Array(emberCount * 3);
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
        p.y = 0.08 + life * 1.68;
        p.z += cos(uTime * 1.3 + aSeed.y * 8.5) * 0.08 * life;
        vAlpha = sin(life * 3.14159) * uIntensity;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = (20.0 * aSeed.z * uPixelRatio) / max(-mvPosition.z, 1.0);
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
  // 6. STUDIO + INDUSTRIAL + THERMAL LIGHTING RIG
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

  const frontFillLight = new THREE.DirectionalLight(0xf2f7ff, 1.65);
  frontFillLight.position.set(-2.6, 2.8, 4.4);
  scene.add(frontFillLight);

  const rimLight = new THREE.DirectionalLight(0xe4eeff, 2.0);
  rimLight.position.set(-4.0, 3.4, -3.2);
  scene.add(rimLight);

  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const overheadSoftbox = new THREE.RectAreaLight(0xffffff, 4.2, 6.4, 2.0);
    overheadSoftbox.position.set(0.2, 4.0, 1.4);
    overheadSoftbox.lookAt(0, 0.35, 0);
    scene.add(overheadSoftbox);
  }

  const forgeLight = new THREE.PointLight(0xff7824, 0, 6.8, 1.75);
  forgeLight.position.set(0, 0.45, 0.2);
  scene.add(forgeLight);

  // Single tiny short-range light right at the nozzle tip (lights only the ring and bed directly beneath it)
  const laserLight = new THREE.PointLight(0xffa94d, 0, 0.42, 2.4);
  laserLight.position.set(0, 0.3, 0);
  scene.add(laserLight);

  // Pre-allocated scratch helpers (zero per-frame GC)
  const scratchCamPos = new THREE.Vector3();
  const scratchLookAt = new THREE.Vector3();
  const scratchGrade5Color = new THREE.Color(0xeaf0f8);
  const scratchForgeAmber = new THREE.Color(0xe85a12);
  const scratchRawColdColor = new THREE.Color(0xbfc6d0);
  const scratchHeatedMidColor = new THREE.Color(0xf06528);
  const scratchHeatedAmberColor = new THREE.Color(0xffb552);
  const scratchCherryEmissive = new THREE.Color(0x9c1604);
  const scratchOrangeEmissive = new THREE.Color(0xf2520a);
  const scratchAmberEmissive = new THREE.Color(0xffa634);
  const forgeBgColor = new THREE.Color(0x361a11);
  const printerBgColor = new THREE.Color(0x361a11);
  const primaryBrandColor = new THREE.Color(0x361a11);
  const forgeGroundBounce = new THREE.Color(0x4d2619);
  const primaryGroundBounce = new THREE.Color(0x4d2619);
  const scratchPrintPointLocal = new THREE.Vector3();
  const scratchPrintPointWorld = new THREE.Vector3();
  const scratchDiamondWorld = new THREE.Vector3();
  const scratchDiamondNdc = new THREE.Vector3();

  let viewportHeight = initialHeight;

  const handFrame: HandOverlayFrame = {
    visible: false,
    tipScreenX: 0.5,
    tipScreenY: 0.5,
    opacity: 0,
    rotationDeg: 0,
    scale: 1,
    seatFlash: 0,
  };

  let step04Spin = 0;
  let lastElapsedSec = 0;

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  return {
    update(progress, elapsedSec, pointerX, pointerY) {
      const p = clamp01(progress);
      const dt = lastElapsedSec > 0 ? Math.min(Math.max(elapsedSec - lastElapsedSec, 0), 0.1) : 0;
      lastElapsedSec = elapsedSec;

      // --- STEP 01: RAW ROUGH TITANIUM -> INDUCTION HEATING -> LIQUID TITANIUM ---
      // Fully fades out at STAGE1_FADE_END (0.272) BEFORE printer appears at PRINTER_IN_START (0.284)
      const stage1FadeOut = 1 - smoothstep(STAGE1_FADE_START, STAGE1_FADE_END, p);
      liquidStageGroup.visible = stage1FadeOut > 0.005;

      const heatRamp = smoothstep(0.048, 0.165, p);
      const chunkDisappear = 1 - smoothstep(0.162, 0.215, p);
      const poolAppear = smoothstep(0.115, 0.205, p);

      if (liquidStageGroup.visible) {
        pileShadowMat.opacity = THREE.MathUtils.lerp(0.76, 0.52, poolAppear) * stage1FadeOut;

        // Silver -> cherry red -> orange -> amber progression strictly on the titanium pieces
        if (heatRamp < 0.5) {
          rawChunkMat.color
            .copy(scratchRawColdColor)
            .lerp(scratchHeatedMidColor, heatRamp * 1.4);
          rawChunkMat.emissive
            .copy(scratchCherryEmissive)
            .lerp(scratchOrangeEmissive, heatRamp * 2.0);
        } else {
          rawChunkMat.color
            .copy(scratchHeatedMidColor)
            .lerp(scratchHeatedAmberColor, (heatRamp - 0.5) * 1.8);
          rawChunkMat.emissive
            .copy(scratchOrangeEmissive)
            .lerp(scratchAmberEmissive, (heatRamp - 0.5) * 2.0);
        }
        rawChunkMat.emissiveIntensity = Math.pow(heatRamp, 1.15) * 1.55 * stage1FadeOut;
        rawChunkMat.roughness = THREE.MathUtils.lerp(0.34, 0.16, heatRamp);
        rawChunkMat.opacity = clamp01(stage1FadeOut * 1.25);
        rawChunkMat.depthWrite = stage1FadeOut >= 0.99;

        for (let i = 0; i < crystalSpecs.length; i++) {
          const c = crystalSpecs[i];
          const localMelt = smoothstep(0.105 + c.delay * 0.06, 0.195 + c.delay * 0.035, p);
          const localVis = chunkDisappear * (1 - localMelt * 0.72) * stage1FadeOut;
          c.mesh.visible = localVis > 0.015;
          if (c.mesh.visible) {
            c.mesh.position.lerpVectors(c.restPos, c.meltPos, localMelt);
            c.mesh.scale.set(
              c.baseScale.x * Math.max(0.05, 1 - localMelt * 0.3),
              c.baseScale.y * Math.max(0.05, (1 - localMelt * 0.72) * chunkDisappear),
              c.baseScale.z * Math.max(0.05, 1 - localMelt * 0.3)
            );
          }
        }

        const poolActive = poolAppear * stage1FadeOut;
        const puddleOpacity = clamp01(poolActive * 1.15);
        moltenPoolMesh.visible = puddleOpacity > 0.008;
        moltenLiquidMat.depthWrite = false; // Never write depth while fading so bench stays 100% visible
        if (moltenPoolMesh.visible) {
          // Shrink puddle smoothly to its center as it fades out
          const shrinkOut = smoothstep(0.0, 1.0, stage1FadeOut);
          const pulse = 1.0 + Math.sin(elapsedSec * 2.4) * 0.014;
          const radXZ = THREE.MathUtils.lerp(0.18, 0.56, poolAppear) * shrinkOut * pulse;
          const heightY = THREE.MathUtils.lerp(0.22, 0.58, poolAppear) * shrinkOut;
          moltenPoolMesh.scale.set(Math.max(0.001, radXZ), Math.max(0.001, heightY), Math.max(0.001, radXZ * 0.92));
          moltenLiquidMat.uniforms.uTime.value = elapsedSec;
          moltenLiquidMat.uniforms.uHeat.value = THREE.MathUtils.lerp(0.65, 1.12, poolAppear);
          moltenLiquidMat.uniforms.uFluidity.value = THREE.MathUtils.lerp(0.35, 1.0, poolAppear);
          moltenLiquidMat.uniforms.uOpacity.value = puddleOpacity;
        }

        for (let i = 0; i < liquidBeads.length; i++) {
          const b = liquidBeads[i];
          const beadAppear = smoothstep(0.11 + b.delay, 0.145 + b.delay, p);
          const merge = smoothstep(0.13 + b.delay, 0.225 + b.delay, p);
          const beadVanish = 1 - smoothstep(0.195 + b.delay, 0.235 + b.delay, p);
          const s = beadAppear * beadVanish * stage1FadeOut;
          b.mesh.visible = s > 0.02;
          if (b.mesh.visible) {
            b.mesh.position.lerpVectors(b.startPos, b.endPos, merge);
            const r = b.baseRadius * s;
            b.mesh.scale.set(r * 1.25, r * 0.38, r * 1.1);
          }
        }
      } else {
        moltenPoolMesh.visible = false;
        moltenLiquidMat.uniforms.uOpacity.value = 0;
        moltenLiquidMat.depthWrite = false;
      }

      // Compute responsive framing constants upfront so printer position & handoff share exact world coordinates
      const aspect = Math.max(0.4, viewportWidth / Math.max(viewportHeight, 1));
      const desktopRatio = clamp01((viewportWidth - 768) / 560);
      const leftOffset = -0.22 * desktopRatio;
      const printerOffsetX = 0.08 * desktopRatio;

      // --- STEP 02: PRECISION 3D PRINTING (SINGLE SCROLL-DRIVEN printProgress 0..1) ---
      const printerIn = smoothstep(PRINTER_IN_START, PRINTER_IN_END, p);
      const printerOut = 1 - smoothstep(PRINTER_OUT_START, PRINTER_OUT_END, p);
      const printerEnv = printerIn * printerOut;
      const handoffToSetting = p >= PRINTER_OUT_END;

      printerGroup.position.set(printerOffsetX, BENCH_Y, 0);
      printerGroup.scale.setScalar(PRINTER_SCALE);
      printerGroup.visible = printerEnv > 0.004;

      // ONE scroll-only value (0 to 1) driving nozzle, supports, ring growth, beam, sparks, and glow
      const printProgress = clamp01((p - PRINT_START_P) / (PRINT_END_P - PRINT_START_P));

      if (printerGroup.visible) {
        // Unified fade of the COMPLETE printer assembly as one object (renderOrder = 10 prevents bench overlap)
        const solidDepth = printerEnv > 0.985;
        anodizedBodyMat.opacity = printerEnv;
        anodizedBodyMat.depthWrite = solidDepth;
        machinedSteelMat.opacity = printerEnv;
        machinedSteelMat.depthWrite = solidDepth;
        powderBedMat.opacity = printerEnv;
        powderBedMat.depthWrite = solidDepth;
        printerShadowMat.opacity = 0.58 * printerEnv;
        supportPinMat.opacity = printerEnv;
        supportPinMat.depthWrite = solidDepth;

        // Strictly ONE ring visible at all times: ring stays 100% solid inside fading printer until exact handoff
        printedRingPivot.visible = !handoffToSetting;
        supportPinsGroup.visible = !handoffToSetting && printProgress >= 0.08;

        let nozzleX = pinSpecs[0].x;
        let nozzleTargetY = BED_TOP_Y;
        let nozzleZ = 0;
        let laserOn = false;
        let hotPointX = pinSpecs[0].x;
        let hotPointY = BED_TOP_Y;
        let hotPointZ = 0;

        // Default shader uniforms (nothing printed yet)
        printShaderUniforms.uPrintMode.value = 0;
        printShaderUniforms.uLayerPrevY.value = -10.0;
        printShaderUniforms.uLayerNextY.value = -10.0;
        printShaderUniforms.uLeftDoneY.value = -10.0;
        printShaderUniforms.uRightDoneY.value = -10.0;
        printShaderUniforms.uSweepX.value = 0.0;
        printShaderUniforms.uSweepDir.value = 1.0;
        printShaderUniforms.uSweepSide.value = 0.0;
        printShaderUniforms.uProngClipY.value.set(-10, -10, -10, -10);

        const rOuter = 0.993 * PRINT_RING_LOCAL_SCALE;
        const rInner = 0.875 * PRINT_RING_LOCAL_SCALE;

        if (printProgress < 0.08) {
          // 0.00–0.08: Nozzle moves straight down to bed. Nothing is printed yet.
          const tDown = smoothstep(0.0, 1.0, printProgress / 0.08);
          nozzleX = pinSpecs[0].x;
          nozzleZ = 0;
          nozzleTargetY = THREE.MathUtils.lerp(NOZZLE_PARK_Y, BED_TOP_Y, tDown);
          laserOn = false;
          for (let i = 0; i < supportPinMeshes.length; i++) {
            supportPinMeshes[i].visible = false;
          }
        } else if (printProgress < 0.18) {
          // 0.08–0.18: The 7 supports are printed one by one, left to right, growing up from the bed.
          const uSupp = (printProgress - 0.08) / 0.10;
          const slotFloat = uSupp * pinSpecs.length;
          const activePinIdx = Math.min(pinSpecs.length - 1, Math.floor(slotFloat));
          const activePinT = clamp01(slotFloat - activePinIdx);

          for (let i = 0; i < pinSpecs.length; i++) {
            const pm = supportPinMeshes[i];
            if (i < activePinIdx) {
              pm.visible = true;
              pm.scale.set(1, 1, 1);
            } else if (i === activePinIdx) {
              pm.visible = activePinT > 0.01;
              pm.scale.set(1, Math.max(0.01, activePinT), 1);
            } else {
              pm.visible = false;
            }
          }

          const ap = pinSpecs[activePinIdx];
          nozzleX = ap.x;
          nozzleZ = 0;
          nozzleTargetY = BED_TOP_Y + ap.h * activePinT;
          hotPointX = nozzleX;
          hotPointY = nozzleTargetY;
          hotPointZ = 0;
          laserOn = activePinT > 0.02 && activePinT < 0.99;
        } else if (printProgress < 0.75) {
          // 0.18–0.75: Ring band printed from bottom to top in 64 thin horizontal layers.
          // Every support is fully printed & stays solid under the ring.
          for (let i = 0; i < supportPinMeshes.length; i++) {
            supportPinMeshes[i].visible = true;
            supportPinMeshes[i].scale.set(1, 1, 1);
          }

          const uBand = clamp01((printProgress - 0.18) / (0.75 - 0.18));
          const layerFloat = uBand * NUM_BAND_LAYERS;
          const L = Math.min(NUM_BAND_LAYERS - 1, Math.floor(layerFloat));
          const subT = layerFloat - L;
          const dY = (BAND_TOP_LOCAL_Y - BAND_BOT_LOCAL_Y) / NUM_BAND_LAYERS;
          const yPrev = BAND_BOT_LOCAL_Y + L * dY;
          const yNext = yPrev + dY;
          const isEven = L % 2 === 0; // Even: Left -> Right, Odd: Right -> Left
          const dir = isEven ? 1.0 : -1.0;

          const dyOuter = THREE.MathUtils.clamp(yNext - PRINT_RING_LOCAL_CENTER_Y, -rOuter, rOuter);
          const xOuter = Math.sqrt(Math.max(0.0004, rOuter * rOuter - dyOuter * dyOuter));
          const hasGap = yNext > BAND_INNER_BOT_LOCAL_Y + 0.008 && yNext < BAND_INNER_TOP_LOCAL_Y - 0.004;

          printShaderUniforms.uPrintMode.value = 1;
          printShaderUniforms.uLayerPrevY.value = yPrev;
          printShaderUniforms.uLayerNextY.value = yNext;
          printShaderUniforms.uSweepDir.value = dir;

          if (!hasGap) {
            // Solid lower/upper continuous arc: sweep across entire solid width with beam ON
            const xStart = isEven ? -xOuter : xOuter;
            const xEnd = isEven ? xOuter : -xOuter;
            nozzleX = THREE.MathUtils.lerp(xStart, xEnd, subT);
            nozzleTargetY = yNext;
            nozzleZ = 0;
            printShaderUniforms.uLeftDoneY.value = yPrev;
            printShaderUniforms.uRightDoneY.value = yPrev;
            printShaderUniforms.uSweepSide.value = 0;
            printShaderUniforms.uSweepX.value = nozzleX;
            laserOn = true;
          } else {
            // Open ring finger hole: print first wall, cross empty gap with laser OFF, print second wall
            const dyInner = THREE.MathUtils.clamp(yNext - PRINT_RING_LOCAL_CENTER_Y, -rInner, rInner);
            const xInner = Math.sqrt(Math.max(0.0004, rInner * rInner - dyInner * dyInner));

            if (subT < 0.36) {
              // First wall
              const wt = subT / 0.36;
              nozzleX = isEven
                ? THREE.MathUtils.lerp(-xOuter, -xInner, wt)
                : THREE.MathUtils.lerp(xOuter, xInner, wt);
              nozzleTargetY = yNext;
              nozzleZ = 0;
              printShaderUniforms.uSweepSide.value = isEven ? -1 : 1;
              printShaderUniforms.uLeftDoneY.value = yPrev;
              printShaderUniforms.uRightDoneY.value = yPrev;
              printShaderUniforms.uSweepX.value = nozzleX;
              laserOn = true;
            } else if (subT < 0.64) {
              // Crossing empty gap: beam, sparks, light, and glow ALL OFF!
              const gt = (subT - 0.36) / 0.28;
              nozzleX = isEven
                ? THREE.MathUtils.lerp(-xInner, xInner, gt)
                : THREE.MathUtils.lerp(xInner, -xInner, gt);
              nozzleTargetY = yNext;
              nozzleZ = 0;
              printShaderUniforms.uSweepSide.value = 0;
              printShaderUniforms.uLeftDoneY.value = isEven ? yNext : yPrev;
              printShaderUniforms.uRightDoneY.value = isEven ? yPrev : yNext;
              printShaderUniforms.uSweepX.value = nozzleX;
              laserOn = false;
            } else {
              // Second wall
              const wt = (subT - 0.64) / 0.36;
              nozzleX = isEven
                ? THREE.MathUtils.lerp(xInner, xOuter, wt)
                : THREE.MathUtils.lerp(-xInner, -xOuter, wt);
              nozzleTargetY = yNext;
              nozzleZ = 0;
              printShaderUniforms.uSweepSide.value = isEven ? 1 : -1;
              printShaderUniforms.uLeftDoneY.value = isEven ? yNext : yPrev;
              printShaderUniforms.uRightDoneY.value = isEven ? yPrev : yNext;
              printShaderUniforms.uSweepX.value = nozzleX;
              laserOn = true;
            }
          }

          hotPointX = nozzleX;
          hotPointY = nozzleTargetY;
          hotPointZ = nozzleZ;
        } else if (printProgress < 0.81) {
          // 0.75–0.81: Crown base collar printed from top of shank up to prong base
          for (let i = 0; i < supportPinMeshes.length; i++) {
            supportPinMeshes[i].visible = true;
            supportPinMeshes[i].scale.set(1, 1, 1);
          }

          const uBase = clamp01((printProgress - 0.75) / 0.06);
          const layerFloat = uBase * NUM_CROWN_BASE_LAYERS;
          const L = Math.min(NUM_CROWN_BASE_LAYERS - 1, Math.floor(layerFloat));
          const subT = layerFloat - L;
          const dY = (CROWN_BASE_TOP_LOCAL_Y - BAND_TOP_LOCAL_Y) / NUM_CROWN_BASE_LAYERS;
          const yPrev = BAND_TOP_LOCAL_Y + L * dY;
          const yNext = yPrev + dY;
          const isEven = L % 2 === 0;
          const halfCollar = 0.24 * PRINT_RING_LOCAL_SCALE;

          nozzleX = isEven
            ? THREE.MathUtils.lerp(-halfCollar, halfCollar, subT)
            : THREE.MathUtils.lerp(halfCollar, -halfCollar, subT);
          nozzleZ = 0;
          nozzleTargetY = yNext;
          hotPointX = nozzleX;
          hotPointY = nozzleTargetY;
          hotPointZ = 0;

          printShaderUniforms.uPrintMode.value = 2;
          printShaderUniforms.uLayerPrevY.value = yPrev;
          printShaderUniforms.uLayerNextY.value = yNext;
          printShaderUniforms.uSweepDir.value = isEven ? 1.0 : -1.0;
          printShaderUniforms.uSweepX.value = nozzleX;
          printShaderUniforms.uCrownBaseTopY.value = CROWN_BASE_TOP_LOCAL_Y;
          printShaderUniforms.uProngClipY.value.set(
            CROWN_BASE_TOP_LOCAL_Y,
            CROWN_BASE_TOP_LOCAL_Y,
            CROWN_BASE_TOP_LOCAL_Y,
            CROWN_BASE_TOP_LOCAL_Y
          );
          laserOn = true;
        } else if (printProgress < 0.95) {
          // 0.81–0.95: Four tapered prongs printed cleanly layer by layer up to claw tips
          for (let i = 0; i < supportPinMeshes.length; i++) {
            supportPinMeshes[i].visible = true;
            supportPinMeshes[i].scale.set(1, 1, 1);
          }

          const uProngs = clamp01((printProgress - 0.81) / 0.14);
          const layerFloat = uProngs * NUM_PRONG_LAYERS;
          const L = Math.min(NUM_PRONG_LAYERS - 1, Math.floor(layerFloat));
          const subT = layerFloat - L;
          const dY = (PRINT_MAX_LOCAL_Y - CROWN_BASE_TOP_LOCAL_Y) / NUM_PRONG_LAYERS;
          const yPrev = CROWN_BASE_TOP_LOCAL_Y + L * dY;
          const yNext = yPrev + dY;
          const pRadius = sampleProngRadiusLocal(yNext);

          // Divide layer into 4 prong visits (beam OFF during air jump between prongs!)
          const visitFloat = subT * 4.0;
          const visitIdx = Math.min(3, Math.floor(visitFloat));
          const visitT = visitFloat - visitIdx;
          const curAng = PRONG_ANGLES[visitIdx];
          const nextAng = PRONG_ANGLES[(visitIdx + 1) % 4];

          const curPx = Math.cos(curAng) * pRadius;
          const curPz = Math.sin(curAng) * pRadius;

          if (visitT < 0.62) {
            nozzleX = curPx;
            nozzleZ = curPz;
            nozzleTargetY = yNext;
            laserOn = true;
          } else {
            const jt = (visitT - 0.62) / 0.38;
            nozzleX = THREE.MathUtils.lerp(curPx, Math.cos(nextAng) * pRadius, jt);
            nozzleZ = THREE.MathUtils.lerp(curPz, Math.sin(nextAng) * pRadius, jt);
            nozzleTargetY = yNext;
            laserOn = false;
          }

          hotPointX = curPx;
          hotPointY = yNext;
          hotPointZ = curPz;

          const pHeights = [yPrev, yPrev, yPrev, yPrev];
          for (let q = 0; q < 4; q++) {
            if (q < visitIdx || (q === visitIdx && visitT > 0.08)) {
              pHeights[q] = yNext;
            }
          }

          printShaderUniforms.uPrintMode.value = 2;
          printShaderUniforms.uCrownBaseTopY.value = CROWN_BASE_TOP_LOCAL_Y;
          printShaderUniforms.uLayerPrevY.value = CROWN_BASE_TOP_LOCAL_Y;
          printShaderUniforms.uLayerNextY.value = CROWN_BASE_TOP_LOCAL_Y;
          printShaderUniforms.uProngClipY.value.set(
            pHeights[0],
            pHeights[1],
            pHeights[2],
            pHeights[3]
          );
        } else {
          // 0.95–1.00: Beam and sparks turn OFF and nozzle lifts straight up above finished ring
          for (let i = 0; i < supportPinMeshes.length; i++) {
            supportPinMeshes[i].visible = true;
            supportPinMeshes[i].scale.set(1, 1, 1);
          }

          const tUp = smoothstep(0.0, 1.0, (printProgress - 0.95) / 0.05);
          nozzleX = THREE.MathUtils.lerp(
            Math.cos(PRONG_ANGLES[3]) * sampleProngRadiusLocal(PRINT_MAX_LOCAL_Y),
            0,
            tUp
          );
          nozzleZ = THREE.MathUtils.lerp(
            Math.sin(PRONG_ANGLES[3]) * sampleProngRadiusLocal(PRINT_MAX_LOCAL_Y),
            0,
            tUp
          );
          nozzleTargetY = THREE.MathUtils.lerp(PRINT_MAX_LOCAL_Y, NOZZLE_PARK_Y, tUp);
          laserOn = false;

          printShaderUniforms.uPrintMode.value = 3; // Finished complete ring, zero hot glow
          printShaderUniforms.uProngClipY.value.set(99, 99, 99, 99);
        }

        // Hold completed ring clean & still inside printer (0.498..0.552)
        if (p >= PRINT_END_P) {
          printShaderUniforms.uPrintMode.value = 3;
          laserOn = false;
        }

        // Transform printerGroup matrix for exact shared world/local conversions
        printerGroup.updateMatrixWorld(true);
        printShaderUniforms.uPrinterInverseMatrix.value.copy(printerGroup.matrixWorld).invert();
        printShaderUniforms.uHotPointLocal.value.set(hotPointX, hotPointY, hotPointZ);
        printShaderUniforms.uLaserActive.value = laserOn ? printerEnv : 0;

        scratchPrintPointLocal.set(hotPointX, hotPointY, hotPointZ);
        scratchPrintPointWorld.copy(scratchPrintPointLocal).applyMatrix4(printerGroup.matrixWorld);

        // Position gantry & nozzle tip cleanly directly above the active point (never intersecting ring or prongs!)
        gantryBridge.position.y = nozzleTargetY;
        printHead.position.set(nozzleX, LASER_GAP_LOCAL, nozzleZ);
        zArm.position.z = -nozzleZ * 0.5;
        zArm.scale.z = Math.max(0.6, Math.abs(nozzleZ) / 0.14 + 0.65);

        // Beam, sparks, and sinter glow strictly deterministic from printProgress (NO elapsedSec!)
        laserCore.visible = laserOn;
        laserHalo.visible = laserOn;
        const beamStable = 0.9 + Math.sin(printProgress * 190.0) * 0.1;
        laserCoreMat.opacity = 0.96 * beamStable * printerEnv;
        laserHaloMat.opacity = 0.55 * beamStable * printerEnv;

        sinterSpot.visible = laserOn;
        sinterSpot.position.copy(scratchPrintPointLocal);
        sinterSpot.scale.setScalar((0.88 + Math.sin(printProgress * 220.0) * 0.16) * printerEnv);

        for (let i = 0; i < laserSparks.length; i++) {
          const sp = laserSparks[i];
          sp.mesh.visible = laserOn;
          if (laserOn) {
            const life = (printProgress * 110.0 + sp.phaseOffset) % 1.0;
            const dist = life * sp.speed;
            const arcY = life * sp.lift - life * life * 0.14;
            sp.mesh.position.set(
              scratchPrintPointLocal.x + Math.cos(sp.angle + printProgress * 18.0) * dist,
              scratchPrintPointLocal.y + Math.max(0, arcY),
              scratchPrintPointLocal.z + Math.sin(sp.angle + printProgress * 18.0) * dist
            );
            const sScale = Math.sin(life * Math.PI) * printerEnv;
            sp.mesh.scale.setScalar(Math.max(0.01, sScale));
          }
        }

        // Single small short-range nozzle light lighting only the ring & bed directly beneath it
        laserLight.position.set(
          scratchPrintPointWorld.x,
          scratchPrintPointWorld.y + 0.012,
          scratchPrintPointWorld.z
        );
        laserLight.intensity = laserOn ? 1.45 * printerEnv : 0;
      } else {
        laserLight.intensity = 0;
      }

      // --- STEP 03: REAL HAND DIAMOND SETTING -> STEP 04: FULL PREVIEW ---
      // Exact seamless single-ring handoff at PRINTER_OUT_END (0.552): identical world pos, scale, angle!
      const ringActive = handoffToSetting;
      ringPivot.visible = ringActive;

      const ringHeat = (1 - smoothstep(PRINTER_OUT_END, 0.625, p)) * 0.24;
      const diamondAppear = smoothstep(0.625, 0.66, p);
      const handApproach = smoothstep(0.635, 0.7, p);
      const handLower = smoothstep(0.7, 0.76, p);
      const handWithdraw = smoothstep(0.768, 0.835, p);
      const finalShrink = smoothstep(0.825, 0.93, p);

      if (ringActive) {
        const riseToSetting = smoothstep(PRINTER_OUT_END, 0.635, p);
        const initialScale = THREE.MathUtils.lerp(
          PRINT_RING_WORLD_SCALE,
          SETTING_RING_SCALE,
          riseToSetting
        );
        const activeRingScale = THREE.MathUtils.lerp(
          initialScale,
          FINAL_RING_SCALE,
          finalShrink
        );
        ringPivot.scale.setScalar(activeRingScale);

        const curX = THREE.MathUtils.lerp(printerOffsetX, 0.0, riseToSetting);
        const settingY = THREE.MathUtils.lerp(
          PRINT_RING_WORLD_CENTER_Y,
          BENCH_Y + 0.4,
          riseToSetting
        );
        const finalPreviewY = BENCH_Y + 0.42;
        const curY = THREE.MathUtils.lerp(settingY, finalPreviewY, finalShrink);
        ringPivot.position.set(curX, curY, 0);

        if (finalShrink > 0.001) {
          step04Spin = (step04Spin + dt * 0.22 * finalShrink) % (Math.PI * 2);
        } else {
          step04Spin = 0;
        }
        const previewTiltX = THREE.MathUtils.lerp(0.0, 0.14, finalShrink);
        ringPivot.rotation.set(
          previewTiltX + pointerY * 0.07 * riseToSetting,
          step04Spin + pointerX * 0.18 * riseToSetting,
          0
        );

        ringHeatUniform.value = ringHeat;
        ringAsset.materials.polishedMetal.color.copy(scratchGrade5Color);
        ringAsset.materials.polishedMetal.roughness = THREE.MathUtils.lerp(0.14, 0.28, ringHeat);
        ringAsset.materials.polishedMetal.metalness = THREE.MathUtils.lerp(0.92, 0.78, ringHeat);
        ringAsset.materials.polishedMetal.emissive.copy(scratchForgeAmber);
        ringAsset.materials.polishedMetal.emissiveIntensity = ringHeat * 0.36;

        basketPivot.visible = true;
        const seatTighten = smoothstep(0.755, 0.798, p);
        const targetBasketXZ = THREE.MathUtils.lerp(0.665, 0.635, seatTighten);
        const sxz = THREE.MathUtils.lerp(1.0, targetBasketXZ, riseToSetting);
        const sy = THREE.MathUtils.lerp(1.0, 0.64, riseToSetting);
        basketPivot.scale.set(sxz, sy, sxz);

        for (let c = 0; c < cathedralArches.length; c++) {
          cathedralArches[c].visible = false;
        }

        ringAsset.parts.diamondMesh.visible = diamondAppear > 0.01;
        if (ringAsset.parts.diamondMesh.visible) {
          const localX = THREE.MathUtils.lerp(0.85, 0.0, handApproach);
          const hoverY = THREE.MathUtils.lerp(1.78, 1.49, handApproach);
          const localY = THREE.MathUtils.lerp(hoverY, 1.227, handLower);
          const localZ = THREE.MathUtils.lerp(0.08, 0.0, handApproach);

          ringAsset.parts.diamondMesh.position.set(localX, localY, localZ);
          ringAsset.parts.diamondMesh.scale.setScalar(
            THREE.MathUtils.lerp(0.48, 0.58, diamondAppear)
          );
          ringAsset.parts.diamondMesh.rotation.y = elapsedSec * 0.24 * finalShrink;
          ringAsset.materials.diamondShader.uniforms.uTime.value = elapsedSec;
        }
      }

      // =====================================================================
      // ENVIRONMENT, LIGHTING & THERMAL FX BLENDING
      // =====================================================================
      const printerBgFactor = printerIn * printerOut;
      const primaryBgBlend = smoothstep(PRINTER_OUT_END, 0.635, p);

      if (useCleanSolidBackdrop) {
        bgColor.copy(primaryBrandColor);
        hemiLight.groundColor.copy(primaryGroundBounce);
      } else {
        bgColor
          .copy(forgeBgColor)
          .lerp(printerBgColor, printerBgFactor * 0.85)
          .lerp(primaryBrandColor, primaryBgBlend);
        hemiLight.groundColor.copy(forgeGroundBounce).lerp(primaryGroundBounce, primaryBgBlend);
      }
      scene.background = bgColor;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(bgColor);
      }
      renderer.setClearColor(bgColor, 1);

      const tableOpacity = 1 - primaryBgBlend;
      if (useCleanSolidBackdrop) {
        tableMat.opacity = 0;
        tableMat.depthWrite = false;
        tableMesh.visible = false;
      } else {
        tableMat.opacity = tableOpacity;
        tableMat.depthWrite = tableOpacity >= 0.99;
        tableMesh.visible = tableOpacity > 0.01;
      }

      const stage1Thermal = heatRamp * stage1FadeOut;
      const thermalLevel = clamp01(
        Math.max(
          stage1Thermal * 1.1,
          ringActive ? ringHeat * 0.55 : 0
        )
      );
      const heatShimmer = 1.0 + Math.sin(elapsedSec * 5.2) * 0.04;
      heatPoolMat.opacity = stage1Thermal * 0.42 * tableOpacity;
      heatPoolMesh.visible = heatPoolMat.opacity > 0.004;
      heatPoolMesh.scale.setScalar(
        THREE.MathUtils.lerp(0.56, 1.06, stage1Thermal) * heatShimmer
      );
      forgeLight.intensity = thermalLevel * 4.2 * heatShimmer;

      emberMat.uniforms.uTime.value = elapsedSec;
      emberMat.uniforms.uIntensity.value = stage1Thermal * 0.42;

      // =====================================================================
      // CINEMATIC CAMERA CHOREOGRAPHY (Steady Camera While Printing!)
      // =====================================================================
      const mobileCamZ =
        aspect < 1.0
          ? 1.12 / (2 * Math.tan(THREE.MathUtils.degToRad(18)) * aspect)
          : 0;

      // Step 01: Centered macro in the open area right of left text, clear of right step labels
      let camX = 0.04 + leftOffset;
      let camY = 1.04;
      let camZ = Math.max(2.38, mobileCamZ * 0.88);
      let lookX = leftOffset * 0.92;
      let lookY = 0.11;

      // Step 02: Full 54% printer framed cleanly below heading divider line, shifted slightly right & steady
      const tPrintCam = smoothstep(0.272, 0.308, p);
      camX = THREE.MathUtils.lerp(camX, 0.10 + leftOffset, tPrintCam);
      camY = THREE.MathUtils.lerp(camY, 0.68, tPrintCam);
      camZ = THREE.MathUtils.lerp(camZ, Math.max(2.74, mobileCamZ * 1.06), tPrintCam);
      lookX = THREE.MathUtils.lerp(lookX, leftOffset * 0.92, tPrintCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.54, tPrintCam);

      // Step 03: Intimate centered macro close-up for Real Hand Diamond Setting
      const tSettingCam = smoothstep(PRINTER_OUT_END, 0.635, p);
      camX = THREE.MathUtils.lerp(camX, 0.0, tSettingCam);
      camY = THREE.MathUtils.lerp(camY, 0.6, tSettingCam);
      camZ = THREE.MathUtils.lerp(camZ, Math.max(2.24, mobileCamZ * 0.78), tSettingCam);
      lookX = THREE.MathUtils.lerp(lookX, 0.0, tSettingCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.46, tSettingCam);

      // Step 04: Center the completed ring prominently in frame with smooth balanced scale
      const tFinalCam = smoothstep(0.825, 0.93, p);
      camY = THREE.MathUtils.lerp(camY, 0.56, tFinalCam);
      camZ = THREE.MathUtils.lerp(camZ, Math.max(2.32, mobileCamZ * 0.82), tFinalCam);
      lookX = THREE.MathUtils.lerp(lookX, 0.0, tFinalCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.46, tFinalCam);

      // Hold camera 100% steady while printing (zero sway or pointer drift inside Step 02)
      const camMotionMask = 1.0 - tPrintCam * (1.0 - tSettingCam);
      scratchCamPos.set(
        camX + (pointerX * 0.1 + Math.sin(elapsedSec * 0.35) * 0.01) * camMotionMask,
        camY + (-pointerY * 0.05 + Math.cos(elapsedSec * 0.28) * 0.008) * camMotionMask,
        camZ
      );
      scratchLookAt.set(lookX, lookY, 0);
      camera.position.copy(scratchCamPos);
      camera.lookAt(scratchLookAt);
      camera.updateMatrixWorld(true);

      // =====================================================================
      // REAL JEWELLER'S HAND LOCKED TO 3D DIAMOND IN STEP 03
      // =====================================================================
      const handOpacityIn = smoothstep(0.63, 0.665, p);
      const handOpacityOut = 1 - smoothstep(0.81, 0.855, p);
      const handOpacity = handOpacityIn * handOpacityOut;

      if (handOpacity > 0.005 && ringPivot.visible) {
        ringPivot.updateMatrixWorld(true);
        ringAsset.parts.diamondMesh.getWorldPosition(scratchDiamondWorld);
        scratchDiamondWorld.y += 0.008;
        scratchDiamondNdc.copy(scratchDiamondWorld).project(camera);

        const baseScreenX = (scratchDiamondNdc.x + 1) * 0.5;
        const baseScreenY = (1 - scratchDiamondNdc.y) * 0.5;
        const releaseDriftX = handWithdraw * 0.52;
        const releaseDriftY = -handWithdraw * 0.16;

        handFrame.visible = true;
        handFrame.tipScreenX = baseScreenX + releaseDriftX;
        handFrame.tipScreenY = baseScreenY + releaseDriftY;
        handFrame.opacity = handOpacity;
        handFrame.rotationDeg =
          THREE.MathUtils.lerp(-3.5, 0.0, handApproach) +
          handLower * 1.4 +
          handWithdraw * 3.8;
        handFrame.scale = THREE.MathUtils.lerp(1.04, 1.0, handApproach);
      } else {
        handFrame.visible = false;
        handFrame.opacity = 0;
      }

      handFrame.seatFlash =
        smoothstep(0.75, 0.766, p) * (1 - smoothstep(0.77, 0.8, p));

      const activeStep = p >= 0.825 ? 3 : p >= PRINTER_OUT_END ? 2 : p >= 0.28 ? 1 : 0;
      const phase: ProcessPhaseId =
        activeStep === 3
          ? 'completed'
          : activeStep === 2
            ? 'setting'
            : activeStep === 1
              ? 'printing'
              : 'liquid';
      const meltSubStage: 'raw' | 'heating' | 'liquid' =
        p < 0.055 ? 'raw' : p < 0.17 ? 'heating' : 'liquid';
      const temperatureC = evaluateProcessTemperature(p);
      const showTempHud = p < PRINTER_OUT_END;

      return {
        progress: p,
        activeStep,
        phase,
        meltSubStage,
        temperatureC,
        heatIntensity: thermalLevel,
        showTempHud,
        hand: handFrame,
      };
    },

    setPrimaryTheme(primaryHex, bounceHex, cleanSolidBackdrop = false) {
      primaryBrandColor.setHex(primaryHex);
      primaryGroundBounce.setHex(bounceHex);
      useCleanSolidBackdrop = cleanSolidBackdrop;
    },

    resize(width, height) {
      viewportWidth = width;
      viewportHeight = height;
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
