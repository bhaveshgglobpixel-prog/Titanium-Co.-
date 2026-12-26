import * as THREE from 'three';
import {
  BrushedTitaniumMaps,
  createGalleryDropShadowTexture,
  createSkinContactShadowTexture,
} from './proceduralTextures';

export interface TitaniumRingAsset {
  /** Root transform group: Ring stands UPRIGHT in XY plane (diamond crown at +Y, finger hole axis along +Z) */
  group: THREE.Group;
  parts: {
    shankMesh: THREE.Mesh;
    settingGroup: THREE.Group;
    diamondMesh: THREE.Mesh;
  };
  materials: {
    polishedMetal: THREE.MeshPhysicalMaterial;
    galleryAccent: THREE.MeshPhysicalMaterial;
    diamondShader: THREE.ShaderMaterial;
    contactShadow: THREE.MeshBasicMaterial;
    galleryShadow: THREE.MeshBasicMaterial;
  };
  dispose: () => void;
}

/**
 * Calibrated Cathedral Solitaire Ring Architecture matching the 5-view reference sheet:
 * - Upright local coordinate system:
 *     Ring circle in XY plane -> Bottom of shank at (0, -R_INNER, 0), Solitaire Diamond Crown at (0, +1.36, 0)
 *     Finger bore axis along local +Z
 * - Inner finger bore radius = 0.875 (diameter = 1.75 units)
 */
const R_INNER = 0.875;

/**
 * Custom Optical 58-Facet Round Brilliant Diamond GLSL ShaderMaterial.
 *
 * Solves the classic transparent-WebGL-canvas problem where physical transmission
 * samples an empty/burgundy background and turns flat grey-pink. Instead, this shader
 * traces analytical internal pavilion bounces with true diamond IOR (2.417), RGB
 * chromatic dispersion (prism fire), 8-fold Hearts & Arrows dark/bright contrast
 * facets, and high-contrast luxury jewellery studio specular scintillation.
 */
export function createBrilliantDiamondMaterial(diamondRadius: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLightDir: { value: new THREE.Vector3(-0.4, 0.75, 0.65).normalize() },
      uRadius: { value: diamondRadius },
      uTintColor: { value: new THREE.Color(0xffffff) },
      uTintStrength: { value: 0.0 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying vec3 vLocalNormal;
      varying vec3 vBasis0;
      varying vec3 vBasis1;
      varying vec3 vBasis2;

      void main() {
        vLocalPos = position;
        vLocalNormal = normalize(normal);
        vec3 c0 = normalize(modelMatrix[0].xyz);
        vec3 c1 = normalize(modelMatrix[1].xyz);
        vec3 c2 = normalize(modelMatrix[2].xyz);
        vBasis0 = c0;
        vBasis1 = c1;
        vBasis2 = c2;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(c0, c1, c2) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uLightDir;
      uniform float uRadius;
      uniform vec3 uTintColor;
      uniform float uTintStrength;
      uniform float uOpacity;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying vec3 vLocalNormal;
      varying vec3 vBasis0;
      varying vec3 vBasis1;
      varying vec3 vBasis2;

      const float PI = 3.14159265359;

      // High-contrast luxury jewellery lightbox dome (pure crisp white softboxes + deep neutral charcoal flags)
      // Returns radiance for a given world reflection/refraction exit ray.
      float sampleStudioDome(vec3 d, vec3 keyDir) {
        vec3 dir = normalize(d);
        float lum = 0.08;

        // 1. Overhead studio key & softbox strips
        float topBox = smoothstep(0.45, 0.88, dir.y);
        lum += topBox * 1.45;

        // 2. Crisp directional strobe spots (produces blinding white facet flashes!)
        float keySpot = pow(max(dot(dir, keyDir), 0.0), 18.0);
        float strobe1 = pow(max(dot(dir, normalize(vec3(0.55, 0.72, 0.42))), 0.0), 28.0);
        float strobe2 = pow(max(dot(dir, normalize(vec3(-0.62, 0.58, 0.52))), 0.0), 24.0);
        float strobe3 = pow(max(dot(dir, normalize(vec3(0.12, 0.35, 0.92))), 0.0), 20.0);
        float strobe4 = pow(max(dot(dir, normalize(vec3(-0.35, 0.85, -0.38))), 0.0), 26.0);
        float strobe5 = pow(max(dot(dir, normalize(vec3(0.75, 0.25, -0.60))), 0.0), 22.0);
        lum += keySpot * 2.1 + strobe1 * 2.4 + strobe2 * 2.2 + strobe3 * 1.9 + strobe4 * 1.8 + strobe5 * 1.6;

        // 3. Architectural ribbed lightbox stripes (classic GIA diamond photography contrast!)
        float az = atan(dir.z, dir.x);
        float el = asin(clamp(dir.y, -1.0, 1.0));
        float ribs = sin(az * 6.0 + el * 3.0) * sin(el * 7.0 - az * 2.0);
        lum += smoothstep(0.18, 0.72, ribs) * 1.35;

        // 4. Deep optical negative-fill flags (authentic dark contrast facets make white facets POP!)
        float darkBand = smoothstep(0.35, 0.85, -ribs) * smoothstep(-0.2, 0.75, dir.y);
        lum *= mix(1.0, 0.14, darkBand * 0.78);

        return lum;
      }

      // Computes internal double-bounce Total Internal Reflection inside an 8-fold Tolkowsky pavilion
      float traceInternalBounce(vec3 localP, vec3 refrLocal, mat3 localToWorld, vec3 keyDir, float dispersionShift) {
        // Intersect internal ray with the virtual pavilion cone (culet at y = -0.865 * R)
        float culetY = -0.865 * uRadius;
        float tApprox = clamp((culetY * 0.52 - localP.y) / (refrLocal.y - 0.0001), 0.12 * uRadius, 1.35 * uRadius);
        vec3 hit1 = localP + refrLocal * tApprox;

        // Quantize pavilion normal into 8 sharp Tolkowsky pavilion main facets + 16 lower girdle facets
        float ang1 = atan(hit1.z, hit1.x) + dispersionShift;
        float radial1 = length(hit1.xz) / max(uRadius, 0.001);

        // Sharp 8-fold sector + sub-facet split (creates crisp kaleidoscopic triangles inside the table!)
        float sectorStep = PI / 4.0;
        float snapped1 = floor(ang1 / sectorStep + 0.5) * sectorStep;
        float subSign = sign(sin((ang1 - snapped1) * 8.0));
        float pavAz1 = snapped1 + subSign * smoothstep(0.45, 0.85, radial1) * 0.19;

        // Ideal Tolkowsky pavilion angle (40.75 deg from girdle plane -> normal tilts inward & upward)
        vec3 pavN1 = normalize(vec3(-cos(pavAz1) * 0.653, 0.757, -sin(pavAz1) * 0.653));
        vec3 bounce1 = reflect(refrLocal, pavN1);

        // Second internal reflection off opposite pavilion wall (true double-bounce light return!)
        vec3 hit2 = hit1 + bounce1 * (0.68 * uRadius);
        float ang2 = atan(hit2.z, hit2.x) - dispersionShift * 1.25;
        float snapped2 = floor(ang2 / sectorStep + 0.5) * sectorStep;
        vec3 pavN2 = normalize(vec3(-cos(snapped2) * 0.653, 0.757, -sin(snapped2) * 0.653));
        vec3 bounce2 = reflect(bounce1, pavN2);

        // Convert final exiting ray back to world space and sample studio dome
        vec3 exitWorld = normalize(localToWorld * bounce2);
        float val = sampleStudioDome(exitWorld, keyDir);

        // Crisp 8-pointed Hearts & Arrows optical contrast pattern visible through the crown table
        float arrowAngle = mod(atan(localP.z, localP.x) + PI, sectorStep) - sectorStep * 0.5;
        float distNorm = length(localP.xz) / max(uRadius, 0.001);
        float arrowShaft = smoothstep(0.065, 0.018, abs(arrowAngle)) * smoothstep(0.12, 0.28, distNorm) * (1.0 - smoothstep(0.55, 0.86, distNorm));
        float centerStar = smoothstep(0.18, 0.05, distNorm) * smoothstep(0.09, 0.02, abs(arrowAngle));

        // Arrows appear crisp dark-graphite straight-on, flashing bright when tilted!
        float straightView = clamp(dot(normalize(vWorldNormal), normalize(cameraPosition - vWorldPos)), 0.0, 1.0);
        float darkArrowMask = (arrowShaft * 0.72 + centerStar * 0.45) * smoothstep(0.35, 0.9, straightView);
        val = mix(val, val * 0.16, darkArrowMask);

        // Extra crisp micro-facet sparkle along facet junctions
        float facetEdge = smoothstep(0.84, 0.99, abs(cos(ang1 * 8.0)));
        val += facetEdge * 0.52 * smoothstep(0.2, 0.9, val);

        return val;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uLightDir);

        // Flip normal if back-facing safety
        if (dot(N, V) < 0.0) N = -N;

        // Diamond Fresnel (IOR = 2.417 -> F0 = 0.172)
        float NdotV = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.172 + 0.828 * pow(1.0 - NdotV, 4.2);

        // 1. Crisp Exterior Surface Reflection (mirror-sharp white crown sheen)
        vec3 R = reflect(-V, N);
        float extRefl = sampleStudioDome(R, L);
        vec3 surfaceColor = vec3(0.95, 0.98, 1.0) * extRefl;

        // 2. Internal Refracted Dispersion Brilliance (True RGB chromatic separation: R=2.40, G=2.417, B=2.442)
        // Reconstruct scale-invariant orthonormal rotation matrices from vertex shader varyings
        vec3 c0 = normalize(vBasis0);
        vec3 c1 = normalize(vBasis1);
        vec3 c2 = normalize(vBasis2);
        mat3 localToWorld = mat3(c0, c1, c2);
        mat3 worldToLocal = mat3(
          c0.x, c1.x, c2.x,
          c0.y, c1.y, c2.y,
          c0.z, c1.z, c2.z
        );
        vec3 localV = normalize(worldToLocal * (-V));
        vec3 localN = normalize(vLocalNormal);
        if (dot(localN, -localV) < 0.0) localN = -localN;

        vec3 refrR = refract(localV, localN, 1.0 / 2.395);
        vec3 refrG = refract(localV, localN, 1.0 / 2.417);
        vec3 refrB = refract(localV, localN, 1.0 / 2.448);

        float radR = traceInternalBounce(vLocalPos, refrR, localToWorld, L, -0.022);
        float radG = traceInternalBounce(vLocalPos, refrG, localToWorld, L,  0.000);
        float radB = traceInternalBounce(vLocalPos, refrB, localToWorld, L,  0.025);

        // Keep fire subtle, icy-white, and luxury-authentic (not cartoonish neon rainbow!)
        vec3 rawDisp = vec3(radR, radG, radB);
        float avgRad = (radR + radG + radB) / 3.0;
        vec3 internalColor = mix(vec3(avgRad) * vec3(0.96, 0.985, 1.02), rawDisp * vec3(1.02, 1.0, 1.08), 0.42);

        // 3. Razor-Sharp Crown Specular Glints (live scintillation as ring or mouse moves)
        vec3 H1 = normalize(V + L);
        vec3 H2 = normalize(V + normalize(vec3(0.45, 0.78, 0.55)));
        vec3 H3 = normalize(V + normalize(vec3(-0.52, 0.65, 0.62)));
        float spec = pow(max(dot(N, H1), 0.0), 190.0) * 2.6
                   + pow(max(dot(N, H2), 0.0), 140.0) * 1.6
                   + pow(max(dot(N, H3), 0.0), 160.0) * 1.4;

        // Optional colored diamond / gemstone internal absorption (leaves clear diamond untouched when uTintStrength = 0)
        vec3 tintedInternal = internalColor;
        vec3 tintedSurface = surfaceColor;
        vec3 rimColor = vec3(0.86, 0.92, 1.0);

        if (uTintStrength > 0.001) {
          // ShaderMaterial outputs directly without Three.js colorspace conversion;
          // lift linear THREE.Color back to perceptual space for accurate gem hue.
          vec3 tint = pow(max(uTintColor, vec3(0.0)), vec3(1.0 / 2.2));
          float bodyLum = clamp(avgRad * 0.44, 0.0, 1.0);
          vec3 deepShadowGem = tint * 0.32;
          vec3 midGem = tint * 1.15;
          vec3 brightFlashGem = mix(tint * 2.25, vec3(0.42, 0.88, 0.62), 0.32);

          vec3 absorbed = mix(deepShadowGem, midGem, smoothstep(0.04, 0.52, bodyLum));
          absorbed = mix(absorbed, brightFlashGem, smoothstep(0.52, 0.96, bodyLum));
          // Preserve subtle facet chromatic dispersion variance inside the colored stone
          absorbed *= mix(vec3(1.0), clamp(rawDisp / max(avgRad, 0.05), 0.78, 1.24), 0.32);

          tintedInternal = mix(internalColor, absorbed, uTintStrength);
          tintedSurface = mix(surfaceColor, mix(surfaceColor * tint * 2.6, surfaceColor, 0.48), uTintStrength * 0.62);
          rimColor = mix(rimColor, mix(tint * 1.65, vec3(0.58, 0.90, 0.72), 0.32), uTintStrength);
        }

        // Combine internal diamond brilliance + crisp crown reflection + sharp white sparkles
        vec3 color = mix(tintedInternal, tintedSurface, fresnel * (uTintStrength > 0.001 ? 0.38 : 0.58))
                   + vec3(0.98, 0.99, 1.0) * spec;

        // Subtle crystal rim clarity around bezel & girdle facets
        float crownAngle = 1.0 - abs(vLocalNormal.y);
        color += rimColor * crownAngle * 0.14;

        // Soft luxury ACES-style highlight rolloff so bright facets gleam crisp without clipping flat
        color = color / (color + vec3(0.58));
        color = pow(clamp(color, 0.0, 1.0), vec3(0.92));

        // Boost crisp dark-to-bright brilliance contrast
        color = smoothstep(vec3(0.02), vec3(0.96), color);

        gl_FragColor = vec4(color, uOpacity);
      }
    `,
    side: THREE.FrontSide,
    transparent: false,
    depthWrite: true,
    depthTest: true,
  });
}

/**
 * Builds the continuous comfort-fit mirror-polished platinum/titanium shank
 * standing upright in the XY plane (hole axis = +Z).
 * Sleek luxury solitaire proportions: refined thickness so it hugs the finger
 * snugly with zero bulky overhang!
 */
function buildComfortFitShankGeometry(): THREE.BufferGeometry {
  const pathSegs = 192;
  const profileSegs = 32;

  const cols = profileSegs + 1;
  const rows = pathSegs + 1;
  const vertCount = rows * cols;

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  for (let i = 0; i < rows; i++) {
    const u = i / pathSegs;
    // theta = 0 at bottom (0, -R, 0), PI at top crown apex (0, +R, 0)
    const theta = u * Math.PI * 2;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const apexProx = Math.pow(Math.max(0, -cosT), 2.2);

    // Refined luxury solitaire band width & thickness (hugs finger cleanly without sticking out!)
    const halfWidth = THREE.MathUtils.lerp(0.118, 0.082, apexProx);
    const radialThick = THREE.MathUtils.lerp(0.118, 0.092, apexProx);

    const radX = sinT;
    const radY = -cosT;

    for (let j = 0; j < cols; j++) {
      const v = j / profileSegs;
      const phi = v * Math.PI * 2;

      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      let localR: number;
      if (cosP >= 0) {
        localR = R_INNER + radialThick * (0.42 + 0.58 * Math.pow(cosP, 0.85));
      } else {
        localR = R_INNER + radialThick * (0.42 * (1 - Math.pow(-cosP, 1.35)));
      }

      const zSign = Math.sign(sinP);
      const localZ = zSign * Math.pow(Math.abs(sinP), 0.88) * halfWidth;

      const idx = i * cols + j;
      positions[idx * 3] = radX * localR;
      positions[idx * 3 + 1] = radY * localR;
      positions[idx * 3 + 2] = localZ;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  const indices: number[] = [];
  for (let i = 0; i < pathSegs; i++) {
    for (let j = 0; j < profileSegs; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a custom tapered spline tube for cathedral arches & V-tulip prongs.
 */
function buildTaperedSplineTube(
  curve: THREE.CatmullRomCurve3,
  radiusFn: (t: number) => { rx: number; rz: number },
  tubularSegments: number,
  radialSegments: number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const cols = radialSegments + 1;
  const rows = tubularSegments + 1;
  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();

  for (let i = 0; i < rows; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    const { rx, rz } = radiusFn(t);

    for (let j = 0; j < cols; j++) {
      const v = j / radialSegments;
      const angle = v * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const idx = i * cols + j;
      positions[idx * 3] = P.x + rx * cosA * N.x + rz * sinA * B.x;
      positions[idx * 3 + 1] = P.y + rx * cosA * N.y + rz * sinA * B.y;
      positions[idx * 3 + 2] = P.z + rx * cosA * N.z + rz * sinA * B.z;

      uvs[idx * 2] = t;
      uvs[idx * 2 + 1] = v;
    }
  }

  const indices: number[] = [];
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a true 58-facet Tolkowsky Round Brilliant Cut Solitaire Diamond
 * (non-indexed flat-faceted geometry so every single facet reflects independently!).
 */
function buildTolkowskyBrilliantDiamond(radius: number): THREE.BufferGeometry {
  const N = 8;
  const tableR = radius * 0.565;
  const crownH = radius * 0.32;
  const starR = radius * 0.785;
  const starY = crownH * 0.53;
  const girdleHalfH = radius * 0.028;
  const lowerGirdleR = radius * 0.22;
  const lowerGirdleY = -radius * 0.67;
  const culetY = -radius * 0.865;

  const positions: number[] = [];
  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  const step = (Math.PI * 2) / N;

  for (let i = 0; i < N; i++) {
    const a0 = i * step;
    const aQ1 = a0 + step * 0.25;
    const aMid = a0 + step * 0.5;
    const aQ3 = a0 + step * 0.75;
    const a1 = (i + 1) * step;

    const tx0 = Math.cos(a0) * tableR;
    const tz0 = Math.sin(a0) * tableR;
    const tx1 = Math.cos(a1) * tableR;
    const tz1 = Math.sin(a1) * tableR;

    const sx = Math.cos(aMid) * starR;
    const sz = Math.sin(aMid) * starR;

    const aPrevMid = a0 - step * 0.5;
    const psx = Math.cos(aPrevMid) * starR;
    const psz = Math.sin(aPrevMid) * starR;

    const g0x = Math.cos(a0) * radius;
    const g0z = Math.sin(a0) * radius;
    const g1x = Math.cos(aQ1) * radius;
    const g1z = Math.sin(aQ1) * radius;
    const g2x = Math.cos(aMid) * radius;
    const g2z = Math.sin(aMid) * radius;
    const g3x = Math.cos(aQ3) * radius;
    const g3z = Math.sin(aQ3) * radius;
    const g4x = Math.cos(a1) * radius;
    const g4z = Math.sin(a1) * radius;

    const p0x = Math.cos(a0) * lowerGirdleR;
    const p0z = Math.sin(a0) * lowerGirdleR;
    const p1x = Math.cos(a1) * lowerGirdleR;
    const p1z = Math.sin(a1) * lowerGirdleR;
    const pMidX = Math.cos(aMid) * (lowerGirdleR * 1.12);
    const pMidZ = Math.sin(aMid) * (lowerGirdleR * 1.12);

    // 1. Flat Crown Table
    pushTri(0, crownH, 0, tx1, crownH, tz1, tx0, crownH, tz0);

    // 2. 8 Star Facets
    pushTri(tx0, crownH, tz0, tx1, crownH, tz1, sx, starY, sz);

    // 3. 8 Crown Bezel / Kite Facets
    pushTri(tx0, crownH, tz0, sx, starY, sz, g0x, girdleHalfH, g0z);
    pushTri(tx0, crownH, tz0, g0x, girdleHalfH, g0z, psx, starY, psz);

    // 4. 16 Upper Girdle Facets
    pushTri(sx, starY, sz, g1x, girdleHalfH, g1z, g0x, girdleHalfH, g0z);
    pushTri(sx, starY, sz, g2x, girdleHalfH, g2z, g1x, girdleHalfH, g1z);
    pushTri(sx, starY, sz, g3x, girdleHalfH, g3z, g2x, girdleHalfH, g2z);
    pushTri(sx, starY, sz, g4x, girdleHalfH, g4z, g3x, girdleHalfH, g3z);

    // 5. Thin Faceted Girdle
    const gPts: [number, number][] = [
      [g0x, g0z],
      [g1x, g1z],
      [g2x, g2z],
      [g3x, g3z],
      [g4x, g4z],
    ];
    for (let k = 0; k < 4; k++) {
      const [xA, zA] = gPts[k];
      const [xB, zB] = gPts[k + 1];
      pushTri(xA, girdleHalfH, zA, xB, girdleHalfH, zB, xA, -girdleHalfH, zA);
      pushTri(xB, girdleHalfH, zB, xB, -girdleHalfH, zB, xA, -girdleHalfH, zA);
    }

    // 6. 16 Lower Girdle Facets
    pushTri(g0x, -girdleHalfH, g0z, g1x, -girdleHalfH, g1z, p0x, lowerGirdleY, p0z);
    pushTri(g1x, -girdleHalfH, g1z, g2x, -girdleHalfH, g2z, pMidX, lowerGirdleY, pMidZ);
    pushTri(g1x, -girdleHalfH, g1z, pMidX, lowerGirdleY, pMidZ, p0x, lowerGirdleY, p0z);
    pushTri(g2x, -girdleHalfH, g2z, g3x, -girdleHalfH, g3z, pMidX, lowerGirdleY, pMidZ);
    pushTri(g3x, -girdleHalfH, g3z, g4x, -girdleHalfH, g4z, p1x, lowerGirdleY, p1z);
    pushTri(g3x, -girdleHalfH, g3z, p1x, lowerGirdleY, p1z, pMidX, lowerGirdleY, pMidZ);

    // 7. 8 Main Pavilion Facets converging to Culet
    pushTri(p0x, lowerGirdleY, p0z, pMidX, lowerGirdleY, pMidZ, 0, culetY, 0);
    pushTri(pMidX, lowerGirdleY, pMidZ, p1x, lowerGirdleY, p1z, 0, culetY, 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Constructs the Titanium & Co. Cathedral 4-Prong Solitaire Diamond Ring
 * calibrated for both heroic vertical 3D presentation AND seamless true-to-life
 * fitting onto the real model's bare ring finger!
 */
export function createTitaniumRing(_maps: BrushedTitaniumMaps): TitaniumRingAsset {
  const group = new THREE.Group();
  group.name = 'TitaniumAndCoCathedralSolitaireRing';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  // 1. Bright Mirror-Polished Platinum/Titanium Metal
  const polishedMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xf6f8fb),
    metalness: 0.96,
    roughness: 0.068,
    clearcoat: 0.7,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.95,
  });

  // 2. Recessed Gallery Seat Accent
  const galleryAccent = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe2e6ee),
    metalness: 0.94,
    roughness: 0.13,
    envMapIntensity: 1.65,
  });

  // 3. Bespoke 58-Facet Optical Brilliant Diamond Shader (Sparkling crystal, zero grey-pink fog!)
  const diamondRadius = 0.435;
  const diamondCenterY = 1.385;
  const diamondShader = createBrilliantDiamondMaterial(diamondRadius);

  materialsToDispose.push(polishedMetal, galleryAccent, diamondShader);

  // --- Part 1: Main Comfort-Fit Upright Band (XY Plane) ---
  const shankGeo = buildComfortFitShankGeometry();
  geometriesToDispose.push(shankGeo);
  const shankMesh = new THREE.Mesh(shankGeo, polishedMetal);
  shankMesh.castShadow = true;
  shankMesh.receiveShadow = true;
  shankMesh.name = 'ComfortFitShank';
  group.add(shankMesh);

  // --- Cathedral Crown Setting Container (identity transform so RingCanvas remains exact) ---
  const settingGroup = new THREE.Group();
  settingGroup.name = 'CathedralCrownSetting';
  group.add(settingGroup);

  // --- Part 2 & 3: Twin Sculpted Cathedral Shoulder Arches ---
  // Curves smoothly out of the upper shank without creating a split double-wire gap from top-down view!
  for (const side of [-1, 1] as const) {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.85, 0.42, 0),
      new THREE.Vector3(side * 0.72, 0.74, 0),
      new THREE.Vector3(side * 0.50, 0.98, 0),
      new THREE.Vector3(side * 0.31, 1.12, 0),
      new THREE.Vector3(side * 0.21, 1.18, 0),
    ]);

    const archGeo = buildTaperedSplineTube(
      archCurve,
      (t) => ({
        rx: THREE.MathUtils.lerp(0.084, 0.044, Math.pow(t, 0.85)),
        rz: THREE.MathUtils.lerp(0.112, 0.052, Math.pow(t, 0.85)),
      }),
      44,
      20
    );
    geometriesToDispose.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, polishedMetal);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    archMesh.name = side < 0 ? 'CathedralArchLeft' : 'CathedralArchRight';
    settingGroup.add(archMesh);
  }

  // --- Part 4: Sculpted Under-Gallery Bridge Collar & Support Rail ---
  const galleryCollarGeo = new THREE.TorusGeometry(0.165, 0.048, 20, 48);
  galleryCollarGeo.rotateX(Math.PI / 2);
  geometriesToDispose.push(galleryCollarGeo);
  const galleryCollar = new THREE.Mesh(galleryCollarGeo, galleryAccent);
  galleryCollar.position.set(0, 0.975, 0);
  galleryCollar.name = 'GalleryBaseCollar';
  settingGroup.add(galleryCollar);

  const galleryRailGeo = new THREE.TorusGeometry(0.285, 0.024, 14, 48);
  galleryRailGeo.rotateX(Math.PI / 2);
  geometriesToDispose.push(galleryRailGeo);
  const galleryRail = new THREE.Mesh(galleryRailGeo, galleryAccent);
  galleryRail.position.set(0, 1.16, 0);
  galleryRail.name = 'GallerySupportRail';
  settingGroup.add(galleryRail);

  // --- Part 5..8: Four Sculpted Tapered V-Tulip Claw Prongs at ±45°, ±135° ---
  const prongAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  const tipGeo = new THREE.SphereGeometry(0.044, 20, 16);
  tipGeo.scale(1.0, 0.82, 1.0);
  geometriesToDispose.push(tipGeo);

  prongAngles.forEach((ang, idx) => {
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosA * 0.145, 0.96, sinA * 0.145),
      new THREE.Vector3(cosA * 0.245, 1.10, sinA * 0.245),
      new THREE.Vector3(cosA * 0.37, 1.25, sinA * 0.37),
      new THREE.Vector3(cosA * 0.448, 1.39, sinA * 0.448),
      new THREE.Vector3(cosA * 0.398, 1.482, sinA * 0.398),
    ]);

    const prongGeo = buildTaperedSplineTube(
      prongCurve,
      (t) => {
        const r = THREE.MathUtils.lerp(0.046, 0.038, t);
        return { rx: r, rz: r };
      },
      32,
      16
    );
    geometriesToDispose.push(prongGeo);
    const prongMesh = new THREE.Mesh(prongGeo, polishedMetal);
    prongMesh.castShadow = true;
    prongMesh.name = `TulipProng_${idx + 1}`;
    settingGroup.add(prongMesh);

    const clawTip = new THREE.Mesh(tipGeo, polishedMetal);
    clawTip.position.set(cosA * 0.392, 1.484, sinA * 0.392);
    clawTip.name = `ProngClawTip_${idx + 1}`;
    settingGroup.add(clawTip);
  });

  // --- Part 9: Hero 58-Facet Round Brilliant Cut Solitaire Diamond ---
  const diamondGeo = buildTolkowskyBrilliantDiamond(diamondRadius);
  geometriesToDispose.push(diamondGeo);

  const diamondMesh = new THREE.Mesh(diamondGeo, diamondShader);
  diamondMesh.position.set(0, diamondCenterY, 0);
  diamondMesh.name = 'SolitaireBrilliantDiamond';
  group.add(diamondMesh);

  // Assign renderOrder = 2 on all physical ring & diamond meshes so depth-only finger occluder (renderOrder = 1)
  // writes first to the depth buffer and cleanly hides the rear arc of the platinum band behind real skin!
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.renderOrder = 2;
    }
  });

  // --- Part 10: Soft Finger-Wrap Skin Contact Shadow Sleeve (Axis = +Z matching finger bore!) ---
  const contactShadowTex = createSkinContactShadowTexture();
  const contactShadowGeo = new THREE.CylinderGeometry(0.882, 0.882, 0.38, 64, 1, true);
  contactShadowGeo.rotateX(Math.PI / 2);
  geometriesToDispose.push(contactShadowGeo);

  const contactShadow = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0,
    depthTest: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  materialsToDispose.push(contactShadow);
  const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadow);
  contactShadowMesh.name = 'FingerSkinContactShadow';
  contactShadowMesh.renderOrder = 4;
  group.add(contactShadowMesh);

  // --- Part 11: Soft Cast Drop-Shadow on Real Skin Directly Beneath the Cathedral Crown ---
  const galleryShadowTex = createGalleryDropShadowTexture();
  const galleryShadowGeo = new THREE.PlaneGeometry(0.95, 0.78);
  galleryShadowGeo.rotateX(-Math.PI / 2);
  geometriesToDispose.push(galleryShadowGeo);

  const galleryShadow = new THREE.MeshBasicMaterial({
    map: galleryShadowTex,
    transparent: true,
    opacity: 0,
    depthTest: true,
    depthWrite: false,
  });
  materialsToDispose.push(galleryShadow);
  const galleryShadowMesh = new THREE.Mesh(galleryShadowGeo, galleryShadow);
  // Placed tangent on the top skin surface (+Y = R_INNER + 0.01), subtly offset away from upper-left key light
  galleryShadowMesh.position.set(0.06, R_INNER + 0.012, -0.04);
  galleryShadowMesh.name = 'CathedralSkinDropShadow';
  galleryShadowMesh.renderOrder = 4;
  group.add(galleryShadowMesh);

  return {
    group,
    parts: {
      shankMesh,
      settingGroup,
      diamondMesh,
    },
    materials: {
      polishedMetal,
      galleryAccent,
      diamondShader,
      contactShadow,
      galleryShadow,
    },
    dispose: () => {
      contactShadowTex.dispose();
      galleryShadowTex.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}
