import * as THREE from 'three';
import {
  REAL_HAND_CONFIG,
  applyFingerArticulation,
  handUvToLocal,
} from './createRealModelHand';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export interface RealHandChoreography {
  visible: boolean;
  opacity: number;
  position: THREE.Vector3;
  scale: number;
  rotationZ: number;
  fingerFlexWeight: number;
  occluderVisible: boolean;
  seatHaloVisible: boolean;
  seatHaloPosition: THREE.Vector3;
  seatHaloOpacity: number;
  seatHaloScale: number;
  seatGlow: number;
}

export interface ChoreographySample {
  cameraPos: THREE.Vector3;
  cameraLookAt: THREE.Vector3;
  cameraFov: number;
  ringPos: THREE.Vector3;
  ringQuat: THREE.Quaternion;
  ringScale: number;
  hand: RealHandChoreography;
  sweepLightPos: THREE.Vector3;
  sweepLightIntensity: number;
  keyLightPos: THREE.Vector3;
  skinBounceIntensity: number;
  contactShadowOpacity: number;
  galleryShadowOpacity: number;
  exposure: number;
  floorOpacity: number;
  particleScrollY: number;
  canvasOpacity: number;
}

interface Keyframe {
  t: number;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  ringPos: [number, number, number];
  ringRot: [number, number, number];
  ringScale: number;
  sweepPos: [number, number, number];
  sweepIntensity: number;
  exposure: number;
  floorOpacity: number;
}

/**
 * CONTINUOUS DOWNWARD DESCENT CHOREOGRAPHY (Steps 01 -> 04 -> Real Human Model Hand):
 * - Step 01 (0.00): Upright solitaire starts poised high on the right (+0.76, +0.20) dead-level
 *   with the left Hero headline. Calm, dignified poise — zero aimless jitter.
 * - Steps 01 -> 04 (0.00 -> 0.62): Ring genuinely glides CONTINUOUSLY DOWNWARD toward the bottom
 *   of the frame (+0.20 -> -0.06 -> -0.26 -> -0.46 -> -0.66) while rotating smoothly in one
 *   continuous direction and progressively shrinking toward real finger wearing scale.
 * - Step 05 (0.62 -> 0.78): Real photographed model hand rises cleanly into the center of the
 *   3D scene (shadow-free, zero lag); ring sweeps coaxially above the real raised fingertip.
 * - Step 06 (0.78 -> 1.00): Ring physically glides straight DOWN over her real fingernail and
 *   seats flush at the base of her finger with true 3D depth occlusion + macro cinema push-in!
 */
const DESCENT_KEYFRAMES: Keyframe[] = [
  // 0.00 — Step 01 Hero Opening: Upright solitaire aligned dead-level with Hero content
  {
    t: 0.0,
    camPos: [0.0, 0.2, 5.1],
    lookAt: [0.0, 0.2, 0.0],
    fov: 34,
    ringPos: [0.76, 0.2, 0.0],
    ringRot: [0.14, -0.48, 0.0],
    ringScale: 0.72,
    sweepPos: [-3.2, 3.2, 3.6],
    sweepIntensity: 4.2,
    exposure: 1.1,
    floorOpacity: 0.42,
  },
  // 0.16 — Smooth initial downward descent turning gracefully into side cathedral profile
  {
    t: 0.16,
    camPos: [-0.08, 0.08, 4.85],
    lookAt: [0.04, -0.02, 0.0],
    fov: 33.5,
    ringPos: [0.42, -0.06, 0.12],
    ringRot: [0.12, 0.8, 0.0],
    ringScale: 0.64,
    sweepPos: [2.0, 3.2, 3.8],
    sweepIntensity: 4.9,
    exposure: 1.14,
    floorOpacity: 0.28,
  },
  // 0.29 — Step 02 Architecture (LEFT-LOW): Continuing smooth single-turn 360° preview (rear & side gallery)
  {
    t: 0.29,
    camPos: [0.14, -0.04, 4.55],
    lookAt: [-0.14, -0.18, 0.0],
    fov: 33,
    ringPos: [-0.54, -0.26, 0.1],
    ringRot: [0.16, 2.35, 0.0],
    ringScale: 0.56,
    sweepPos: [-2.8, 3.0, 3.6],
    sweepIntensity: 5.2,
    exposure: 1.15,
    floorOpacity: 0.16,
  },
  // 0.33 — Brisk lower-left hand approach: single-scroll transition from Step 02 straight to rising hand
  {
    t: 0.33,
    camPos: [0.0, 0.0, 4.55],
    lookAt: [0.0, 0.0, 0.0],
    fov: 34,
    ringPos: [-0.68, -0.46, 0.06],
    ringRot: [0.2, 5.753, -0.22],
    ringScale: 0.21,
    sweepPos: [-2.2, 2.8, 3.8],
    sweepIntensity: 4.9,
    exposure: 1.14,
    floorOpacity: 0.0,
  },
];

// Pre-allocated zero-GC scratch math helpers outside the render loop
const _zAxis = new THREE.Vector3(0, 0, 1);
const _euler = new THREE.Euler();
const _baseQuat = new THREE.Quaternion();
const _tipLocal = new THREE.Vector3();
const _baseLocal = new THREE.Vector3();
const _tipWorld = new THREE.Vector3();
const _baseWorld = new THREE.Vector3();
const _fingerDir = new THREE.Vector3();
const _hoverWorld = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _upCrownVec = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();
const _fingerRingQuat = new THREE.Quaternion();
const _approachQuat = new THREE.Quaternion();
const _approachTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.07, 0.07, 0.02));
const _startPos = new THREE.Vector3();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuart(t: number): number {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

function smoothMax(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

export function evaluateChoreography(
  p: number,
  intro: number,
  viewportMode: ViewportMode,
  _aspect: number,
  pointerX: number,
  pointerY: number,
  elapsedTime: number,
  heroIdleSpin: number,
  out: ChoreographySample
): void {
  const clampedP = THREE.MathUtils.clamp(p, 0, 1);
  const lerp = THREE.MathUtils.lerp;

  const introEase = easeOutCubic(intro);
  const heroIdleWeight = 1 - smoothstep(0.0, 0.1, clampedP);
  const isMobile = viewportMode === 'mobile';
  const isTablet = viewportMode === 'tablet';

  // --- 1. Centered Real French-Manicured Model Hand Rising Solid from Bottom-to-Top ---
  // Starts completely off-screen below the bottom edge (y = -2.62) at full opacity before entering,
  // eliminating any ghostly background fade-in behind the ring. Rises smoothly from bottom to top
  // with living finger articulation and gentle wrist poise straight up to meet the small poised ring!
  const handFade = smoothstep(0.30, 0.33, clampedP);
  const handRise = smoothstep(0.305, 0.37, clampedP);
  const handScale = isMobile ? 0.82 : isTablet ? 0.94 : 1.0;

  // Hand visual bbox center is u = 0.4863 -> settledHandX = +0.035 centers the hand dead-middle!
  const settledHandX = isMobile ? 0.02 : 0.035;
  const settledHandY = isMobile ? -0.2 : -0.16;
  const handX = settledHandX;
  const handY = lerp(-2.62, settledHandY, handRise);

  // Graceful entrance wrist tilt easing into subtle living wrist poise
  const wristEntranceTilt = (1 - handRise) * 0.085;
  const wristIdleSway =
    Math.sin(elapsedTime * 0.82) * 0.018 * smoothstep(0.35, 0.48, clampedP);
  const handRotZ = wristEntranceTilt + wristIdleSway;

  // Tactile finger presentation flex as the ring glides over the nail and settles
  const fingerFlexWeight =
    smoothstep(0.37, 0.49, clampedP) * (1 - 0.35 * smoothstep(0.54, 0.68, clampedP));

  out.hand.visible = clampedP >= 0.30;
  out.hand.opacity = handFade;
  out.hand.position.set(handX, handY, 0.0);
  out.hand.scale = handScale;
  out.hand.rotationZ = handRotZ;
  out.hand.fingerFlexWeight = fingerFlexWeight;

  // Compute EXACT world-space Ring Finger tip & wearing base (including live finger articulation + wrist rotation!)
  handUvToLocal(REAL_HAND_CONFIG.tip.u, REAL_HAND_CONFIG.tip.vTop, _tipLocal);
  handUvToLocal(REAL_HAND_CONFIG.base.u, REAL_HAND_CONFIG.base.vTop, _baseLocal);
  applyFingerArticulation(
    REAL_HAND_CONFIG.tip.u,
    REAL_HAND_CONFIG.tip.vTop,
    elapsedTime,
    fingerFlexWeight,
    _tipLocal
  );
  applyFingerArticulation(
    REAL_HAND_CONFIG.base.u,
    REAL_HAND_CONFIG.base.vTop,
    elapsedTime,
    fingerFlexWeight,
    _baseLocal
  );

  _tipLocal.applyAxisAngle(_zAxis, handRotZ);
  _baseLocal.applyAxisAngle(_zAxis, handRotZ);

  _tipWorld.copy(_tipLocal).multiplyScalar(handScale).add(out.hand.position);
  _baseWorld.copy(_baseLocal).multiplyScalar(handScale).add(out.hand.position);

  // Unit vector pointing straight DOWN the real model's Ring Finger (tip -> base)
  _fingerDir.subVectors(_baseWorld, _tipWorld);
  const fingerSpanLength = Math.max(_fingerDir.length(), 0.2);
  _fingerDir.divideScalar(fingerSpanLength);

  // Exact world-space Ring Finger diameter -> snug millimeter fit wrapping both sides cleanly!
  const fingerWidthWorld = REAL_HAND_CONFIG.widthH * REAL_HAND_CONFIG.planeHeight * handScale;
  const fingerFitScale = (fingerWidthWorld * 1.01) / 1.75;

  // Coaxial hover poised cleanly right above her rising French-manicured Ring Finger nail
  _hoverWorld.copy(_tipWorld).addScaledVector(_fingerDir, -fingerSpanLength * 0.14);
  _hoverWorld.z += 0.025;

  // Pixel-exact alpha-masked real hand depth occluder activates cleanly as the ring enters nail glide
  out.hand.occluderVisible = clampedP >= 0.365 && handFade > 0.5;

  // Delicate champagne optical seating halo blooms smoothly as the solitaire clicks home on her finger
  const haloIn = smoothstep(0.47, 0.51, clampedP);
  const haloOut = 1 - smoothstep(0.51, 0.58, clampedP);
  out.hand.seatHaloVisible = haloIn * haloOut > 0.005;
  out.hand.seatHaloPosition.set(_baseWorld.x, _baseWorld.y, _baseWorld.z + 0.04);
  out.hand.seatHaloOpacity = haloIn * haloOut * 0.62;
  out.hand.seatHaloScale = lerp(0.55, 1.38, smoothstep(0.47, 0.58, clampedP));
  out.hand.seatGlow = smoothstep(0.46, 0.53, clampedP);

  // --- 2. Evaluate Ring & Camera Across the Complete 6-Step Sequence ---
  let camX = 0;
  let camY = 0;
  let camZ = 4.45;
  let lookX = 0;
  let lookY = 0;
  let lookZ = 0;
  let fov = 34;

  let ringX = 0;
  let ringY = 0;
  let ringZ = 0;
  let ringScale = 0.72;
  let sweepX = -2.4;
  let sweepY = 3.0;
  let sweepZ = 3.8;
  let sweepIntensity = 4.6;
  let exposure = 1.12;
  let floorOpacity = 0;
  let contactShadowOpacity = 0;
  let galleryShadowOpacity = 0;
  let skinBounceIntensity = 0;

  if (clampedP <= 0.33) {
    // Steps 01 -> 02 descent (Step 02 -> hand approach compressed for crisp single-scroll transition)
    const frames = DESCENT_KEYFRAMES;
    let i0 = 0;
    let i1 = 1;
    for (let i = 0; i < frames.length - 1; i++) {
      if (clampedP >= frames[i].t && clampedP <= frames[i + 1].t) {
        i0 = i;
        i1 = i + 1;
        break;
      }
    }
    const k0 = frames[i0];
    const k1 = frames[i1];
    const span = Math.max(k1.t - k0.t, 0.0001);
    const raw = THREE.MathUtils.clamp((clampedP - k0.t) / span, 0, 1);
    const alpha = raw * raw * (3 - 2 * raw);

    camX = lerp(k0.camPos[0], k1.camPos[0], alpha);
    camY = lerp(k0.camPos[1], k1.camPos[1], alpha);
    camZ = lerp(k0.camPos[2], k1.camPos[2], alpha);

    lookX = lerp(k0.lookAt[0], k1.lookAt[0], alpha);
    lookY = lerp(k0.lookAt[1], k1.lookAt[1], alpha);
    lookZ = lerp(k0.lookAt[2], k1.lookAt[2], alpha);

    ringX = lerp(k0.ringPos[0], k1.ringPos[0], alpha);
    ringY = lerp(k0.ringPos[1], k1.ringPos[1], alpha);
    ringZ = lerp(k0.ringPos[2], k1.ringPos[2], alpha);

    let rotX = lerp(k0.ringRot[0], k1.ringRot[0], alpha);
    let rotY = lerp(k0.ringRot[1], k1.ringRot[1], alpha);
    const rotZ = lerp(k0.ringRot[2], k1.ringRot[2], alpha);

    fov = lerp(k0.fov, k1.fov, alpha);
    ringScale = lerp(k0.ringScale, k1.ringScale, alpha);
    sweepX = lerp(k0.sweepPos[0], k1.sweepPos[0], alpha);
    sweepY = lerp(k0.sweepPos[1], k1.sweepPos[1], alpha);
    sweepZ = lerp(k0.sweepPos[2], k1.sweepPos[2], alpha);
    sweepIntensity = lerp(k0.sweepIntensity, k1.sweepIntensity, alpha);
    exposure = lerp(k0.exposure, k1.exposure, alpha);
    floorOpacity = lerp(k0.floorOpacity, k1.floorOpacity, alpha);

    // Responsive framing for Mobile & Tablet during Steps 01-04
    const preHandBlend = 1 - smoothstep(0.28, 0.33, clampedP);
    if (isMobile) {
      ringX = lerp(ringX, ringX * 0.14, preHandBlend);
      ringY += 0.2 * preHandBlend;
      lookX = lerp(lookX, lookX * 0.1, preHandBlend);
      camZ += 0.6 * preHandBlend;
      fov += 3.5 * preHandBlend;
      ringScale *= 1 - 0.1 * preHandBlend;
    } else if (isTablet) {
      ringX = lerp(ringX, ringX * 0.68, preHandBlend);
      lookX = lerp(lookX, lookX * 0.68, preHandBlend);
      camZ += 0.28 * preHandBlend;
    }

    // Hero Opening Emergence
    ringY -= (1 - introEase) * 0.34 * heroIdleWeight;
    ringZ -= (1 - introEase) * 1.1 * heroIdleWeight;
    rotY -= (1 - introEase) * 0.8 * heroIdleWeight;
    camZ += (1 - introEase) * 0.78 * heroIdleWeight;
    exposure = lerp(0.42, exposure, 0.45 + 0.55 * introEase);

    const parallaxMask = 1 - smoothstep(0.29, 0.33, clampedP);
    rotY += pointerX * 0.42 * parallaxMask;
    rotX += -pointerY * 0.24 * parallaxMask;
    camX += pointerX * 0.16 * parallaxMask;
    camY += pointerY * 0.1 * parallaxMask;

    // Smoothly carry any gentle Hero-rest idle rotation angle into the calm single-turn 360° scroll preview
    // with ZERO snap-back and ZERO rapid "gol gol" spinning!
    const twoPi = Math.PI * 2;
    const modIdle = ((heroIdleSpin % twoPi) + twoPi) % twoPi;
    const signedIdle = modIdle > Math.PI ? modIdle - twoPi : modIdle;
    const idleCarry = 1 - smoothstep(0.0, 0.5, clampedP);

    _euler.set(rotX, rotY + signedIdle * idleCarry, rotZ);
    out.ringQuat.setFromEuler(_euler);
  } else if (clampedP <= 0.38) {
    // Bottom-to-Top Hand Entrance (0.33 -> 0.38):
    // Brisk, seamless hand rise meeting the poised ring coaxially at the Ring Finger tip within one scroll!
    const rawT = (clampedP - 0.33) / (0.38 - 0.33);
    const t = easeInOutQuart(rawT);
    const kStart = DESCENT_KEYFRAMES[DESCENT_KEYFRAMES.length - 1];

    const approachCamZ = isMobile ? 5.05 : 4.55;
    camX = lerp(kStart.camPos[0], 0.0, t);
    camY = lerp(kStart.camPos[1], 0.0, t);
    camZ = lerp(kStart.camPos[2], approachCamZ, t);
    lookX = 0.0;
    lookY = lerp(kStart.lookAt[1], 0.0, t);
    lookZ = 0.0;
    fov = 34;

    // Ring stays closely poised above the rising fingertips (tightening the vertical gap)
    // and lifts smoothly into exact coaxial alignment right above her Ring Finger nail
    const meetXZ = smoothstep(0.15, 0.76, rawT);
    _startPos.set(kStart.ringPos[0], kStart.ringPos[1], kStart.ringPos[2]);
    ringX = lerp(_startPos.x, _hoverWorld.x, meetXZ);
    ringY = smoothMax(_startPos.y, _hoverWorld.y, 0.44);
    ringZ = lerp(_startPos.z, _hoverWorld.z, meetXZ);

    ringScale = lerp(kStart.ringScale, fingerFitScale * 1.05, t);

    // Compute exact zero-parallax camera-aligned finger basis at hover
    _toCam.set(camX - _hoverWorld.x, camY - _hoverWorld.y, camZ - _hoverWorld.z).normalize();
    _rightVec.crossVectors(_toCam, _fingerDir).normalize();
    _upCrownVec.crossVectors(_fingerDir, _rightVec).normalize();
    _basisMat.makeBasis(_rightVec, _upCrownVec, _fingerDir);
    _fingerRingQuat.setFromRotationMatrix(_basisMat);
    _approachQuat.copy(_fingerRingQuat).multiply(_approachTilt);

    _euler.set(kStart.ringRot[0], kStart.ringRot[1], kStart.ringRot[2]);
    _baseQuat.setFromEuler(_euler);
    out.ringQuat.copy(_baseQuat).slerp(_approachQuat, t);

    sweepX = lerp(-2.2, -1.4, t);
    sweepY = lerp(2.8, 3.2, t);
    sweepZ = 4.0;
    sweepIntensity = 5.0;
    exposure = 1.14;
    floorOpacity = 0.0;
  } else {
    // Coaxial glide over French nail & onto ring finger (0.38 -> 0.50)
    // Followed by smooth luxury zoom-in once ring seats on the finger (0.495 -> 0.62)!
    const tSlip = smoothstep(0.38, 0.50, clampedP);
    const slideCoord = lerp(-0.14, 1.0, tSlip);

    // Gentle luxury zoom-in starts cleanly right as the solitaire lands home on her Ring Finger!
    const postSeatZoom = easeOutCubic(smoothstep(0.495, 0.62, clampedP));
    const parallaxWeight = smoothstep(0.46, 0.58, clampedP);
    const baseCamZ = isMobile ? 5.05 : 4.55;
    const zoomedCamZ = isMobile ? 4.05 : 3.46;

    // Smooth tasteful zoom toward the worn solitaire while keeping the hand gracefully centered
    const targetLookX = isMobile ? _baseWorld.x * 0.52 : _baseWorld.x * 0.36;
    const targetLookY = isMobile ? _baseWorld.y * 0.65 + 0.04 : _baseWorld.y * 0.55 + 0.05;

    camX =
      lerp(0.0, targetLookX, postSeatZoom) +
      (pointerX * 0.09 + Math.sin(elapsedTime * 0.6) * 0.012) * parallaxWeight;
    camY =
      lerp(0.0, targetLookY, postSeatZoom) +
      (pointerY * 0.05 + Math.cos(elapsedTime * 0.5) * 0.008) * parallaxWeight;
    camZ = lerp(baseCamZ, zoomedCamZ, postSeatZoom);

    lookX = lerp(0.0, targetLookX, postSeatZoom);
    lookY = lerp(0.0, targetLookY, postSeatZoom);
    lookZ = 0.0;
    fov = lerp(34, 31.8, postSeatZoom);

    ringX = _tipWorld.x + _fingerDir.x * (fingerSpanLength * slideCoord);
    ringY = _tipWorld.y + _fingerDir.y * (fingerSpanLength * slideCoord);
    // Tracks finger's live articulated Z depth + subtle lift strictly before touching nail apex
    const fingerSurfaceZ = lerp(_tipWorld.z, _baseWorld.z, THREE.MathUtils.clamp(slideCoord, 0, 1));
    ringZ = fingerSurfaceZ + Math.max(0, -slideCoord / 0.14) * 0.025;

    // Zero-parallax camera-aligned basis continuously evaluated against live moving finger & camera!
    _toCam.set(camX - ringX, camY - ringY, camZ - ringZ).normalize();
    _rightVec.crossVectors(_toCam, _fingerDir).normalize();
    _upCrownVec.crossVectors(_fingerDir, _rightVec).normalize();
    _basisMat.makeBasis(_rightVec, _upCrownVec, _fingerDir);
    _fingerRingQuat.setFromRotationMatrix(_basisMat);
    _approachQuat.copy(_fingerRingQuat).multiply(_approachTilt);

    // Snugs smoothly to exact millimeter Ring Finger fit right before crossing the nail
    const sizeSettle = smoothstep(0.38, 0.43, clampedP);
    ringScale = lerp(fingerFitScale * 1.05, fingerFitScale, sizeSettle);

    // Locks 100% straight along her Ring Finger shaft BEFORE touching the glossy nail
    const rotAlign = smoothstep(0.38, 0.415, clampedP);
    out.ringQuat.copy(_approachQuat).slerp(_fingerRingQuat, rotAlign);

    // Whisper-subtle real skin contact grounding starts smoothly after clearing the narrow nail tip
    const onSkin = smoothstep(0.24, 0.46, slideCoord);
    contactShadowOpacity = onSkin * 0.34;
    galleryShadowOpacity = onSkin * 0.2;
    skinBounceIntensity = onSkin * 1.6;

    // Live interactive studio shimmer & diamond fire scintillation on her Ring Finger
    sweepX = -1.3 + Math.sin(elapsedTime * 0.72) * 1.45 + pointerX * 1.85;
    sweepY = 2.9 + Math.cos(elapsedTime * 0.54) * 0.65 - pointerY * 0.75;
    sweepZ = 3.9;
    sweepIntensity = 5.5;
    exposure = 1.15;
    floorOpacity = 0.0;
  }

  // Sweeping studio spotlight during Hero opening
  if (heroIdleWeight > 0.01) {
    const sweepingOrbitX = Math.sin(elapsedTime * 0.75) * 3.2;
    const sweepingOrbitY = 2.6 + Math.cos(elapsedTime * 0.58) * 0.8;
    sweepX = lerp(sweepX, sweepingOrbitX, heroIdleWeight);
    sweepY = lerp(sweepY, sweepingOrbitY, heroIdleWeight);
  }

  // Match studio key light smoothly to the uploaded hand's bright clean overhead-frontal lighting
  const handLightBlend = smoothstep(0.32, 0.43, clampedP);
  out.keyLightPos.set(
    lerp(3.2, 0.4, handLightBlend),
    lerp(4.8, 4.4, handLightBlend),
    lerp(4.4, 5.2, handLightBlend)
  );

  // Continuous upward atmospheric micro-dust drift amplifies physical downward scroll feel
  out.particleScrollY = clampedP * 6.8;

  out.cameraPos.set(camX, camY, camZ);
  out.cameraLookAt.set(lookX, lookY, lookZ);
  out.cameraFov = fov;
  out.ringPos.set(ringX, ringY, ringZ);
  out.ringScale = ringScale;
  out.sweepLightPos.set(sweepX, sweepY, sweepZ);
  out.sweepLightIntensity = sweepIntensity * (0.5 + 0.5 * introEase);
  out.skinBounceIntensity = skinBounceIntensity;
  out.contactShadowOpacity = contactShadowOpacity;
  out.galleryShadowOpacity = galleryShadowOpacity;
  out.exposure = exposure;
  out.floorOpacity = floorOpacity * introEase;
  out.canvasOpacity = 1.0;
}
