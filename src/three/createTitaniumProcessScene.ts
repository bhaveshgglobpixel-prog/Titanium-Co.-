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
  | 'casting'
  | 'setting'
  | 'completed';

export interface TitaniumProcessTelemetry {
  progress: number;
  activeStep: number; // 0..4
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
const PRINT_RING_SCALE = 0.142;
const CAST_RING_SCALE = 0.168;
const FINAL_RING_SCALE = 0.118;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Physically grounded temperatures (°C) across the 5-stage process:
 * - Step 01: Raw cool titanium ore (24 °C) -> Induction Heating (24 -> 1,668 °C) -> Liquid Titanium (1,668 °C)
 * - Step 02: 3D Printing DMLS Titanium Powder Bed (420 °C preheat)
 * - Step 03: Investment Casting Pour (1,668 °C) -> Cooling inside Ceramic Mould (1,668 -> 24 °C)
 * - Step 04: Hand Diamond Setting (22 °C room temperature atelier bench)
 * - Step 05: Full Completed Ring Preview (22 °C studio presentation)
 */
export function evaluateProcessTemperature(p: number): number {
  const c = clamp01(p);
  if (c < 0.035) return 24;
  if (c < 0.135) {
    return Math.round(THREE.MathUtils.lerp(24, 1668, smoothstep(0.035, 0.135, c)));
  }
  if (c < 0.23) return 1668;
  if (c < 0.28) {
    return Math.round(THREE.MathUtils.lerp(1668, 420, smoothstep(0.23, 0.28, c)));
  }
  if (c < 0.44) return 420;
  if (c < 0.5) {
    return Math.round(THREE.MathUtils.lerp(420, 1668, smoothstep(0.44, 0.5, c)));
  }
  if (c < 0.59) return 1668;
  if (c < 0.68) {
    return Math.round(THREE.MathUtils.lerp(1668, 24, smoothstep(0.59, 0.68, c)));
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

  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Surface-tension liquid molten titanium pool with curved meniscus rim & wave displacement.
 */
function createMoltenLiquidPuddleGeometry(): THREE.BufferGeometry {
  const radialRings = 34;
  const angularSegs = 72;
  const profilePts: THREE.Vector2[] = [];

  for (let i = 0; i <= radialRings; i++) {
    const t = i / radialRings;
    if (t <= 0.64) {
      const u = t / 0.64;
      const r = u * 0.94;
      const y = 0.23 - 0.085 * Math.pow(u, 2.2);
      profilePts.push(new THREE.Vector2(Math.max(0.0001, r), y));
    } else if (t <= 0.9) {
      const u = (t - 0.64) / 0.26;
      const ang = u * Math.PI * 0.94;
      const r = 0.91 + Math.sin(ang) * 0.09 - Math.max(0, u - 0.62) * 0.15;
      const y = 0.072 + Math.cos(ang) * 0.068;
      profilePts.push(new THREE.Vector2(Math.max(0.001, r), Math.max(0.002, y)));
    } else {
      const u = (t - 0.9) / 0.1;
      const r = THREE.MathUtils.lerp(0.82, 0.0001, u);
      profilePts.push(new THREE.Vector2(r, 0.002));
    }
  }

  const geo = new THREE.LatheGeometry(profilePts, angularSegs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Realistic lathe-turned refractory graphite crucible with ribbed outer walls & spouted rim.
 */
function createRibbedCrucibleGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.18),
    new THREE.Vector2(0.115, -0.18),
    new THREE.Vector2(0.125, -0.15),
    new THREE.Vector2(0.132, -0.1),
    new THREE.Vector2(0.145, -0.05),
    new THREE.Vector2(0.14, -0.03),
    new THREE.Vector2(0.156, 0.02),
    new THREE.Vector2(0.152, 0.045),
    new THREE.Vector2(0.168, 0.095),
    new THREE.Vector2(0.165, 0.12),
    new THREE.Vector2(0.182, 0.165),
    new THREE.Vector2(0.188, 0.185),
    new THREE.Vector2(0.158, 0.188),
    new THREE.Vector2(0.148, 0.14),
    new THREE.Vector2(0.11, -0.13),
    new THREE.Vector2(0.001, -0.14),
  ];
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.computeVertexNormals();
  return geo;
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
          (sin(ang * 3.0 + uTime * 0.85) * 0.055 +
           cos(ang * 5.0 - uTime * 1.15) * 0.032 +
           sin(ang * 2.0 - uTime * 0.5) * 0.042) * smoothstep(0.15, 0.72, radial) * uFluidity;
        vec2 radDir = normalize(pos.xz + vec2(0.0001));
        pos.xz += radDir * organicLobe;

        float h = liquidWave(pos.xz, uTime) * waveMask;
        pos.y += h;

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

        float liquidMirrorFactor = mix(0.40, 0.68, fresnel) * (1.0 - smoothstep(0.65, 0.96, magmaField) * 0.52);
        vec3 col = mix(moltenGlow * (0.76 + 0.36 * uHeat), liquidMetalRefl * 0.92, liquidMirrorFactor);

        vec3 L1 = normalize(vec3(0.42, 0.85, 0.38));
        vec3 L2 = normalize(vec3(-0.58, 0.72, 0.38));
        float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 120.0) * 1.25;
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 90.0) * 0.78;
        col += vec3(1.0, 0.95, 0.86) * (spec1 + spec2);

        float meniscusGlow = smoothstep(0.66, 0.98, radial) * (1.0 - smoothstep(0.98, 1.08, radial));
        col += vec3(0.95, 0.38, 0.06) * meniscusGlow * 0.35;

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
 * Flowing incandescent molten titanium pour stream shader (Step 03).
 */
function createMoltenStreamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float ripple = sin(uv.x * 28.0 - uTime * 18.0) * 0.0022 + cos(uv.x * 16.0 - uTime * 12.0) * 0.0014;
        pos += normal * ripple;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float flow = sin(vUv.x * 22.0 - uTime * 15.0) * 0.5 + 0.5;
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float core = pow(ndv, 0.65);

        vec3 edgeOrange = vec3(0.98, 0.36, 0.04);
        vec3 midAmber = vec3(1.0, 0.68, 0.18);
        vec3 whiteHot = vec3(1.0, 0.95, 0.78);

        vec3 col = mix(edgeOrange, midAmber, clamp(core + flow * 0.22, 0.0, 1.0));
        col = mix(col, whiteHot, smoothstep(0.55, 0.96, core * 0.85 + flow * 0.25));

        gl_FragColor = vec4(col * 1.25, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: true,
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

/**
 * Generates realistic porous refractory ceramic/plaster textures for the investment casting mould.
 */
function createCeramicMouldMaps(maxAnisotropy: number): {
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

  aCtx.fillStyle = '#47423e';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let s = 33177;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 10 + rnd() * 34;
    const g = aCtx.createRadialGradient(x, y, 0, x, y, r);
    const v = Math.round(52 + rnd() * 36);
    g.addColorStop(0, `rgba(${v + 4}, ${v}, ${v - 4}, 0.22)`);
    g.addColorStop(1, 'rgba(60, 56, 52, 0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 14000; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const w = 1 + rnd() * 2;
    const isPore = rnd() > 0.72;
    const shade = isPore ? Math.round(32 + rnd() * 22) : Math.round(74 + rnd() * 28);
    aCtx.fillStyle = `rgba(${shade + 4}, ${shade + 1}, ${shade - 2}, 0.45)`;
    aCtx.fillRect(x, y, w, w);

    const bVal = isPore ? Math.round(48 + rnd() * 44) : Math.round(138 + rnd() * 68);
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(x, y, w, w);
  }

  const albedoMap = new THREE.CanvasTexture(aCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = maxAnisotropy;
  albedoMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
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

/**
 * Injects a real-time vertical DMLS 3D-printing layer-by-layer build slice shader
 * onto a MeshPhysicalMaterial: discards everything above `uPrintClipY`, renders
 * 15-micron horizontal metal laser-sintering striations, and illuminates the active
 * sintering melt seam with incandescent orange-white heat.
 */
function applyDmlsBuildShader(
  mat: THREE.MeshPhysicalMaterial,
  clipYUniform: { value: number },
  laserActiveUniform: { value: number }
): void {
  mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPrintClipY = clipYUniform;
    shader.uniforms.uLaserActive = laserActiveUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying float vPrintWorldY;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vPrintWorldY = (modelMatrix * vec4(transformed, 1.0)).y;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uPrintClipY;
         uniform float uLaserActive;
         varying float vPrintWorldY;`
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
         if (vPrintWorldY > uPrintClipY) discard;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Authentic fine 15-micron DMLS sintered metal micro-layer banding
         float layerRipple = sin(vPrintWorldY * 520.0) * 0.5 + 0.5;
         diffuseColor.rgb *= mix(0.92, 1.05, layerRipple);

         // Incandescent laser sintering melt front right below uPrintClipY
         float distBelow = uPrintClipY - vPrintWorldY;
         if (distBelow >= 0.0 && distBelow < 0.036 && uLaserActive > 0.01) {
           float hotSeam = exp(-distBelow * 125.0);
           float warmTrail = exp(-distBelow * 34.0);
           vec3 coolGlow = vec3(0.95, 0.34, 0.04) * warmTrail * 0.9;
           vec3 whiteHot = vec3(1.0, 0.90, 0.62) * hotSeam * 2.2;
           totalEmissiveRadiance += (coolGlow + whiteHot) * uLaserActive;
         }`
      );
  };
  mat.needsUpdate = true;
}

/**
 * Builds the complete 5-stage live scroll-scrubbed Titanium Ring Creation 3D Scene:
 * - STEP 01: RAW ROUGH TITANIUM -> INDUCTION HEATING -> LIQUID TITANIUM
 * - STEP 02: PRECISION 3D PRINTING (Actual upright solitaire titanium ring + 4 prongs sintered layer-by-layer)
 * - STEP 03: INVESTMENT CASTING (Ribbed graphite crucible + forged tongs pour -> split ceramic mould unveils exact cast ring)
 * - STEP 04: HAND DIAMOND SETTING (Macro 4-prong titanium crown + real jeweller's hand setting the 58-facet diamond)
 * - STEP 05: FULL RING PREVIEW (Ring scales cleanly smaller & pulls back into poised full studio showcase)
 */
export function createTitaniumProcessScene(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  initialWidth: number,
  initialHeight: number
): TitaniumProcessController {
  const scene = new THREE.Scene();
  const bgColor = new THREE.Color(0x1b1513);
  scene.background = bgColor;
  scene.fog = new THREE.Fog(0x1b1513, 7.6, 19.5);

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
  const ceramicMaps = createCeramicMouldMaps(maxAnisotropy);
  disposables.push(woodMaps, spongeMaps, titaniumMaps, emberTex, powderBedMaps, ceramicMaps);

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
  scene.add(heatPoolMesh);

  // =========================================================================
  // 1. STEP 01 — RAW ROUGH TITANIUM -> INDUCTION HEATING -> LIQUID TITANIUM
  // =========================================================================
  const liquidStageGroup = new THREE.Group();
  scene.add(liquidStageGroup);

  const darkGraphiteMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x282a30),
    bumpMap: ceramicMaps.bumpMap,
    bumpScale: 0.009,
    roughness: 0.56,
    metalness: 0.58,
    clearcoat: 0.08,
    envMapIntensity: 1.15,
  });
  disposables.push(darkGraphiteMat);

  const hearthBasinGeo = new THREE.CylinderGeometry(0.71, 0.78, 0.06, 56);
  const hearthRingGeo = new THREE.TorusGeometry(0.68, 0.056, 20, 64);
  hearthRingGeo.rotateX(Math.PI / 2);
  const hearthFloorGeo = new THREE.CircleGeometry(0.66, 48);
  hearthFloorGeo.rotateX(-Math.PI / 2);
  disposables.push(hearthBasinGeo, hearthRingGeo, hearthFloorGeo);

  const hearthBasin = new THREE.Mesh(hearthBasinGeo, darkGraphiteMat);
  hearthBasin.position.set(0, BENCH_Y + 0.028, 0);
  hearthBasin.receiveShadow = !isSoftwareGl;
  liquidStageGroup.add(hearthBasin);

  const hearthRing = new THREE.Mesh(hearthRingGeo, darkGraphiteMat);
  hearthRing.position.set(0, BENCH_Y + 0.058, 0);
  hearthRing.receiveShadow = !isSoftwareGl;
  liquidStageGroup.add(hearthRing);

  const hearthFloorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1e1d20),
    bumpMap: ceramicMaps.bumpMap,
    bumpScale: 0.012,
    roughness: 0.85,
    metalness: 0.25,
    emissive: new THREE.Color(0xe64c0c),
    emissiveIntensity: 0,
  });
  disposables.push(hearthFloorMat);

  const hearthFloor = new THREE.Mesh(hearthFloorGeo, hearthFloorMat);
  hearthFloor.position.set(0, BENCH_Y + 0.059, 0);
  hearthFloor.receiveShadow = !isSoftwareGl;
  liquidStageGroup.add(hearthFloor);

  // Physical Copper Induction Heating Coils wrapping the outer hearth wall
  const inductionCoilMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xb66e46),
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 1.4,
    emissive: new THREE.Color(0xff5210),
    emissiveIntensity: 0,
  });
  disposables.push(inductionCoilMat);

  const coilTorusGeo = new THREE.TorusGeometry(0.765, 0.016, 12, 64);
  coilTorusGeo.rotateX(Math.PI / 2);
  disposables.push(coilTorusGeo);

  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(coilTorusGeo, inductionCoilMat);
    coil.position.set(0, BENCH_Y + 0.022 + c * 0.036, 0);
    liquidStageGroup.add(coil);
  }

  const chunkGeos: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const g = createRawTitaniumChunkGeometry(k + 1);
    chunkGeos.push(g);
    disposables.push(g);
  }

  const rawChunkMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xaab1bc),
    map: spongeMaps.albedoMap,
    roughnessMap: spongeMaps.roughnessMap,
    bumpMap: spongeMaps.bumpMap,
    bumpScale: 0.036,
    metalness: 0.84,
    roughness: 0.42,
    flatShading: true,
    envMapIntensity: 1.55,
    emissive: new THREE.Color(0xd63604),
    emissiveIntensity: 0,
  });
  disposables.push(rawChunkMat);

  let seed = 41891;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const crystalSpecs: CrystalSpec[] = [];
  for (let i = 0; i < 52; i++) {
    const frac = (i + 0.5) / 52;
    const angle = i * 2.39996 + (nextRand() - 0.5) * 0.34;
    const radialNorm = Math.pow(frac, 0.56);
    const rx = Math.cos(angle) * radialNorm * 0.44;
    const rz = Math.sin(angle) * radialNorm * 0.38;
    const baseRad = 0.036 + nextRand() * 0.036;
    const pileLift = Math.max(0, 1 - radialNorm * 1.05) * 0.125;
    const restY = BENCH_Y + 0.062 + baseRad * 0.52 + pileLift;

    const mesh = new THREE.Mesh(chunkGeos[i % chunkGeos.length], rawChunkMat);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    const restPos = new THREE.Vector3(rx, restY, rz);
    const meltPos = new THREE.Vector3(rx * 0.22, BENCH_Y + 0.066, rz * 0.22);
    const baseScale = new THREE.Vector3(
      baseRad * (0.85 + nextRand() * 0.45),
      baseRad * (0.68 + nextRand() * 0.38),
      baseRad * (0.85 + nextRand() * 0.45)
    );
    const restRot = new THREE.Euler(nextRand() * 6, nextRand() * 6, nextRand() * 6);
    mesh.position.copy(restPos);
    mesh.scale.copy(baseScale);
    mesh.rotation.copy(restRot);
    liquidStageGroup.add(mesh);
    crystalSpecs.push({ mesh, restPos, meltPos, baseScale, restRot, delay: radialNorm * 0.48 });
  }

  const moltenLiquidGeo = createMoltenLiquidPuddleGeometry();
  const moltenLiquidMat = createMoltenLiquidMaterial();
  disposables.push(moltenLiquidGeo, moltenLiquidMat);

  const moltenPoolMesh = new THREE.Mesh(moltenLiquidGeo, moltenLiquidMat);
  moltenPoolMesh.position.set(0, BENCH_Y + 0.056, 0);
  moltenPoolMesh.visible = false;
  liquidStageGroup.add(moltenPoolMesh);

  const beadGeo = new THREE.SphereGeometry(1.0, 20, 16);
  disposables.push(beadGeo);
  const liquidBeads: LiquidBeadSpec[] = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.2;
    const dist = 0.4 + nextRand() * 0.18;
    const mesh = new THREE.Mesh(beadGeo, moltenLiquidMat);
    mesh.visible = false;
    liquidStageGroup.add(mesh);
    liquidBeads.push({
      mesh,
      startPos: new THREE.Vector3(
        Math.cos(ang) * dist,
        BENCH_Y + 0.072,
        Math.sin(ang) * dist * 0.88
      ),
      endPos: new THREE.Vector3(
        Math.cos(ang) * 0.08,
        BENCH_Y + 0.078,
        Math.sin(ang) * 0.08
      ),
      baseRadius: 0.036 + nextRand() * 0.024,
      delay: (i % 4) * 0.012,
    });
  }

  // =========================================================================
  // 2. STEP 02 — PRECISION 3D PRINTING (ACTUAL UPRIGHT SOLITAIRE RING DMLS BUILD)
  // =========================================================================
  const printerGroup = new THREE.Group();
  printerGroup.visible = false;
  scene.add(printerGroup);

  const anodizedBodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x20242c),
    metalness: 0.84,
    roughness: 0.34,
    clearcoat: 0.22,
    envMapIntensity: 1.45,
  });
  const machinedSteelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xd4dce7),
    map: titaniumMaps.albedoMap,
    roughnessMap: titaniumMaps.roughnessMap,
    metalness: 0.94,
    roughness: 0.2,
    envMapIntensity: 1.85,
  });
  const powderBedMat = new THREE.MeshStandardMaterial({
    map: powderBedMaps.albedoMap,
    bumpMap: powderBedMaps.bumpMap,
    bumpScale: 0.012,
    metalness: 0.64,
    roughness: 0.58,
    envMapIntensity: 1.15,
  });
  disposables.push(anodizedBodyMat, machinedSteelMat, powderBedMat);

  // Machined CNC chamber base & recessed titanium powder bed
  const plateBaseGeo = new THREE.BoxGeometry(1.26, 0.08, 1.02);
  const buildBedGeo = new THREE.BoxGeometry(0.98, 0.016, 0.8);
  const boltGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.02, 6);
  disposables.push(plateBaseGeo, buildBedGeo, boltGeo);

  const plateBase = new THREE.Mesh(plateBaseGeo, anodizedBodyMat);
  plateBase.position.set(0, BENCH_Y + 0.04, 0);
  plateBase.receiveShadow = !isSoftwareGl;
  printerGroup.add(plateBase);

  const buildBed = new THREE.Mesh(buildBedGeo, powderBedMat);
  buildBed.position.set(0, BENCH_Y + 0.086, 0);
  buildBed.receiveShadow = !isSoftwareGl;
  printerGroup.add(buildBed);

  for (const sx of [-0.54, 0.54]) {
    for (const sz of [-0.42, 0.42]) {
      const bolt = new THREE.Mesh(boltGeo, machinedSteelMat);
      bolt.position.set(sx, BENCH_Y + 0.086, sz);
      printerGroup.add(bolt);
    }
  }

  // Twin Z-axis machined columns & precision linear steel guide rods
  const pillarGeo = new THREE.BoxGeometry(0.09, 1.06, 0.12);
  const railRodGeo = new THREE.CylinderGeometry(0.016, 0.016, 1.02, 16);
  disposables.push(pillarGeo, railRodGeo);

  for (const side of [-1, 1] as const) {
    const pillar = new THREE.Mesh(pillarGeo, anodizedBodyMat);
    pillar.position.set(side * 0.58, BENCH_Y + 0.56, -0.22);
    pillar.castShadow = !isSoftwareGl;
    printerGroup.add(pillar);

    const rod = new THREE.Mesh(railRodGeo, machinedSteelMat);
    rod.position.set(side * 0.49, BENCH_Y + 0.56, -0.17);
    printerGroup.add(rod);
  }

  const topArchGeo = new THREE.BoxGeometry(1.28, 0.075, 0.17);
  disposables.push(topArchGeo);
  const topArch = new THREE.Mesh(topArchGeo, anodizedBodyMat);
  topArch.position.set(0, BENCH_Y + 1.09, -0.22);
  printerGroup.add(topArch);

  // Recoater steel wiper blade & side tracks
  const recoaterTrackGeo = new THREE.BoxGeometry(1.12, 0.018, 0.024);
  const recoaterBladeGeo = new THREE.BoxGeometry(0.032, 0.055, 0.86);
  disposables.push(recoaterTrackGeo, recoaterBladeGeo);

  for (const sz of [-0.44, 0.44]) {
    const track = new THREE.Mesh(recoaterTrackGeo, machinedSteelMat);
    track.position.set(0, BENCH_Y + 0.092, sz);
    printerGroup.add(track);
  }

  const recoaterBlade = new THREE.Mesh(recoaterBladeGeo, machinedSteelMat);
  recoaterBlade.position.set(-0.46, BENCH_Y + 0.122, 0);
  printerGroup.add(recoaterBlade);

  // Moving Z-elevator gantry bridge & optical galvo DMLS laser head
  const gantryBridge = new THREE.Group();
  gantryBridge.position.set(0, BENCH_Y + 0.72, 0);
  printerGroup.add(gantryBridge);

  const crossBeamGeo = new THREE.BoxGeometry(1.12, 0.068, 0.13);
  const crossRodGeo = new THREE.CylinderGeometry(0.013, 0.013, 1.08, 14);
  crossRodGeo.rotateZ(Math.PI / 2);
  disposables.push(crossBeamGeo, crossRodGeo);

  const crossBeam = new THREE.Mesh(crossBeamGeo, anodizedBodyMat);
  crossBeam.position.set(0, 0.04, -0.17);
  gantryBridge.add(crossBeam);

  const crossRod = new THREE.Mesh(crossRodGeo, machinedSteelMat);
  crossRod.position.set(0, 0.0, -0.07);
  gantryBridge.add(crossRod);

  const printHead = new THREE.Group();
  gantryBridge.add(printHead);

  const headHousingGeo = new THREE.BoxGeometry(0.19, 0.18, 0.2);
  const nozzleConeGeo = new THREE.ConeGeometry(0.046, 0.1, 24);
  nozzleConeGeo.rotateX(Math.PI);
  const lensCollarGeo = new THREE.TorusGeometry(0.048, 0.0085, 12, 28);
  lensCollarGeo.rotateX(Math.PI / 2);
  disposables.push(headHousingGeo, nozzleConeGeo, lensCollarGeo);

  const headHousing = new THREE.Mesh(headHousingGeo, anodizedBodyMat);
  headHousing.position.set(0, 0.02, 0);
  printHead.add(headHousing);

  const nozzleCone = new THREE.Mesh(nozzleConeGeo, machinedSteelMat);
  nozzleCone.position.set(0, -0.115, 0);
  printHead.add(nozzleCone);

  const lensCollar = new THREE.Mesh(lensCollarGeo, machinedSteelMat);
  lensCollar.position.set(0, -0.068, 0);
  printHead.add(lensCollar);

  // Dual-layer sintering laser beam (white-hot inner core + warm golden-amber plasma cone)
  const laserCoreGeo = new THREE.CylinderGeometry(0.0022, 0.0038, 1.0, 10, 1, true);
  laserCoreGeo.translate(0, -0.5, 0);
  const laserHaloGeo = new THREE.CylinderGeometry(0.0055, 0.014, 1.0, 12, 1, true);
  laserHaloGeo.translate(0, -0.5, 0);

  const laserCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff6e0),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const laserHaloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff9d3b),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(laserCoreGeo, laserHaloGeo, laserCoreMat, laserHaloMat);

  const laserCore = new THREE.Mesh(laserCoreGeo, laserCoreMat);
  laserCore.position.set(0, -0.16, 0);
  printHead.add(laserCore);

  const laserHalo = new THREE.Mesh(laserHaloGeo, laserHaloMat);
  laserHalo.position.set(0, -0.16, 0);
  printHead.add(laserHalo);

  // Hot DMLS sinter melt spot + 18 dynamic flying micro-sparks
  const sinterSpotGeo = new THREE.SphereGeometry(0.025, 16, 12);
  const sinterSpotMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff1cc),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(sinterSpotGeo, sinterSpotMat);
  const sinterSpot = new THREE.Mesh(sinterSpotGeo, sinterSpotMat);
  printerGroup.add(sinterSpot);

  const sparkGeo = new THREE.SphereGeometry(0.0052, 6, 6);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffca6b),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(sparkGeo, sparkMat);

  const laserSparks: LaserSparkSpec[] = [];
  for (let i = 0; i < 18; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat);
    mesh.visible = false;
    printerGroup.add(mesh);
    laserSparks.push({
      mesh,
      angle: (i / 18) * Math.PI * 2 + nextRand() * 0.4,
      speed: 0.16 + nextRand() * 0.2,
      lift: 0.12 + nextRand() * 0.18,
      phaseOffset: nextRand(),
    });
  }

  // EXACT UPRIGHT SOLITAIRE TITANIUM RING BEING 3D-PRINTED LAYER-BY-LAYER ON THE POWDER BED!
  const printClipYUniform = { value: BENCH_Y + 0.09 };
  const printLaserActiveUniform = { value: 1.0 };

  const printedRingAsset: TitaniumRingAsset = createTitaniumRing(titaniumMaps);
  disposables.push(printedRingAsset);

  // Hide diamond & cathedral arches during metal 3D printing — print the exact titanium solitaire mount + 4 prongs!
  printedRingAsset.parts.diamondMesh.visible = false;
  for (const child of printedRingAsset.parts.settingGroup.children) {
    if (child.name === 'CathedralArchLeft' || child.name === 'CathedralArchRight') {
      child.visible = false;
    }
  }

  // Raw DMLS laser-sintered matte-metallic titanium finish + layer-by-layer build slice shader
  printedRingAsset.materials.polishedMetal.color.set(0xc9d1dc);
  printedRingAsset.materials.polishedMetal.map = spongeMaps.albedoMap;
  printedRingAsset.materials.polishedMetal.roughnessMap = spongeMaps.roughnessMap;
  printedRingAsset.materials.polishedMetal.bumpMap = spongeMaps.bumpMap;
  printedRingAsset.materials.polishedMetal.bumpScale = 0.0085;
  printedRingAsset.materials.polishedMetal.metalness = 0.88;
  printedRingAsset.materials.polishedMetal.roughness = 0.34;
  printedRingAsset.materials.polishedMetal.clearcoat = 0.12;
  printedRingAsset.materials.polishedMetal.envMapIntensity = 1.55;
  applyDmlsBuildShader(
    printedRingAsset.materials.polishedMetal,
    printClipYUniform,
    printLaserActiveUniform
  );

  printedRingAsset.materials.galleryAccent.color.set(0xcfd7e2);
  printedRingAsset.materials.galleryAccent.bumpMap = spongeMaps.bumpMap;
  printedRingAsset.materials.galleryAccent.bumpScale = 0.007;
  printedRingAsset.materials.galleryAccent.metalness = 0.88;
  printedRingAsset.materials.galleryAccent.roughness = 0.32;
  applyDmlsBuildShader(
    printedRingAsset.materials.galleryAccent,
    printClipYUniform,
    printLaserActiveUniform
  );

  // Position the upright solitaire ring right on fine DMLS metallic support pins above the powder bed
  const PRINT_RING_CENTER_Y = BENCH_Y + 0.258;
  const PRINT_RING_YAW = 0.42; // 3/4 sculptural angle so the circular shank & 4 open prongs read immediately!
  const printedRingPivot = new THREE.Group();
  printedRingPivot.position.set(0, PRINT_RING_CENTER_Y, 0);
  printedRingPivot.rotation.set(0, PRINT_RING_YAW, 0);
  printedRingPivot.scale.setScalar(PRINT_RING_SCALE);
  printedRingPivot.add(printedRingAsset.group);
  printerGroup.add(printedRingPivot);

  // Fine industrial DMLS support tree pins anchoring the upright ring overhang to the build bed
  const supportPinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x9ca5b2),
    metalness: 0.86,
    roughness: 0.38,
    envMapIntensity: 1.35,
  });
  applyDmlsBuildShader(supportPinMat, printClipYUniform, printLaserActiveUniform);
  disposables.push(supportPinMat);

  const supportPinsGroup = new THREE.Group();
  supportPinsGroup.rotation.y = PRINT_RING_YAW;
  printerGroup.add(supportPinsGroup);

  const pinSpecs: { x: number; h: number }[] = [
    { x: -0.108, h: 0.108 },
    { x: -0.072, h: 0.072 },
    { x: -0.036, h: 0.052 },
    { x: 0.0, h: 0.044 },
    { x: 0.036, h: 0.052 },
    { x: 0.072, h: 0.072 },
    { x: 0.108, h: 0.108 },
  ];
  for (const pin of pinSpecs) {
    const pinGeo = new THREE.CylinderGeometry(0.0022, 0.0044, pin.h, 8);
    disposables.push(pinGeo);
    const pinMesh = new THREE.Mesh(pinGeo, supportPinMat);
    pinMesh.position.set(pin.x, BENCH_Y + 0.094 + pin.h * 0.5, 0);
    supportPinsGroup.add(pinMesh);
  }

  // Exact world-Y bounds of the upright solitaire ring being printed (from base of pins to tips of 4 prongs)
  const PRINT_MIN_Y = BENCH_Y + 0.095;
  const PRINT_RING_BOTTOM_Y = PRINT_RING_CENTER_Y - 1.02 * PRINT_RING_SCALE;
  const PRINT_RING_TOP_SHANK_Y = PRINT_RING_CENTER_Y + 0.96 * PRINT_RING_SCALE;
  const PRINT_MAX_Y = PRINT_RING_CENTER_Y + 1.46 * PRINT_RING_SCALE;

  // =========================================================================
  // 3. STEP 03 — INVESTMENT CASTING (CRUCIBLE + TONGS + POUR + SPLIT MOULD)
  // =========================================================================
  const castingGroup = new THREE.Group();
  castingGroup.visible = false;
  scene.add(castingGroup);

  const ceramicFlaskMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x524c47),
    map: ceramicMaps.albedoMap,
    bumpMap: ceramicMaps.bumpMap,
    bumpScale: 0.022,
    roughness: 0.82,
    metalness: 0.08,
    envMapIntensity: 0.72,
  });
  const mouldInteriorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x28211e),
    bumpMap: ceramicMaps.bumpMap,
    bumpScale: 0.018,
    roughness: 0.76,
    metalness: 0.25,
    emissive: new THREE.Color(0xe85a12),
    emissiveIntensity: 0,
  });
  const forgedSteelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x3a3e46),
    map: titaniumMaps.albedoMap,
    roughness: 0.42,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });
  disposables.push(ceramicFlaskMat, mouldInteriorMat, forgedSteelMat);

  const moldHalfGeo = new THREE.BoxGeometry(0.32, 0.46, 0.56);
  const moldCollarGeo = new THREE.BoxGeometry(0.345, 0.055, 0.59);
  const sprueFunnelGeo = new THREE.CylinderGeometry(0.115, 0.042, 0.11, 28, 1, false, 0, Math.PI);
  const cavityRingReliefGeo = new THREE.TorusGeometry(0.14, 0.022, 10, 32);
  cavityRingReliefGeo.rotateY(Math.PI / 2);
  disposables.push(moldHalfGeo, moldCollarGeo, sprueFunnelGeo, cavityRingReliefGeo);

  const leftMoldHalf = new THREE.Group();
  const rightMoldHalf = new THREE.Group();
  castingGroup.add(leftMoldHalf, rightMoldHalf);

  const buildMoldHalf = (target: THREE.Group, side: -1 | 1) => {
    const block = new THREE.Mesh(moldHalfGeo, ceramicFlaskMat);
    block.position.set(side * 0.162, BENCH_Y + 0.23, 0);
    block.castShadow = !isSoftwareGl;
    block.receiveShadow = !isSoftwareGl;
    target.add(block);

    const topRim = new THREE.Mesh(moldCollarGeo, forgedSteelMat);
    topRim.position.set(side * 0.162, BENCH_Y + 0.46, 0);
    target.add(topRim);

    const midStrap = new THREE.Mesh(moldCollarGeo, forgedSteelMat);
    midStrap.scale.set(1.01, 0.6, 1.01);
    midStrap.position.set(side * 0.162, BENCH_Y + 0.24, 0);
    target.add(midStrap);

    const bottomRim = new THREE.Mesh(moldCollarGeo, forgedSteelMat);
    bottomRim.position.set(side * 0.162, BENCH_Y + 0.03, 0);
    target.add(bottomRim);

    const innerFaceGeo = new THREE.PlaneGeometry(0.54, 0.44);
    disposables.push(innerFaceGeo);
    const innerFace = new THREE.Mesh(innerFaceGeo, mouldInteriorMat);
    innerFace.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    innerFace.position.set(side * 0.001, BENCH_Y + 0.23, 0);
    target.add(innerFace);

    const cavityRelief = new THREE.Mesh(cavityRingReliefGeo, mouldInteriorMat);
    cavityRelief.position.set(side * 0.006, BENCH_Y + 0.23, 0);
    target.add(cavityRelief);

    const funnel = new THREE.Mesh(sprueFunnelGeo, ceramicFlaskMat);
    funnel.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    funnel.position.set(side * 0.002, BENCH_Y + 0.52, 0);
    target.add(funnel);
  };
  buildMoldHalf(leftMoldHalf, -1);
  buildMoldHalf(rightMoldHalf, 1);

  const cruciblePivot = new THREE.Group();
  cruciblePivot.position.set(-0.46, BENCH_Y + 0.96, 0);
  castingGroup.add(cruciblePivot);

  const crucibleBodyGeo = createRibbedCrucibleGeometry();
  const crucibleMoltenTopGeo = new THREE.CircleGeometry(0.155, 32);
  crucibleMoltenTopGeo.rotateX(-Math.PI / 2);
  const tongRingGeo = new THREE.TorusGeometry(0.175, 0.017, 12, 32);
  tongRingGeo.rotateX(Math.PI / 2);
  const tongArmGeo = new THREE.CylinderGeometry(0.014, 0.016, 1.35, 12);
  tongArmGeo.rotateZ(Math.PI / 2);
  disposables.push(crucibleBodyGeo, crucibleMoltenTopGeo, tongRingGeo, tongArmGeo);

  const crucibleBody = new THREE.Mesh(crucibleBodyGeo, darkGraphiteMat);
  crucibleBody.castShadow = !isSoftwareGl;
  cruciblePivot.add(crucibleBody);

  const crucibleMoltenTop = new THREE.Mesh(crucibleMoltenTopGeo, moltenLiquidMat);
  crucibleMoltenTop.position.y = 0.148;
  cruciblePivot.add(crucibleMoltenTop);

  const tongCollar = new THREE.Mesh(tongRingGeo, forgedSteelMat);
  tongCollar.position.y = 0.04;
  cruciblePivot.add(tongCollar);

  const tongArmFront = new THREE.Mesh(tongArmGeo, forgedSteelMat);
  tongArmFront.position.set(-0.82, 0.04, 0.055);
  tongArmFront.rotation.y = -0.06;
  cruciblePivot.add(tongArmFront);

  const tongArmBack = new THREE.Mesh(tongArmGeo, forgedSteelMat);
  tongArmBack.position.set(-0.82, 0.04, -0.055);
  tongArmBack.rotation.y = 0.06;
  cruciblePivot.add(tongArmBack);

  const pourCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, BENCH_Y + 0.96, 0),
    new THREE.Vector3(-0.1, BENCH_Y + 0.88, 0),
    new THREE.Vector3(-0.02, BENCH_Y + 0.72, 0),
    new THREE.Vector3(0.0, BENCH_Y + 0.5, 0),
  ]);
  const pourStreamGeo = new THREE.TubeGeometry(pourCurve, 32, 0.022, 16, false);
  const pourStreamMat = createMoltenStreamMaterial();
  disposables.push(pourStreamGeo, pourStreamMat);

  const pourStreamMesh = new THREE.Mesh(pourStreamGeo, pourStreamMat);
  castingGroup.add(pourStreamMesh);

  const sprueGlowGeo = new THREE.SphereGeometry(0.062, 16, 12);
  const sprueGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffc96e),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(sprueGlowGeo, sprueGlowMat);

  const sprueGlowMesh = new THREE.Mesh(sprueGlowGeo, sprueGlowMat);
  sprueGlowMesh.position.set(0, BENCH_Y + 0.53, 0);
  castingGroup.add(sprueGlowMesh);

  // =========================================================================
  // 4. STEP 03 REVEAL -> STEP 04 REAL HAND DIAMOND SETTING -> STEP 05 FULL PREVIEW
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

  // Keep the 4-prong basket cast cleanly on the ring from the moment the mould opens!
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

  const laserLight = new THREE.PointLight(0xffb86c, 0, 3.4, 2.0);
  laserLight.position.set(0, 0.3, 0);
  scene.add(laserLight);

  // Pre-allocated scratch helpers (zero per-frame GC)
  const scratchCamPos = new THREE.Vector3();
  const scratchLookAt = new THREE.Vector3();
  const scratchGrade5Color = new THREE.Color(0xeaf0f8);
  const scratchForgeAmber = new THREE.Color(0xe85a12);
  const scratchRawColdColor = new THREE.Color(0xadb4bf);
  const scratchHeatedColor = new THREE.Color(0xffb268);
  const scratchCherryEmissive = new THREE.Color(0xa81f04);
  const scratchWhiteHotEmissive = new THREE.Color(0xff8e22);
  const forgeBgColor = new THREE.Color(0x1b1513);
  const printerBgColor = new THREE.Color(0x161920);
  const primaryBrandColor = new THREE.Color(0x311521);
  const forgeGroundBounce = new THREE.Color(0x6b5344);
  const primaryGroundBounce = new THREE.Color(0x522539);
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

      // --- STEP 01: RAW ROUGH TITANIUM -> INDUCTION HEATING -> LIQUID TITANIUM ---
      const stage1FadeOut = 1 - smoothstep(0.21, 0.255, p);
      liquidStageGroup.visible = stage1FadeOut > 0.005;

      const heatRamp = smoothstep(0.038, 0.13, p);
      const chunkDisappear = 1 - smoothstep(0.135, 0.185, p);
      const poolAppear = smoothstep(0.09, 0.165, p);

      if (liquidStageGroup.visible) {
        inductionCoilMat.emissiveIntensity = heatRamp * 1.1 * stage1FadeOut;
        hearthFloorMat.emissiveIntensity = heatRamp * 0.72 * stage1FadeOut;

        rawChunkMat.color.copy(scratchRawColdColor).lerp(scratchHeatedColor, heatRamp * 0.85);
        rawChunkMat.emissive
          .copy(scratchCherryEmissive)
          .lerp(scratchWhiteHotEmissive, smoothstep(0.35, 1.0, heatRamp));
        rawChunkMat.emissiveIntensity = heatRamp * 1.45 * stage1FadeOut;
        rawChunkMat.roughness = THREE.MathUtils.lerp(0.42, 0.18, heatRamp);

        for (let i = 0; i < crystalSpecs.length; i++) {
          const c = crystalSpecs[i];
          const localMelt = smoothstep(0.085 + c.delay * 0.055, 0.165 + c.delay * 0.03, p);
          const localVis = chunkDisappear * (1 - localMelt * 0.72) * stage1FadeOut;
          c.mesh.visible = localVis > 0.015;
          if (c.mesh.visible) {
            c.mesh.position.lerpVectors(c.restPos, c.meltPos, localMelt);
            c.mesh.scale.set(
              c.baseScale.x * Math.max(0.05, localVis),
              c.baseScale.y * Math.max(0.05, localVis * (1 - localMelt * 0.62)),
              c.baseScale.z * Math.max(0.05, localVis)
            );
          }
        }

        const poolActive = poolAppear * stage1FadeOut;
        moltenPoolMesh.visible = poolActive > 0.01;
        if (moltenPoolMesh.visible) {
          const pulse = 1.0 + Math.sin(elapsedSec * 3.1) * 0.018;
          const radXZ = THREE.MathUtils.lerp(0.16, 0.64, poolAppear) * stage1FadeOut * pulse;
          const heightY = THREE.MathUtils.lerp(0.18, 0.56, poolAppear) * stage1FadeOut;
          moltenPoolMesh.scale.set(radXZ, heightY, radXZ * 0.96);
          moltenLiquidMat.uniforms.uTime.value = elapsedSec;
          moltenLiquidMat.uniforms.uHeat.value = THREE.MathUtils.lerp(0.55, 1.2, poolAppear);
          moltenLiquidMat.uniforms.uFluidity.value = THREE.MathUtils.lerp(0.4, 1.25, poolAppear);
          moltenLiquidMat.uniforms.uOpacity.value = clamp01(poolActive * 1.35);
        }

        for (let i = 0; i < liquidBeads.length; i++) {
          const b = liquidBeads[i];
          const beadAppear = smoothstep(0.095 + b.delay, 0.13 + b.delay, p);
          const merge = smoothstep(0.11 + b.delay, 0.2 + b.delay, p);
          const beadVanish = 1 - smoothstep(0.175 + b.delay, 0.215 + b.delay, p);
          const s = beadAppear * beadVanish * stage1FadeOut;
          b.mesh.visible = s > 0.02;
          if (b.mesh.visible) {
            b.mesh.position.lerpVectors(b.startPos, b.endPos, merge);
            const r = b.baseRadius * s;
            b.mesh.scale.set(r * 1.2, r * 0.45, r);
          }
        }
      }

      // --- STEP 02: PRECISION 3D PRINTING (EXACT UPRIGHT SOLITAIRE RING LAYER-BY-LAYER) ---
      const printerIn = smoothstep(0.22, 0.27, p);
      const printerOut = 1 - smoothstep(0.425, 0.47, p);
      const printerEnv = printerIn * printerOut;
      printerGroup.visible = printerEnv > 0.005;

      const printBuildProgress = smoothstep(0.25, 0.422, p);
      if (printerGroup.visible) {
        const printerSlideY = (1 - printerIn) * 0.34 - (1 - printerOut) * 0.34;
        printerGroup.position.y = printerSlideY;

        // Sweep vertical DMLS slice height cleanly from build bed -> circular shank -> 4 tapered crown prongs!
        const activeLocalY = THREE.MathUtils.lerp(PRINT_MIN_Y, PRINT_MAX_Y, printBuildProgress);
        const activeWorldY = activeLocalY + printerSlideY;
        const laserOn = printBuildProgress > 0.012 && printBuildProgress < 0.988;

        printClipYUniform.value = activeWorldY;
        printLaserActiveUniform.value = laserOn ? printerEnv : 0;

        // Compute exact 3D contour position on the upright solitaire ring cross-section at activeLocalY
        const cosYaw = Math.cos(PRINT_RING_YAW);
        const sinYaw = Math.sin(PRINT_RING_YAW);
        let ringLocalX = 0;
        let ringLocalZ = 0;

        if (activeLocalY < PRINT_RING_TOP_SHANK_Y) {
          // Building the upright circular solitaire shank (left & right curving arms of the circle)
          const ringRadius = 0.96 * PRINT_RING_SCALE;
          const dy = THREE.MathUtils.clamp(
            (activeLocalY - PRINT_RING_CENTER_Y) / Math.max(ringRadius, 0.001),
            -0.98,
            0.98
          );
          const armX = Math.sqrt(Math.max(0.02, 1 - dy * dy)) * ringRadius;
          // Laser alternates rapidly between left & right cross-sections of the upright band
          const armSign = Math.sin(elapsedSec * 9.5 + printBuildProgress * 44) >= 0 ? 1 : -1;
          ringLocalX = armSign * armX;
          ringLocalZ = Math.sin(elapsedSec * 19.0) * 0.018;
        } else {
          // Building the 4-prong solitaire crown basket at the apex!
          const prongAngle = elapsedSec * 8.5 + printBuildProgress * 36;
          const prongR = 0.042;
          ringLocalX = Math.cos(prongAngle) * prongR;
          ringLocalZ = Math.sin(prongAngle) * prongR;
        }

        // Rotate local contour point by PRINT_RING_YAW into printerGroup coordinates
        const spotX = ringLocalX * cosYaw + ringLocalZ * sinYaw;
        const spotZ = -ringLocalX * sinYaw + ringLocalZ * cosYaw;

        // Subtle recoater steel wiper sweep
        const recoaterSweep = Math.sin(printBuildProgress * Math.PI * 3.0) * 0.1;
        recoaterBlade.position.x = -0.46 + recoaterSweep;

        // Track Z-elevator gantry bridge & optical laser head directly over the active ring build point
        gantryBridge.position.y = Math.max(activeLocalY + 0.34, BENCH_Y + 0.62);
        printHead.position.x = spotX;
        printHead.position.z = spotZ * 0.55;

        const beamLen = Math.max(0.08, gantryBridge.position.y - 0.16 - activeLocalY);
        laserCore.scale.set(1, beamLen, 1);
        laserHalo.scale.set(1, beamLen, 1);
        laserCore.visible = laserOn;
        laserHalo.visible = laserOn;

        const beamFlicker = 0.8 + Math.sin(elapsedSec * 29) * 0.18;
        laserCoreMat.opacity = 0.96 * beamFlicker * printerEnv;
        laserHaloMat.opacity = 0.52 * beamFlicker * printerEnv;

        sinterSpot.visible = laserOn;
        sinterSpot.position.set(spotX, activeLocalY + 0.008, spotZ);
        sinterSpot.scale.setScalar((0.86 + Math.sin(elapsedSec * 34) * 0.28) * printerEnv);

        for (let i = 0; i < laserSparks.length; i++) {
          const sp = laserSparks[i];
          sp.mesh.visible = laserOn;
          if (laserOn) {
            const life = (elapsedSec * 2.5 + sp.phaseOffset) % 1.0;
            const dist = life * sp.speed;
            const arcY = life * sp.lift - life * life * 0.15;
            sp.mesh.position.set(
              spotX + Math.cos(sp.angle + elapsedSec * 1.4) * dist,
              activeLocalY + 0.01 + Math.max(0, arcY),
              spotZ + Math.sin(sp.angle + elapsedSec * 1.4) * dist
            );
            const sScale = Math.sin(life * Math.PI) * printerEnv;
            sp.mesh.scale.setScalar(Math.max(0.01, sScale));
          }
        }

        laserLight.position.set(spotX, activeWorldY + 0.08, spotZ);
        laserLight.intensity = laserOn ? 3.5 * printerEnv : 0;

        // Also gently reveal bottom support pins right when printing begins
        supportPinsGroup.visible = activeLocalY > PRINT_RING_BOTTOM_Y - 0.12;
      } else {
        laserLight.intensity = 0;
      }

      // --- STEP 03: INVESTMENT CASTING (CRUCIBLE POUR + SPLIT CERAMIC MOULD UNVEIL) ---
      const castingIn = smoothstep(0.435, 0.485, p);
      const castingOut = 1 - smoothstep(0.645, 0.695, p);
      const castingEnv = castingIn * castingOut;
      castingGroup.visible = castingEnv > 0.005;

      const pourPhase = smoothstep(0.475, 0.545, p) * (1 - smoothstep(0.555, 0.595, p));
      const moldOpenPhase = smoothstep(0.585, 0.66, p);

      if (castingGroup.visible) {
        castingGroup.position.y = (1 - castingIn) * -0.24;

        const crucibleTilt = smoothstep(0.465, 0.52, p) * (1 - smoothstep(0.565, 0.615, p));
        const crucibleWithdraw = smoothstep(0.57, 0.635, p);
        cruciblePivot.rotation.z = -crucibleTilt * 1.06;
        cruciblePivot.position.set(
          -0.44 - crucibleWithdraw * 0.72,
          BENCH_Y + 0.96 + crucibleWithdraw * 0.34,
          0
        );
        cruciblePivot.visible = crucibleWithdraw < 0.98;

        pourStreamMesh.visible = pourPhase > 0.02;
        pourStreamMat.uniforms.uTime.value = elapsedSec;
        pourStreamMat.uniforms.uOpacity.value = pourPhase * 0.98;
        const streamJitter = 0.94 + Math.sin(elapsedSec * 26) * 0.08;
        pourStreamMesh.scale.set(streamJitter, 1, streamJitter);

        sprueGlowMesh.visible = pourPhase > 0.02;
        sprueGlowMat.opacity = pourPhase * 0.85;
        sprueGlowMesh.scale.setScalar(0.85 + Math.sin(elapsedSec * 22) * 0.18);

        const openDist = moldOpenPhase * 0.62;
        leftMoldHalf.position.x = -openDist;
        rightMoldHalf.position.x = openDist;
        mouldInteriorMat.emissiveIntensity =
          (pourPhase * 0.92 + (1 - moldOpenPhase) * 0.38) * castingEnv;

        moltenLiquidMat.uniforms.uTime.value = elapsedSec;
      }

      // --- STEP 03 REVEAL -> STEP 04 REAL HAND DIAMOND SETTING -> STEP 05 SMALL FULL PREVIEW ---
      const ringReveal = smoothstep(0.585, 0.635, p);
      const ringActive = ringReveal > 0.01;
      ringPivot.visible = ringActive;

      const ringHeat = 1 - smoothstep(0.6, 0.69, p);
      const diamondAppear = smoothstep(0.72, 0.75, p);
      const handApproach = smoothstep(0.725, 0.778, p);
      const handLower = smoothstep(0.778, 0.826, p);
      const handWithdraw = smoothstep(0.832, 0.888, p);
      const finalShrink = smoothstep(0.855, 0.945, p);

      if (ringActive) {
        const activeRingScale = THREE.MathUtils.lerp(
          CAST_RING_SCALE,
          FINAL_RING_SCALE,
          finalShrink
        );
        ringPivot.scale.setScalar(
          activeRingScale * THREE.MathUtils.lerp(0.82, 1.0, ringReveal)
        );

        const riseOutOfMold = smoothstep(0.61, 0.715, p);
        const settingY = THREE.MathUtils.lerp(BENCH_Y + 0.23, BENCH_Y + 0.4, riseOutOfMold);
        const finalPreviewY = BENCH_Y + 0.48;
        const curY = THREE.MathUtils.lerp(settingY, finalPreviewY, finalShrink);
        ringPivot.position.set(0, curY, 0);

        const showcaseSpin = smoothstep(0.865, 1.0, p) * 0.95;
        const idleBreath = Math.sin(elapsedSec * 0.75) * 0.05 * finalShrink;
        const previewTiltX = THREE.MathUtils.lerp(-0.06, 0.14, finalShrink);
        ringPivot.rotation.set(
          previewTiltX + pointerY * 0.07 * riseOutOfMold,
          showcaseSpin + idleBreath + pointerX * 0.18 * riseOutOfMold,
          0
        );

        ringHeatUniform.value = ringHeat;
        ringAsset.materials.polishedMetal.color.copy(scratchGrade5Color);
        ringAsset.materials.polishedMetal.roughness = THREE.MathUtils.lerp(0.14, 0.3, ringHeat);
        ringAsset.materials.polishedMetal.metalness = THREE.MathUtils.lerp(0.92, 0.76, ringHeat);
        ringAsset.materials.polishedMetal.emissive.copy(scratchForgeAmber);
        ringAsset.materials.polishedMetal.emissiveIntensity = ringHeat * 0.54;

        // 4-Prong cathedral crown basket is ALREADY cast intact on the ring from Step 03 onward,
        // subtly open to welcome the diamond and tightening around the girdle on seating!
        basketPivot.visible = true;
        const seatTighten = smoothstep(0.82, 0.855, p);
        const sxz = THREE.MathUtils.lerp(0.665, 0.635, seatTighten);
        basketPivot.scale.set(sxz, 0.64, sxz);

        for (let c = 0; c < cathedralArches.length; c++) {
          cathedralArches[c].visible = false;
        }

        // 58-Facet Diamond enters strictly in Step 04 gripped cleanly by the real jeweller's hand tweezers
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
      const primaryBgBlend = smoothstep(0.65, 0.74, p);

      bgColor
        .copy(forgeBgColor)
        .lerp(printerBgColor, printerBgFactor * 0.85)
        .lerp(primaryBrandColor, primaryBgBlend);
      scene.background = bgColor;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(bgColor);
      }
      renderer.setClearColor(bgColor, 1);
      hemiLight.groundColor.copy(forgeGroundBounce).lerp(primaryGroundBounce, primaryBgBlend);

      const tableOpacity = 1 - primaryBgBlend;
      tableMat.opacity = tableOpacity;
      tableMesh.visible = tableOpacity > 0.01;

      const stage1Thermal = heatRamp * stage1FadeOut;
      const thermalLevel = clamp01(
        Math.max(
          stage1Thermal * 1.15,
          pourPhase * 1.2,
          ringActive ? ringHeat * 0.92 : 0
        )
      );
      const heatShimmer = 1.0 + Math.sin(elapsedSec * 5.2) * 0.045;
      heatPoolMat.opacity = thermalLevel * 0.62 * tableOpacity;
      heatPoolMesh.scale.setScalar(
        THREE.MathUtils.lerp(0.68, 1.24, thermalLevel) * heatShimmer
      );
      forgeLight.intensity = thermalLevel * 4.6 * heatShimmer;

      emberMat.uniforms.uTime.value = elapsedSec;
      emberMat.uniforms.uIntensity.value = thermalLevel * 0.58;

      // =====================================================================
      // CINEMATIC CAMERA CHOREOGRAPHY ACROSS ALL 5 STAGES
      // =====================================================================
      const desktopRatio = clamp01((viewportWidth - 768) / 560);
      const leftOffset = -0.22 * desktopRatio;

      // Step 01: Low grazing macro over raw titanium hearth -> heating -> liquid pool
      let camX = 0.08 + leftOffset;
      let camY = 1.08;
      let camZ = 2.44;
      let lookX = leftOffset * 0.85;
      let lookY = 0.16;

      // Step 02: Crisp closer three-quarter industrial view framing the upright solitaire ring being 3D printed!
      const tPrintCam = smoothstep(0.22, 0.29, p);
      camX = THREE.MathUtils.lerp(camX, 0.36 + leftOffset, tPrintCam);
      camY = THREE.MathUtils.lerp(camY, 0.78, tPrintCam);
      camZ = THREE.MathUtils.lerp(camZ, 2.22, tPrintCam);
      lookX = THREE.MathUtils.lerp(lookX, leftOffset * 0.75, tPrintCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.34, tPrintCam);

      // Step 03: Foundry casting view framing ribbed crucible + tongs pour & parting split ceramic mould
      const tCastCam = smoothstep(0.435, 0.51, p);
      camX = THREE.MathUtils.lerp(camX, 0.22 + leftOffset, tCastCam);
      camY = THREE.MathUtils.lerp(camY, 0.86, tCastCam);
      camZ = THREE.MathUtils.lerp(camZ, 2.58, tCastCam);
      lookX = THREE.MathUtils.lerp(lookX, -0.08 + leftOffset * 0.7, tCastCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.4, tCastCam);

      // Step 04: Intimate centered macro close-up for Real Hand Diamond Setting
      const tSettingCam = smoothstep(0.665, 0.74, p);
      camX = THREE.MathUtils.lerp(camX, 0.0, tSettingCam);
      camY = THREE.MathUtils.lerp(camY, 0.6, tSettingCam);
      camZ = THREE.MathUtils.lerp(camZ, 2.24, tSettingCam);
      lookX = THREE.MathUtils.lerp(lookX, 0.0, tSettingCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.46, tSettingCam);

      // Step 05: Pull smoothly back as the completed ring scales smaller for full studio preview
      const tFinalCam = smoothstep(0.855, 0.945, p);
      camY = THREE.MathUtils.lerp(camY, 0.54, tFinalCam);
      camZ = THREE.MathUtils.lerp(camZ, 2.94, tFinalCam);
      lookY = THREE.MathUtils.lerp(lookY, 0.31, tFinalCam);

      scratchCamPos.set(
        camX + pointerX * 0.11 + Math.sin(elapsedSec * 0.35) * 0.01,
        camY - pointerY * 0.06 + Math.cos(elapsedSec * 0.28) * 0.008,
        camZ
      );
      scratchLookAt.set(lookX, lookY, 0);
      camera.position.copy(scratchCamPos);
      camera.lookAt(scratchLookAt);
      camera.updateMatrixWorld(true);

      // =====================================================================
      // REAL JEWELLER'S HAND LOCKED TO 3D DIAMOND IN STEP 04 (SMOOTH FULL-SLEEVE ENTRY/EXIT)
      // =====================================================================
      const handOpacityIn = smoothstep(0.722, 0.748, p);
      const handOpacityOut = 1 - smoothstep(0.855, 0.892, p);
      const handOpacity = handOpacityIn * handOpacityOut;

      if (handOpacity > 0.005 && ringPivot.visible) {
        ringPivot.updateMatrixWorld(true);
        ringAsset.parts.diamondMesh.getWorldPosition(scratchDiamondWorld);
        scratchDiamondWorld.y += 0.008;
        scratchDiamondNdc.copy(scratchDiamondWorld).project(camera);

        const baseScreenX = (scratchDiamondNdc.x + 1) * 0.5;
        const baseScreenY = (1 - scratchDiamondNdc.y) * 0.5;
        // Glide cleanly out past the right edge of the viewport on release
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
        smoothstep(0.816, 0.83, p) * (1 - smoothstep(0.832, 0.858, p));

      const activeStep =
        p >= 0.855 ? 4 : p >= 0.67 ? 3 : p >= 0.45 ? 2 : p >= 0.24 ? 1 : 0;
      const phase: ProcessPhaseId =
        activeStep === 4
          ? 'completed'
          : activeStep === 3
            ? 'setting'
            : activeStep === 2
              ? 'casting'
              : activeStep === 1
                ? 'printing'
                : 'liquid';
      const meltSubStage: 'raw' | 'heating' | 'liquid' =
        p < 0.045 ? 'raw' : p < 0.135 ? 'heating' : 'liquid';
      const temperatureC = evaluateProcessTemperature(p);
      const showTempHud = p < 0.67;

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

    setPrimaryTheme(primaryHex, bounceHex) {
      primaryBrandColor.setHex(primaryHex);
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
