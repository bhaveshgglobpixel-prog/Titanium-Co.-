import * as THREE from 'three';
import { createLuminousHaloTexture } from './proceduralTextures';

/**
 * Exact pixel-verified landmarks on the uploaded native-transparent glossy French-manicured hand cutout:
 * `/assets/aistudio/Glossy_French-Manicured_Hand_Cutout_67dc5d41.png` (1312 × 1199, aspect = 1312 / 1199)
 *
 * `tip`    = exact apex center of the Ring Finger French-manicured nail (verified centerline u=0.2105)
 * `base`   = exact proximal phalanx ring wearing seat right above the ring-middle interdigital web (u=0.3562)
 * `widthH` = exact perpendicular Ring Finger diameter as a fraction of image height (138.42px / 1199)
 */
export const REAL_HAND_CONFIG = {
  src: '/assets/aistudio/Glossy_French-Manicured_Hand_Cutout_67dc5d41.png',
  width: 1312,
  height: 1199,
  aspect: 1312 / 1199,
  tip: { u: 0.2105, vTop: 0.064 },
  base: { u: 0.3562, vTop: 0.467 },
  widthH: 0.11544,
  /** World-space height of the centered real model hand plane inside the Three.js scene */
  planeHeight: 2.48,
  get planeWidth(): number {
    return this.planeHeight * this.aspect;
  },
} as const;

export interface RealModelHandAsset {
  /** Root group containing the real photographic model hand plane (at Z = 0) */
  group: THREE.Group;
  /**
   * Pixel-exact alpha-tested depth-only clone of the real hand plane (renderOrder = 1, Z = -0.004).
   * Writes depth ONLY on pixels where the actual photographed nail/skin exists (`alpha >= 0.48`),
   * and discards empty background pixels — guaranteeing zero invisible cutouts above or beside
   * the narrow almond French nail while seamlessly hiding the ring's rear arc behind real nail & skin!
   */
  handDepthOccluder: THREE.Mesh;
  /** Optical champagne-white seating halo that blooms subtly as the solitaire clicks home */
  seatHaloMesh: THREE.Mesh;
  materials: {
    handShader: THREE.ShaderMaterial;
    depthOccluderShader: THREE.ShaderMaterial;
    seatHalo: THREE.MeshBasicMaterial;
  };
  dispose: () => void;
}

/**
 * Converts normalized top-left image UV `(u, vTop)` on the real hand cutout
 * into exact local `(x, y)` coordinates on the Three.js hand plane (centered at 0,0).
 */
export function handUvToLocal(u: number, vTop: number, out: THREE.Vector3): THREE.Vector3 {
  const x = (u - 0.5) * REAL_HAND_CONFIG.planeWidth;
  const y = (0.5 - vTop) * REAL_HAND_CONFIG.planeHeight;
  return out.set(x, y, 0);
}

function glslSmoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Shared exact finger articulation function evaluated identically on CPU (for ring-to-finger lock)
 * and GPU vertex shaders (for both the visible hand plane and pixel-exact depth occluder).
 * Produces graceful, lifelike multi-harmonic finger movement while keeping the palm/wrist anchored.
 */
export function applyFingerArticulation(
  u: number,
  vTop: number,
  time: number,
  flexWeight: number,
  target: THREE.Vector3
): THREE.Vector3 {
  const fingerMask = glslSmoothstep(0.56, 0.06, vTop);
  const phase = u * 7.2;
  const breathX =
    Math.sin(time * 1.35 + phase) * 0.022 +
    Math.sin(time * 2.2 + phase * 1.4) * 0.006;
  const breathY = Math.cos(time * 1.05 + phase * 0.9) * 0.013;
  const breathZ = Math.sin(time * 1.35 + phase + 0.65) * 0.022;
  const receiveCurlY = -flexWeight * 0.02;
  const receiveCurlZ = flexWeight * 0.024;

  target.x += breathX * fingerMask;
  target.y += (breathY + receiveCurlY) * fingerMask;
  target.z += (breathZ + receiveCurlZ) * fingerMask;
  return target;
}

const FINGER_DISPLACEMENT_GLSL = /* glsl */ `
  vec3 displaceHandVertex(vec3 pos, vec2 uvCoord, float uTime, float uFlexWeight) {
    float vTop = 1.0 - uvCoord.y;
    float fingerMask = smoothstep(0.56, 0.06, vTop);
    float phase = uvCoord.x * 7.2;
    float breathX = sin(uTime * 1.35 + phase) * 0.022 + sin(uTime * 2.2 + phase * 1.4) * 0.006;
    float breathY = cos(uTime * 1.05 + phase * 0.9) * 0.013;
    float breathZ = sin(uTime * 1.35 + phase + 0.65) * 0.022;
    float receiveCurlY = -uFlexWeight * 0.02;
    float receiveCurlZ = uFlexWeight * 0.024;
    return pos + vec3(
      breathX * fingerMask,
      (breathY + receiveCurlY) * fingerMask,
      (breathZ + receiveCurlZ) * fingerMask
    );
  }
`;

/**
 * Builds the Real Photographed Model Hand directly inside the 3D Three.js scene:
 * - Zero DOM-vs-WebGL sync lag: stays 100.000% pixel-locked with the 3D solitaire ring across
 *   every scroll frame, resize, living finger motion, and cinematic macro push-in.
 * - Paired with a pixel-exact alpha-masked depth occluder (`handDepthOccluder`, renderOrder = 1)
 *   driven by the exact same hand PNG texture and vertex articulation so the rear arc of the ring
 *   stays 100% unbroken in open air and vanishes pixel-for-pixel at the exact moving silhouette edge!
 */
export function createRealModelHand(maxAnisotropy: number): RealModelHandAsset {
  const group = new THREE.Group();
  group.name = 'RealPhotographedModelHand';

  const geometries: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  // Load real model hand PNG with sRGB fidelity & max sharpness
  const loader = new THREE.TextureLoader();
  const handTexture = loader.load(REAL_HAND_CONFIG.src);
  handTexture.colorSpace = THREE.SRGBColorSpace;
  handTexture.anisotropy = Math.min(maxAnisotropy, 16);
  handTexture.minFilter = THREE.LinearMipmapLinearFilter;
  handTexture.magFilter = THREE.LinearFilter;
  handTexture.generateMipmaps = true;

  // Crisp, shadow-free, natural-skin real photo shader with synchronized finger articulation
  const handShader = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: handTexture },
      uOpacity: { value: 0.0 },
      uSeatUv: {
        value: new THREE.Vector2(
          REAL_HAND_CONFIG.base.u,
          1.0 - REAL_HAND_CONFIG.base.vTop
        ),
      },
      uSeatGlow: { value: 0.0 },
      uTintColor: { value: new THREE.Color(0xffffff) },
      uTime: { value: 0.0 },
      uFlexWeight: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlexWeight;
      varying vec2 vUv;
      ${FINGER_DISPLACEMENT_GLSL}
      void main() {
        vUv = uv;
        vec3 displaced = displaceHandVertex(position, uv, uTime, uFlexWeight);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uOpacity;
      uniform vec2 uSeatUv;
      uniform float uSeatGlow;
      uniform vec3 uTintColor;

      varying vec2 vUv;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.015) discard;

        // Keep all five fingers & palm 100% crisp; dissolve the lower wrist smoothly bottom-to-top (zero hard horizontal cut!)
        float wristGrad = smoothstep(0.02, 0.28, vUv.y);
        float bottomEdgeFeather = wristGrad * wristGrad * (3.0 - 2.0 * wristGrad);
        float alpha = tex.a * bottomEdgeFeather * uOpacity;
        if (alpha < 0.01) discard;

        // Preserve 100% authentic natural glossy skin & French manicure luminance
        vec3 col = tex.rgb;

        // Whisper-subtle luminous highlight right around the ring wearing zone when ring clicks home
        float dSeat = distance(vUv, uSeatUv);
        float seatHighlight = exp(-dSeat * dSeat * 52.0) * uSeatGlow * 0.14;
        col += uTintColor * seatHighlight;

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    side: THREE.FrontSide,
  });
  materialsToDispose.push(handShader);

  // Shared exact-aspect subdivided geometry (36x36) for silky finger articulation on both hand and occluder
  const planeGeo = new THREE.PlaneGeometry(
    REAL_HAND_CONFIG.planeWidth,
    REAL_HAND_CONFIG.planeHeight,
    36,
    36
  );
  geometries.push(planeGeo);

  const handPlaneMesh = new THREE.Mesh(planeGeo, handShader);
  handPlaneMesh.name = 'RealModelHandPlane';
  handPlaneMesh.renderOrder = 0;
  group.add(handPlaneMesh);

  // Pixel-Exact Alpha-Tested Depth-Only Hand Silhouette Occluder (renderOrder = 1)
  // Uses identical vertex displacement so occlusion stays sub-pixel locked while fingers move!
  const depthOccluderShader = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: handTexture },
      uTime: { value: 0.0 },
      uFlexWeight: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlexWeight;
      varying vec2 vUv;
      ${FINGER_DISPLACEMENT_GLSL}
      void main() {
        vUv = uv;
        vec3 displaced = displaceHandVertex(position, uv, uTime, uFlexWeight);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        float a = texture2D(uMap, vUv).a;
        if (a < 0.48) discard;
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      }
    `,
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
  });
  materialsToDispose.push(depthOccluderShader);

  const handDepthOccluder = new THREE.Mesh(planeGeo, depthOccluderShader);
  handDepthOccluder.name = 'RealHandPixelExactDepthOccluder';
  handDepthOccluder.renderOrder = 1;
  handDepthOccluder.visible = false;

  // Delicate Champagne Optical Seating Halo (blooms subtly right around the ring seat on the real finger)
  const haloTex = createLuminousHaloTexture();
  const seatHalo = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  materialsToDispose.push(seatHalo);

  const seatHaloGeo = new THREE.PlaneGeometry(0.68, 0.68);
  geometries.push(seatHaloGeo);

  const seatHaloMesh = new THREE.Mesh(seatHaloGeo, seatHalo);
  seatHaloMesh.name = 'RealFingerOpticalSeatingHalo';
  seatHaloMesh.renderOrder = 5;
  seatHaloMesh.visible = false;

  return {
    group,
    handDepthOccluder,
    seatHaloMesh,
    materials: {
      handShader,
      depthOccluderShader,
      seatHalo,
    },
    dispose: () => {
      handTexture.dispose();
      haloTex.dispose();
      geometries.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}
