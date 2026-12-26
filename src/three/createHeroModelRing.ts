import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createBrilliantDiamondMaterial } from './createTitaniumRing';
import {
  createGalleryDropShadowTexture,
  createSkinContactShadowTexture,
} from './proceduralTextures';

export const HERO_RING_MODEL_URL =
  'https://cdn.jsdelivr.net/gh/bhaveshgglobpixel-prog/ring.glb@main/LR-3-compressed.glb';

/** Matches the vertical height of the previous procedural hero solitaire ring (local units) */
const TARGET_RING_HEIGHT = 2.517;

/** Default shiny titanium PBR specification requested for mesh "LR-3" body */
export const HERO_DEFAULT_METAL_HEX = 0xcdd0d6;
export const HERO_DEFAULT_METALNESS = 1.0;
export const HERO_DEFAULT_ROUGHNESS = 0.18;

/** Polished yellow gold PBR finish matched to client reference swatch (mean #E5C274, median #E8C372) */
export const HERO_GOLD_COLOR_HEX = 0xe6c272;
export const HERO_GOLD_METALNESS = 1.0;
export const HERO_GOLD_ROUGHNESS = 0.14;
export const HERO_GOLD_ENV_INTENSITY = 1.35;

/** Deep emerald gemstone tint matching the previous hero ring stone */
const EMERALD_TINT_HEX = 0x0b4d2e;

export interface HeroModelRingAsset {
  /** Wrapper group rotated/scaled/positioned by scroll choreography and 360° drag */
  group: THREE.Group;
  /** Scaled bounding width in wrapper local units (used for mobile viewport fit) */
  localWidth: number;
  /** Scaled bounding height in wrapper local units */
  localHeight: number;
  /** Scaled bounding depth in wrapper local units */
  localDepth: number;
  parts: {
    ringMesh: THREE.Mesh | null;
    stones: THREE.Mesh[];
  };
  materials: {
    metal: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
    stoneShaders: THREE.ShaderMaterial[];
    contactShadow: THREE.MeshBasicMaterial;
    galleryShadow: THREE.MeshBasicMaterial;
  };
  /** Smoothly fades metal and all three emerald gemstones together on reveal */
  setFadeOpacity: (opacity: number) => void;
  dispose: () => void;
}

interface OvalStoneSpec {
  name: string;
  width: number;
  length: number;
  position: [number, number, number];
  facing: [number, number, number];
}

/**
 * Exact three oval gemstone seats (units: metres, Y up, long axis along Z).
 * Position is the widest line (girdle center) of each stone.
 */
const OVAL_STONE_SPECS: OvalStoneSpec[] = [
  {
    name: 'CenterOvalEmerald',
    width: 0.005,
    length: 0.007,
    position: [0, 0.0148, 0],
    facing: [0, 1, 0],
  },
  {
    name: 'RightOvalEmerald',
    width: 0.004,
    length: 0.005,
    position: [0.00805, 0.01115, 0],
    facing: [0.58, 0.81, 0],
  },
  {
    name: 'LeftOvalEmerald',
    width: 0.004,
    length: 0.005,
    position: [-0.00805, 0.01115, 0],
    facing: [-0.58, 0.81, 0],
  },
];

/**
 * Builds a true faceted oval brilliant-cut gemstone with a flat crown table.
 * - Local Y is up (crown facing +Y, pavilion culet toward -Y).
 * - Local X is width (semi-axis = width * 0.5).
 * - Local Z is length (semi-axis = length * 0.5, long side along Z).
 * - Girdle center (widest line) sits at y = 0.
 * - Crown height = 16% of width above girdle center.
 * - Pavilion depth = 43% of width below girdle center.
 * - Non-indexed flat-faceted geometry so every facet reflects sharply and independently.
 */
export function buildFacetedOvalGemstone(width: number, length: number): THREE.BufferGeometry {
  const rx = width * 0.5;
  const rz = length * 0.5;

  const crownH = width * 0.16;
  const pavilionD = width * 0.43;
  const girdleHalfH = width * 0.022;

  // Radial scale factors for oval brilliant tiers
  const tableScale = 0.57;
  const starScale = 0.785;
  const starY = crownH * 0.54;
  const lowerPavScaleX = 0.24;
  const lowerPavScaleZ = 0.30;
  const lowerPavY = -pavilionD * 0.72;
  const culetY = -pavilionD;

  // 8 main crown/pavilion sectors subdivided cleanly around the oval (32 girdle edges)
  const N = 8;
  const step = (Math.PI * 2) / N;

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

  // Counter-clockwise when viewed from +Y looking down: x = sin(a)*rx, z = cos(a)*rz
  const pt = (ang: number, sx: number, sz: number, y: number): [number, number, number] => [
    Math.sin(ang) * rx * sx,
    y,
    Math.cos(ang) * rz * sz,
  ];

  for (let i = 0; i < N; i++) {
    const a0 = i * step;
    const aQ1 = a0 + step * 0.25;
    const aMid = a0 + step * 0.5;
    const aQ3 = a0 + step * 0.75;
    const a1 = (i + 1) * step;
    const aPrevMid = a0 - step * 0.5;

    const t0 = pt(a0, tableScale, tableScale, crownH);
    const t1 = pt(a1, tableScale, tableScale, crownH);

    const sCur = pt(aMid, starScale, starScale, starY);
    const sPrev = pt(aPrevMid, starScale, starScale, starY);

    const g0U = pt(a0, 1.0, 1.0, girdleHalfH);
    const g1U = pt(aQ1, 1.0, 1.0, girdleHalfH);
    const g2U = pt(aMid, 1.0, 1.0, girdleHalfH);
    const g3U = pt(aQ3, 1.0, 1.0, girdleHalfH);
    const g4U = pt(a1, 1.0, 1.0, girdleHalfH);

    const g0L = pt(a0, 1.0, 1.0, -girdleHalfH);
    const g1L = pt(aQ1, 1.0, 1.0, -girdleHalfH);
    const g2L = pt(aMid, 1.0, 1.0, -girdleHalfH);
    const g3L = pt(aQ3, 1.0, 1.0, -girdleHalfH);
    const g4L = pt(a1, 1.0, 1.0, -girdleHalfH);

    const p0 = pt(a0, lowerPavScaleX, lowerPavScaleZ, lowerPavY);
    const p1 = pt(a1, lowerPavScaleX, lowerPavScaleZ, lowerPavY);
    const pMid = pt(aMid, lowerPavScaleX * 1.12, lowerPavScaleZ * 1.08, lowerPavY);

    // 1. Flat Oval Crown Table (facing +Y)
    pushTri(0, crownH, 0, t0[0], t0[1], t0[2], t1[0], t1[1], t1[2]);

    // 2. 8 Star Facets
    pushTri(t0[0], t0[1], t0[2], sCur[0], sCur[1], sCur[2], t1[0], t1[1], t1[2]);

    // 3. 8 Crown Bezel / Kite Facets
    pushTri(t0[0], t0[1], t0[2], g0U[0], g0U[1], g0U[2], sCur[0], sCur[1], sCur[2]);
    pushTri(t0[0], t0[1], t0[2], sPrev[0], sPrev[1], sPrev[2], g0U[0], g0U[1], g0U[2]);

    // 4. 16 Upper Girdle Facets
    pushTri(sCur[0], sCur[1], sCur[2], g0U[0], g0U[1], g0U[2], g1U[0], g1U[1], g1U[2]);
    pushTri(sCur[0], sCur[1], sCur[2], g1U[0], g1U[1], g1U[2], g2U[0], g2U[1], g2U[2]);
    pushTri(sCur[0], sCur[1], sCur[2], g2U[0], g2U[1], g2U[2], g3U[0], g3U[1], g3U[2]);
    pushTri(sCur[0], sCur[1], sCur[2], g3U[0], g3U[1], g3U[2], g4U[0], g4U[1], g4U[2]);

    // 5. Thin Faceted Oval Girdle (straddling y = 0)
    const upperG = [g0U, g1U, g2U, g3U, g4U];
    const lowerG = [g0L, g1L, g2L, g3L, g4L];
    for (let k = 0; k < 4; k++) {
      const uA = upperG[k];
      const uB = upperG[k + 1];
      const lA = lowerG[k];
      const lB = lowerG[k + 1];
      pushTri(uA[0], uA[1], uA[2], lA[0], lA[1], lA[2], uB[0], uB[1], uB[2]);
      pushTri(uB[0], uB[1], uB[2], lA[0], lA[1], lA[2], lB[0], lB[1], lB[2]);
    }

    // 6. 16 Lower Girdle Facets
    pushTri(g0L[0], g0L[1], g0L[2], p0[0], p0[1], p0[2], g1L[0], g1L[1], g1L[2]);
    pushTri(g1L[0], g1L[1], g1L[2], p0[0], p0[1], p0[2], pMid[0], pMid[1], pMid[2]);
    pushTri(g1L[0], g1L[1], g1L[2], pMid[0], pMid[1], pMid[2], g2L[0], g2L[1], g2L[2]);
    pushTri(g2L[0], g2L[1], g2L[2], pMid[0], pMid[1], pMid[2], g3L[0], g3L[1], g3L[2]);
    pushTri(g3L[0], g3L[1], g3L[2], pMid[0], pMid[1], pMid[2], p1[0], p1[1], p1[2]);
    pushTri(g3L[0], g3L[1], g3L[2], p1[0], p1[1], p1[2], g4L[0], g4L[1], g4L[2]);

    // 7. 8 Main Pavilion Facets converging to the culet
    pushTri(p0[0], p0[1], p0[2], 0, culetY, 0, pMid[0], pMid[1], pMid[2]);
    pushTri(pMid[0], pMid[1], pMid[2], 0, culetY, 0, p1[0], p1[1], p1[2]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reorders LR-3's index buffer into two contiguous material groups WITHOUT modifying
 * or duplicating any vertex positions, UVs, or original normals:
 *   Group 0 -> Titanium ring body, sculptural flared wings, shank, all prongs, and inner seat tubes
 *   Group 1 -> Only the six specified diamond-setting areas: left/center/right oval gallery bases and lower rounded base collars
 *
 * Uses a zero-GC open-addressing integer hash table on quantized vertex positions so
 * all 582k triangles classify into exact topological CAD shells in ~200 ms.
 */
function splitProngSettingGroups(geo: THREE.BufferGeometry): boolean {
  const posAttr = geo.getAttribute('position');
  const indexAttr = geo.getIndex();
  if (!posAttr || !indexAttr) return false;

  const nVerts = posAttr.count;
  const totalIndices = indexAttr.count;
  const triCount = Math.floor(totalIndices / 3);
  if (nVerts === 0 || triCount === 0) return false;

  // Next power-of-two table size well above expected unique vertex count for low collisions
  let tableSize = 1;
  while (tableSize < nVerts * 2) tableSize <<= 1;
  const mask = tableSize - 1;

  const htX = new Int16Array(tableSize);
  const htY = new Int16Array(tableSize);
  const htZ = new Int16Array(tableSize);
  const htRep = new Int32Array(tableSize);
  htRep.fill(-1);

  const vertCanon = new Int32Array(nVerts);
  for (let i = 0; i < nVerts; i++) {
    const x = Math.round(posAttr.getX(i) * 32767);
    const y = Math.round(posAttr.getY(i) * 32767);
    const z = Math.round(posAttr.getZ(i) * 32767);
    let h =
      (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask;
    while (true) {
      const rep = htRep[h];
      if (rep === -1) {
        htX[h] = x;
        htY[h] = y;
        htZ[h] = z;
        htRep[h] = i;
        vertCanon[i] = i;
        break;
      }
      if (htX[h] === x && htY[h] === y && htZ[h] === z) {
        vertCanon[i] = rep;
        break;
      }
      h = (h + 1) & mask;
    }
  }

  const parent = new Int32Array(nVerts);
  for (let i = 0; i < nVerts; i++) parent[i] = i;
  const find = (node: number): number => {
    let x = node;
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  for (let t = 0; t < totalIndices; t += 3) {
    const a = find(vertCanon[indexAttr.getX(t)]);
    const b = find(vertCanon[indexAttr.getX(t + 1)]);
    const c = find(vertCanon[indexAttr.getX(t + 2)]);
    if (a !== b) parent[b] = a;
    if (a !== c) parent[c] = a;
  }

  const shellTriCounts = new Map<number, number>();
  for (let t = 0; t < totalIndices; t += 3) {
    const root = find(vertCanon[indexAttr.getX(t)]);
    shellTriCounts.set(root, (shellTriCounts.get(root) ?? 0) + 1);
  }

  // Exact CAD topology: Out of all 17 shells in LR-3, strictly the 6 shells between
  // 300 and 10,000 tris are the left, center, and right oval gallery bases
  // (6,346 / 9,784 / 6,346 tris) and their lower rounded base collars (376 / 1,216 / 376 tris).
  // All prongs (16,120 / 15,672), inner tubes (68 / 60 / 52), wings (416,434), and shank
  // (46,580) remain titanium.
  //
  // The center lower collar (1,216 tris) has front/back flat faces that sit coplanar with
  // or poke slightly past the curved center titanium bridge (416,434 tris), causing unwanted
  // gold overlap/z-fighting across the titanium bridge. Classify only those overlapping
  // front/back bridge faces back into titanium while keeping all exposed collar surfaces,
  // the center oval gallery base, and both side settings pure yellow gold.
  const WING_SHELL_MIN_TRIS = 100000;
  const CENTER_COLLAR_TRI_COUNT = 1216;
  const isCandidateGoldShell = (count: number) => count >= 300 && count <= 10000;

  // Map raw LR-3 local coords -> mm Y-up using the exact GLB node[1] + node[2] transforms
  const LR3_SCALE = 12.995382308959961;
  const LR3_TY = -0.0009686946868896484;
  const LR3_TZ = 3.1546173095703125;
  const readMmX = (vIdx: number) => posAttr.getX(vIdx) * LR3_SCALE;
  const readMmY = (vIdx: number) => posAttr.getZ(vIdx) * LR3_SCALE + LR3_TZ;
  const readMmZ = (vIdx: number) => -(posAttr.getY(vIdx) * LR3_SCALE + LR3_TY);

  // Collect titanium wing-bridge front/back surface centroids directly around the center collar
  const wingBridgePts: number[] = [];
  for (let t = 0; t < totalIndices; t += 3) {
    const i0 = indexAttr.getX(t);
    const count = shellTriCounts.get(find(vertCanon[i0])) ?? 0;
    if (count < WING_SHELL_MIN_TRIS) continue;
    const i1 = indexAttr.getX(t + 1);
    const i2 = indexAttr.getX(t + 2);
    const cx = (readMmX(i0) + readMmX(i1) + readMmX(i2)) / 3;
    const cy = (readMmY(i0) + readMmY(i1) + readMmY(i2)) / 3;
    const cz = (readMmZ(i0) + readMmZ(i1) + readMmZ(i2)) / 3;
    if (Math.abs(cx) <= 1.35 && cy >= 10.0 && cy <= 10.8 && Math.abs(cz) >= 0.75) {
      wingBridgePts.push(cx, cy, cz);
    }
  }
  const wingBridgeArr = new Float32Array(wingBridgePts);
  const wingBridgeCount = wingBridgeArr.length;

  const isCollarOverlappingTitaniumBridge = (i0: number, i1: number, i2: number): boolean => {
    const x0 = readMmX(i0), y0 = readMmY(i0), z0 = readMmZ(i0);
    const x1 = readMmX(i1), y1 = readMmY(i1), z1 = readMmZ(i1);
    const x2 = readMmX(i2), y2 = readMmY(i2), z2 = readMmZ(i2);
    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const cz = (z0 + z1 + z2) / 3;

    const testXs = [x0, x1, x2, cx];
    const testYs = [y0, y1, y2, cy];
    const testZs = [z0, z1, z2, cz];

    for (let k = 0; k < 4; k++) {
      const px = testXs[k];
      const py = testYs[k];
      const pz = testZs[k];
      if (Math.abs(pz) < 0.75) continue;

      let bestD2 = 1e9;
      let bestWz = 0;
      for (let j = 0; j < wingBridgeCount; j += 3) {
        const wz = wingBridgeArr[j + 2];
        if (wz * pz < 0) continue;
        const dx = px - wingBridgeArr[j];
        const dy = py - wingBridgeArr[j + 1];
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestWz = Math.abs(wz);
        }
      }
      if (bestD2 < 0.0256 && Math.abs(pz) >= bestWz - 0.04) {
        return true;
      }
    }
    return false;
  };

  // Single-pass classification into titanium vs yellow gold
  const triIsGold = new Uint8Array(triCount);
  let goldTriTotal = 0;
  for (let t = 0, triIdx = 0; t < totalIndices; t += 3, triIdx++) {
    const i0 = indexAttr.getX(t);
    const count = shellTriCounts.get(find(vertCanon[i0])) ?? 0;
    if (!isCandidateGoldShell(count)) continue;
    if (
      count === CENTER_COLLAR_TRI_COUNT &&
      wingBridgeCount > 0 &&
      isCollarOverlappingTitaniumBridge(i0, indexAttr.getX(t + 1), indexAttr.getX(t + 2))
    ) {
      continue;
    }
    triIsGold[triIdx] = 1;
    goldTriTotal++;
  }

  if (goldTriTotal === 0 || goldTriTotal >= triCount) return false;

  const titaniumIndexCount = (triCount - goldTriTotal) * 3;
  const reordered = new Uint32Array(triCount * 3);
  let tiOffset = 0;
  let auOffset = titaniumIndexCount;

  for (let t = 0, triIdx = 0; t < totalIndices; t += 3, triIdx++) {
    const i0 = indexAttr.getX(t);
    const i1 = indexAttr.getX(t + 1);
    const i2 = indexAttr.getX(t + 2);
    if (triIsGold[triIdx] === 1) {
      reordered[auOffset++] = i0;
      reordered[auOffset++] = i1;
      reordered[auOffset++] = i2;
    } else {
      reordered[tiOffset++] = i0;
      reordered[tiOffset++] = i1;
      reordered[tiOffset++] = i2;
    }
  }

  geo.setIndex(new THREE.BufferAttribute(reordered, 1));
  geo.clearGroups();
  geo.addGroup(0, titaniumIndexCount, 0);
  geo.addGroup(titaniumIndexCount, goldTriTotal * 3, 1);
  return true;
}

/**
 * Loads the LR-3 meshopt-compressed GLB once, replaces "LR-3" with shiny titanium
 * MeshStandardMaterial + 18K yellow gold on the three prong/setting baskets (preserving
 * original normals), attaches the three faceted emerald oval gemstones BEFORE
 * centering/scaling, and returns a centered wrapper group.
 */
let cachedBufferPromise: Promise<ArrayBuffer> | null = null;

function fetchModelBufferOnce(url: string): Promise<ArrayBuffer> {
  if (!cachedBufferPromise) {
    cachedBufferPromise = fetch(url, { mode: 'cors' })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to fetch hero ring GLB (${res.status} ${res.statusText})`);
        }
        return res.arrayBuffer();
      })
      .catch((err) => {
        // Clear failed cache promise so a subsequent mount/retry can attempt again
        cachedBufferPromise = null;
        throw err;
      });
  }
  return cachedBufferPromise;
}

export async function loadHeroModelRing(): Promise<HeroModelRingAsset> {
  THREE.Cache.enabled = true;

  const buffer = await fetchModelBufferOnce(HERO_RING_MODEL_URL);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(
      buffer.slice(0),
      '',
      (parsed) => resolve(parsed),
      (err) => reject(err)
    );
  });

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  // Shiny titanium material for mesh "LR-3" body/wings/shank (original normals preserved untouched)
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(HERO_DEFAULT_METAL_HEX),
    metalness: HERO_DEFAULT_METALNESS,
    roughness: HERO_DEFAULT_ROUGHNESS,
    side: THREE.DoubleSide,
    envMapIntensity: 1.15,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // Rich polished 18K yellow gold material applied strictly to the three stone settings/prongs
  const goldMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(HERO_GOLD_COLOR_HEX),
    metalness: HERO_GOLD_METALNESS,
    roughness: HERO_GOLD_ROUGHNESS,
    side: THREE.DoubleSide,
    envMapIntensity: HERO_GOLD_ENV_INTENSITY,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  materialsToDispose.push(metalMaterial, goldMaterial);

  let ringMesh: THREE.Mesh | null = null;
  gltf.scene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.name === 'LR-3' || !ringMesh) {
        ringMesh = child;
      }
      // Replace the plain grey GLB material without modifying or recomputing normals
      const oldMats = Array.isArray(child.material) ? child.material : [child.material];
      oldMats.forEach((m) => m?.dispose());

      const didSplitSettings = splitProngSettingGroups(child.geometry);
      child.material = didSplitSettings ? [metalMaterial, goldMaterial] : metalMaterial;
      child.castShadow = false;
      child.receiveShadow = false;
      child.renderOrder = 2;
      geometriesToDispose.push(child.geometry);
    }
  });

  // Add the three faceted oval emerald gemstones as children of gltf.scene BEFORE centering or scaling
  const upVec = new THREE.Vector3(0, 1, 0);
  const stones: THREE.Mesh[] = [];
  const stoneShaders: THREE.ShaderMaterial[] = [];

  // Shared geometry for identical-sized side stones
  const centerGeo = buildFacetedOvalGemstone(
    OVAL_STONE_SPECS[0].width,
    OVAL_STONE_SPECS[0].length
  );
  const sideGeo = buildFacetedOvalGemstone(
    OVAL_STONE_SPECS[1].width,
    OVAL_STONE_SPECS[1].length
  );
  geometriesToDispose.push(centerGeo, sideGeo);

  for (let i = 0; i < OVAL_STONE_SPECS.length; i++) {
    const spec = OVAL_STONE_SPECS[i];
    const geo = i === 0 ? centerGeo : sideGeo;
    const shader = createBrilliantDiamondMaterial(spec.width * 0.5);
    shader.uniforms.uTintColor.value.setHex(EMERALD_TINT_HEX);
    shader.uniforms.uTintStrength.value = 1.0;
    shader.uniforms.uOpacity.value = 0.0;
    shader.transparent = true;
    shader.depthWrite = false;
    materialsToDispose.push(shader);
    stoneShaders.push(shader);

    const stoneMesh = new THREE.Mesh(geo, shader);
    stoneMesh.name = spec.name;
    stoneMesh.position.set(spec.position[0], spec.position[1], spec.position[2]);

    const facingVec = new THREE.Vector3(
      spec.facing[0],
      spec.facing[1],
      spec.facing[2]
    ).normalize();
    stoneMesh.quaternion.setFromUnitVectors(upVec, facingVec);
    stoneMesh.renderOrder = 2;

    gltf.scene.add(stoneMesh);
    stones.push(stoneMesh);
  }

  // Center gltf.scene using its bounding box (ring + 3 stones) and scale to match old hero ring height
  gltf.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  const fitScale = TARGET_RING_HEIGHT / Math.max(size.y, 0.0001);

  const fitGroup = new THREE.Group();
  fitGroup.name = 'LR3NormalizedFit';
  gltf.scene.position.set(-center.x, -center.y, -center.z);
  fitGroup.add(gltf.scene);
  fitGroup.scale.setScalar(fitScale);

  // Outer wrapper group rotated around the exact center of the ring
  const wrapperGroup = new THREE.Group();
  wrapperGroup.name = 'HeroLR3RingWrapper';
  wrapperGroup.add(fitGroup);

  const localWidth = size.x * fitScale;
  const localHeight = size.y * fitScale;
  const localDepth = size.z * fitScale;

  // Step 03 finger contact grounding shadows (invisible during Steps 01 & 02)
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
  wrapperGroup.add(contactShadowMesh);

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
  galleryShadowMesh.position.set(0.06, 0.887, -0.04);
  galleryShadowMesh.name = 'CrownSkinDropShadow';
  galleryShadowMesh.renderOrder = 4;
  wrapperGroup.add(galleryShadowMesh);

  const setFadeOpacity = (rawOpacity: number) => {
    const a = THREE.MathUtils.clamp(rawOpacity, 0, 1);
    const isOpaque = a >= 0.999;

    metalMaterial.opacity = a;
    if (metalMaterial.transparent === isOpaque) {
      metalMaterial.transparent = !isOpaque;
      metalMaterial.depthWrite = isOpaque;
      metalMaterial.needsUpdate = true;
    }

    goldMaterial.opacity = a;
    if (goldMaterial.transparent === isOpaque) {
      goldMaterial.transparent = !isOpaque;
      goldMaterial.depthWrite = isOpaque;
      goldMaterial.needsUpdate = true;
    }

    for (let i = 0; i < stoneShaders.length; i++) {
      const sh = stoneShaders[i];
      sh.uniforms.uOpacity.value = a;
      if (sh.transparent === isOpaque) {
        sh.transparent = !isOpaque;
        sh.depthWrite = isOpaque;
      }
    }
  };

  return {
    group: wrapperGroup,
    localWidth,
    localHeight,
    localDepth,
    parts: {
      ringMesh,
      stones,
    },
    materials: {
      metal: metalMaterial,
      gold: goldMaterial,
      stoneShaders,
      contactShadow,
      galleryShadow,
    },
    setFadeOpacity,
    dispose: () => {
      contactShadowTex.dispose();
      galleryShadowTex.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}
