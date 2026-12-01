import * as THREE from 'three';

export interface BrushedTitaniumMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates high-resolution procedural directional brushed titanium maps
 * (albedo, roughness, bump) using deterministic seeded noise so there are
 * zero external texture dependencies and authentic fine metallic grain.
 */
export function createBrushedTitaniumMaps(maxAnisotropy: number): BrushedTitaniumMaps {
  const width = 1024;
  const height = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base cool-warm brushed titanium silver tone matching Grade 5 satin titanium
  aCtx.fillStyle = '#c4c7cc';
  aCtx.fillRect(0, 0, width, height);

  // Calibrated base roughness (~0.27 -> 69/255)
  rCtx.fillStyle = 'rgb(70, 70, 70)';
  rCtx.fillRect(0, 0, width, height);

  // Mid-level bump baseline
  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, width, height);

  // Deterministic PRNG for consistent luxury grain across loads
  let seed = 42197;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Layer 1: Fine continuous circumferential lathe-brushed hairlines
  for (let y = 0; y < height; y++) {
    const bandShift = (rand() - 0.5) * 14;
    const baseGray = Math.round(196 + bandShift);
    aCtx.fillStyle = `rgba(${baseGray}, ${baseGray + 1}, ${baseGray + 3}, 0.24)`;
    aCtx.fillRect(0, y, width, 1);

    const roughVal = Math.round(64 + rand() * 24);
    rCtx.fillStyle = `rgba(${roughVal}, ${roughVal}, ${roughVal}, 0.45)`;
    rCtx.fillRect(0, y, width, 1);

    const bumpVal = Math.round(112 + rand() * 34);
    bCtx.fillStyle = `rgba(${bumpVal}, ${bumpVal}, ${bumpVal}, 0.55)`;
    bCtx.fillRect(0, y, width, 1);
  }

  // Layer 2: Thousands of fine micro-brushed directional streaks (wrapping seamlessly horizontally)
  const streakCount = 3200;
  for (let i = 0; i < streakCount; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 70 + rand() * 320;
    const thickness = rand() > 0.78 ? 1.4 : 0.75;
    const isBright = rand() > 0.48;

    const aShade = isBright ? 226 + Math.floor(rand() * 24) : 158 + Math.floor(rand() * 26);
    const aAlpha = 0.08 + rand() * 0.14;
    aCtx.fillStyle = `rgba(${aShade}, ${aShade + 1}, ${aShade + 2}, ${aAlpha})`;
    aCtx.fillRect(x, y, len, thickness);
    if (x + len > width) {
      aCtx.fillRect(0, y, x + len - width, thickness);
    }

    const rShade = isBright ? 48 + Math.floor(rand() * 20) : 78 + Math.floor(rand() * 28);
    const rAlpha = 0.14 + rand() * 0.22;
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, ${rAlpha})`;
    rCtx.fillRect(x, y, len, thickness);
    if (x + len > width) {
      rCtx.fillRect(0, y, x + len - width, thickness);
    }

    const bShade = isBright ? 156 + Math.floor(rand() * 58) : 64 + Math.floor(rand() * 50);
    const bAlpha = 0.18 + rand() * 0.28;
    bCtx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, ${bAlpha})`;
    bCtx.fillRect(x, y, len, thickness);
    if (x + len > width) {
      bCtx.fillRect(0, y, x + len - width, thickness);
    }
  }

  const configureTexture = (
    canvas: HTMLCanvasElement,
    isSRGB: boolean
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configureTexture(albedoCanvas, true);
  const roughnessMap = configureTexture(roughCanvas, false);
  const bumpMap = configureTexture(bumpCanvas, false);

  return {
    albedoMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates a soft radial studio floor reflection & shadow gradient texture
 * so the titanium ring grounds naturally in the burgundy studio atmosphere.
 */
export function createStudioFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Subtle lit burgundy studio pool with soft radial falloff
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.5
  );
  grad.addColorStop(0.0, 'rgba(92, 42, 63, 0.52)');
  grad.addColorStop(0.32, 'rgba(58, 25, 39, 0.34)');
  grad.addColorStop(0.68, 'rgba(32, 13, 21, 0.14)');
  grad.addColorStop(1.0, 'rgba(20, 7, 13, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft vertical-gradient ambient-occlusion contact shadow texture
 * that wraps cleanly around the finger directly under the upper and lower rims
 * of the 3D titanium ring as it slides onto the real model's finger.
 */
export function createSkinContactShadowTexture(): THREE.CanvasTexture {
  const width = 64;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  // Natural warm-umber skin ambient-occlusion shadow hugging both edges of the platinum band
  grad.addColorStop(0.0, 'rgba(38, 16, 12, 0.0)');
  grad.addColorStop(0.18, 'rgba(38, 16, 12, 0.42)');
  grad.addColorStop(0.32, 'rgba(42, 18, 14, 0.68)');
  grad.addColorStop(0.5, 'rgba(36, 14, 11, 0.72)');
  grad.addColorStop(0.68, 'rgba(42, 18, 14, 0.68)');
  grad.addColorStop(0.82, 'rgba(38, 16, 12, 0.42)');
  grad.addColorStop(1.0, 'rgba(38, 16, 12, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft elliptical skin drop-shadow texture positioned directly beneath
 * the raised 4-prong cathedral solitaire crown when seated on the real model's finger.
 */
export function createGalleryDropShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.48
  );
  grad.addColorStop(0.0, 'rgba(36, 14, 10, 0.64)');
  grad.addColorStop(0.45, 'rgba(44, 18, 13, 0.36)');
  grad.addColorStop(0.78, 'rgba(48, 20, 15, 0.12)');
  grad.addColorStop(1.0, 'rgba(48, 20, 15, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a bespoke luxury jewellery darkroom PMREM environment map calibrated for
 * mirror-polished platinum/titanium cathedral shanks and 58-facet brilliant solitaire diamonds.
 * Combines deep burgundy negative-fill walls with high-contrast studio softbox strips
 * and intense diamond-fire scintillation pinpoints.
 */
export function createLuxuryJewelryEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x14070d);

  const disposedGeos: THREE.BufferGeometry[] = [];
  const disposedMats: THREE.Material[] = [];

  // Enclosing dark burgundy studio cyclorama shell (rich dark contrast makes silver & diamonds gleam)
  const roomGeo = new THREE.BoxGeometry(26, 18, 26);
  const roomMat = new THREE.MeshBasicMaterial({
    color: 0x240e18,
    side: THREE.BackSide,
  });
  const room = new THREE.Mesh(roomGeo, roomMat);
  envScene.add(room);
  disposedGeos.push(roomGeo);
  disposedMats.push(roomMat);

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    colorHex: number,
    intensityMultiplier: number
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensityMultiplier);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    disposedGeos.push(geo);
    disposedMats.push(mat);
  };

  // Primary overhead key softbox (gives liquid-silver reflection bands across cathedral shank)
  addSoftbox(14, 5.2, [1.4, 8.2, 4.8], [0, 0, 0], 0xffffff, 4.9);

  // Front-left, front-right & front-center studio wrap diffusers (prevents right side of platinum band from going pitch black!)
  addSoftbox(4.2, 12.0, [-8.4, 2.2, 6.2], [0, 0, 0], 0xf7faff, 4.6);
  addSoftbox(4.0, 11.5, [8.6, 1.8, 6.0], [0, 0, 0], 0xffffff, 4.4);
  addSoftbox(8.5, 4.2, [0.0, 1.2, 9.2], [0, 0, 0], 0xeef3fa, 2.6);

  // High-contrast rear crown strip (illuminates inner polished band & cathedral gallery cutouts)
  addSoftbox(12.0, 3.0, [0, 5.2, -8.8], [0, 0, 0], 0xf4f7fc, 3.8);

  // Subtle lower warm-neutral bounce (gives platinum realistic warm-silver depth instead of muddy dark purple)
  addSoftbox(14.0, 14.0, [0, -7.8, 0], [0, 0, 0], 0x8f6b72, 1.15);

  // High-intensity pinpoint strobes positioned around upper hemisphere
  addSoftbox(0.85, 0.85, [-3.4, 6.2, 6.8], [0, 0, 0], 0xffffff, 9.5);
  addSoftbox(0.75, 0.75, [4.2, 5.4, 6.5], [0, 0, 0], 0xe8f2ff, 9.0);
  addSoftbox(0.7, 0.7, [0.2, 7.8, 2.4], [0, 0, 0], 0xffffff, 10.0);

  // Sharp dark negative-fill flags for crisp metallic edge definition
  addSoftbox(5.5, 3.8, [-5.8, -0.4, -4.5], [0, 0, 0], 0x0b0509, 1.0);
  addSoftbox(5.5, 3.8, [5.8, -0.6, -4.2], [0, 0, 0], 0x0b0509, 1.0);

  const renderTarget = pmremGenerator.fromScene(envScene, 0.025);
  const envTexture = renderTarget.texture;

  disposedGeos.forEach((g) => g.dispose());
  disposedMats.forEach((m) => m.dispose());
  pmremGenerator.dispose();

  return envTexture;
}

export interface SculptedHandMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates high-craft procedural satin porcelain-skin PBR maps for the 3D sculpted
 * vertical hand: warm luminous alabaster-skin micro-tone variation, soft silk-pore
 * roughness modulation, and delicate sculptural bump grain for a real + futuristic luxury look.
 */
export function createSculptedHandMaps(maxAnisotropy: number): SculptedHandMaps {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Warm luminous alabaster-champagne skin base (clean & radiant against #311521 burgundy)
  const baseGrad = aCtx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0.0, '#f3dfd4');
  baseGrad.addColorStop(0.55, '#ebd1c3');
  baseGrad.addColorStop(1.0, '#dfc1b3');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  // Calibrated satin porcelain-skin roughness (~0.36 -> 92/255)
  rCtx.fillStyle = 'rgb(92, 92, 92)';
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, size, size);

  let seed = 88413;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Soft warm subsurface blush mottling so skin feels organically alive rather than flat plastic
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 54;
    const warm = rand() > 0.45;
    const g = aCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(
      0,
      warm ? 'rgba(244, 206, 194, 0.11)' : 'rgba(255, 245, 240, 0.1)'
    );
    g.addColorStop(1, 'rgba(244, 206, 194, 0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Ultra-fine silk / dermal micro-grain for crisp specular falloff under studio lights
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.4;
    const bright = rand() > 0.5;

    const rShade = bright ? 82 + Math.floor(rand() * 14) : 100 + Math.floor(rand() * 16);
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.25)`;
    rCtx.fillRect(x, y, r, r);

    const bShade = bright ? 136 + Math.floor(rand() * 18) : 112 + Math.floor(rand() * 16);
    bCtx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.28)`;
    bCtx.fillRect(x, y, r, r);
  }

  const configure = (canvas: HTMLCanvasElement, isSRGB: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configure(albedoCanvas, true);
  const roughnessMap = configure(roughCanvas, false);
  const bumpMap = configure(bumpCanvas, false);

  return {
    albedoMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates a delicate concentric champagne-white optical seating halo texture
 * that blooms subtly as the solitaire ring clicks home onto the vertical 3D finger.
 */
export function createLuminousHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const c = size * 0.5;
  const grad = ctx.createRadialGradient(c, c, size * 0.16, c, c, size * 0.5);
  grad.addColorStop(0.0, 'rgba(255, 250, 246, 0.0)');
  grad.addColorStop(0.42, 'rgba(255, 250, 246, 0.08)');
  grad.addColorStop(0.56, 'rgba(255, 252, 250, 0.85)');
  grad.addColorStop(0.64, 'rgba(240, 232, 238, 0.34)');
  grad.addColorStop(0.84, 'rgba(255, 248, 252, 0.06)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface ChocolateWoodMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates high-resolution procedural dark chocolate-brown walnut wood PBR maps
 * (albedo, roughness, bump) with rich organic grain, cathedral knots, and subtle matte oil sheen.
 */
export function createChocolateWoodMaps(maxAnisotropy: number): ChocolateWoodMaps {
  const width = 1024;
  const height = 1024;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich dark chocolate-espresso wood base
  aCtx.fillStyle = '#24120b';
  aCtx.fillRect(0, 0, width, height);

  // Satin hand-oiled hardwood roughness (~0.62 -> 158/255)
  rCtx.fillStyle = 'rgb(162, 162, 162)';
  rCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, width, height);

  let seed = 61907;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle plank tonal bands across Y
  const plankCount = 5;
  const plankH = height / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const shadeShift = (rand() - 0.5) * 10;
    const r = Math.round(38 + shadeShift);
    const g = Math.round(19 + shadeShift * 0.55);
    const b = Math.round(12 + shadeShift * 0.35);
    aCtx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.42)`;
    aCtx.fillRect(0, p * plankH, width, plankH);

    // Subtle dark joinery seam
    aCtx.fillStyle = 'rgba(11, 5, 3, 0.72)';
    aCtx.fillRect(0, p * plankH, width, 2);
    bCtx.fillStyle = 'rgb(52, 52, 52)';
    bCtx.fillRect(0, p * plankH, width, 2);
  }

  // Organic flowing chocolate-walnut grain ribbons
  for (let i = 0; i < 420; i++) {
    const baseY = rand() * height;
    const amp = 6 + rand() * 24;
    const freq = (0.004 + rand() * 0.008) * Math.PI * 2;
    const phase = rand() * Math.PI * 2;
    const thickness = 0.8 + rand() * 3.2;
    const isDark = rand() > 0.36;

    aCtx.beginPath();
    rCtx.beginPath();
    bCtx.beginPath();

    for (let x = 0; x <= width; x += 24) {
      const wave =
        Math.sin(x * freq + phase) * amp +
        Math.sin(x * freq * 2.3 - phase * 0.7) * (amp * 0.35);
      const y = baseY + wave;
      if (x === 0) {
        aCtx.moveTo(x, y);
        rCtx.moveTo(x, y);
        bCtx.moveTo(x, y);
      } else {
        aCtx.lineTo(x, y);
        rCtx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
    }

    const alpha = 0.14 + rand() * 0.28;
    aCtx.strokeStyle = isDark
      ? `rgba(17, 7, 4, ${alpha})`
      : `rgba(68, 35, 22, ${alpha * 0.85})`;
    aCtx.lineWidth = thickness;
    aCtx.stroke();

    const rTone = isDark ? 186 + Math.floor(rand() * 28) : 138 + Math.floor(rand() * 22);
    rCtx.strokeStyle = `rgba(${rTone}, ${rTone}, ${rTone}, ${alpha * 0.9})`;
    rCtx.lineWidth = thickness;
    rCtx.stroke();

    const bTone = isDark ? 82 + Math.floor(rand() * 24) : 148 + Math.floor(rand() * 24);
    bCtx.strokeStyle = `rgba(${bTone}, ${bTone}, ${bTone}, ${alpha * 0.9})`;
    bCtx.lineWidth = thickness;
    bCtx.stroke();
  }

  // Fine hardwood pore fibers running parallel along plank grain
  for (let i = 0; i < 4800; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 14 + rand() * 68;
    const darkPore = rand() > 0.35;
    aCtx.fillStyle = darkPore
      ? `rgba(14, 6, 3, ${0.18 + rand() * 0.25})`
      : `rgba(74, 38, 24, ${0.08 + rand() * 0.14})`;
    aCtx.fillRect(x, y, len, 1);

    const bShade = darkPore ? 88 + Math.floor(rand() * 24) : 140 + Math.floor(rand() * 20);
    bCtx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.28)`;
    bCtx.fillRect(x, y, len, 1);
  }

  const configureWoodTex = (canvas: HTMLCanvasElement, isSRGB: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configureWoodTex(albedoCanvas, true);
  const roughnessMap = configureWoodTex(roughCanvas, false);
  const bumpMap = configureWoodTex(bumpCanvas, false);

  return {
    albedoMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates a soft warm ember/spark particle sprite texture for forge thermal atmosphere.
 */
export function createForgeEmberTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.0, 'rgba(255, 246, 224, 1.0)');
  g.addColorStop(0.28, 'rgba(255, 162, 68, 0.85)');
  g.addColorStop(0.62, 'rgba(220, 74, 16, 0.28)');
  g.addColorStop(1.0, 'rgba(180, 40, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface RawTitaniumSpongeMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates authentic porous, crystalline Kroll-process Grade-5 titanium sponge PBR maps
 * (cool gunmetal-silver crystalline facets, dark micro-pits, metallic specular variation).
 */
export function createRawTitaniumSpongeMaps(maxAnisotropy: number): RawTitaniumSpongeMaps {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Bright authentic silver-chrome crystalline titanium base (#dce2ec — ZERO black!)
  aCtx.fillStyle = '#dce2ec';
  aCtx.fillRect(0, 0, size, size);

  // Crisp metallic crystal roughness (~0.20 -> 52/255)
  rCtx.fillStyle = 'rgb(52, 52, 52)';
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, size, size);

  let seed = 73319;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Layer 1: Razor-sharp bright silver crystalline titanium plates & cool steel micro-bevels (no black soot!)
  for (let i = 0; i < 820; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 5 + rand() * 26;
    const sides = 3 + Math.floor(rand() * 3);
    const rot = rand() * Math.PI * 2;
    const roll = rand();
    const isMirrorFace = roll > 0.52;
    const isSteelCrevice = roll < 0.22;

    const shade = isMirrorFace
      ? 234 + Math.floor(rand() * 21)
      : isSteelCrevice
        ? 118 + Math.floor(rand() * 34)
        : 178 + Math.floor(rand() * 44);
    const rVal = isMirrorFace
      ? 20 + Math.floor(rand() * 22)
      : isSteelCrevice
        ? 112 + Math.floor(rand() * 36)
        : 58 + Math.floor(rand() * 28);
    const bVal = isMirrorFace
      ? 202 + Math.floor(rand() * 52)
      : isSteelCrevice
        ? 44 + Math.floor(rand() * 38)
        : 118 + Math.floor(rand() * 42);

    const drawPoly = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      for (let s = 0; s < sides; s++) {
        const ang = rot + (s / sides) * Math.PI * 2 + (rand() - 0.5) * 0.34;
        const rad = r * (0.64 + rand() * 0.52);
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const alpha = 0.34 + rand() * 0.44;
    aCtx.fillStyle = `rgba(${shade - 2}, ${shade}, ${Math.min(255, shade + 6)}, ${alpha})`;
    drawPoly(aCtx);
    aCtx.fill();

    rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, ${alpha * 0.88})`;
    drawPoly(rCtx);
    rCtx.fill();

    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, ${alpha})`;
    drawPoly(bCtx);
    bCtx.fill();
  }

  // Layer 2: Crisp silver crystal glints & cool titanium-grey micro-facets
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.9 + rand() * 3.0;
    const isShadow = rand() > 0.56;

    if (isShadow) {
      aCtx.fillStyle = `rgba(116, 124, 138, ${0.24 + rand() * 0.32})`;
      rCtx.fillStyle = `rgba(128, 128, 128, ${0.35 + rand() * 0.3})`;
      bCtx.fillStyle = `rgba(48, 48, 48, ${0.42 + rand() * 0.38})`;
    } else {
      aCtx.fillStyle = `rgba(248, 251, 255, ${0.32 + rand() * 0.42})`;
      rCtx.fillStyle = `rgba(20, 20, 20, ${0.42 + rand() * 0.4})`;
      bCtx.fillStyle = `rgba(244, 244, 244, ${0.4 + rand() * 0.42})`;
    }
    aCtx.fillRect(x, y, rad, rad);
    rCtx.fillRect(x, y, rad, rad);
    bCtx.fillRect(x, y, rad, rad);
  }

  const configure = (canvas: HTMLCanvasElement, isSRGB: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configure(albedoCanvas, true);
  const roughnessMap = configure(roughCanvas, false);
  const bumpMap = configure(bumpCanvas, false);

  return {
    albedoMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export interface TitaniumIngotMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates high-resolution stamped Fine Titanium .999 Bullion Ingot top-face PBR maps
 * reading "FINE TITANIUM / .999 / NET WT 1000 g" with fine directional satin brushing
 * and crisp incised bullion lettering.
 */
export function createTitaniumIngotMaps(maxAnisotropy: number): TitaniumIngotMaps {
  const width = 512;
  const height = 1024;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Bright luminous brushed silver-titanium bullion top face
  const grad = aCtx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0.0, '#e6ebf3');
  grad.addColorStop(0.48, '#d4dce7');
  grad.addColorStop(1.0, '#c0c8d5');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, width, height);

  rCtx.fillStyle = 'rgb(46, 46, 46)';
  rCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = 'rgb(132, 132, 132)';
  bCtx.fillRect(0, 0, width, height);

  let seed = 41209;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Fine longitudinal satin-brushed bullion micro-grain
  for (let i = 0; i < 1600; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 60 + rand() * 240;
    const bright = rand() > 0.48;
    const shade = bright ? 220 + Math.floor(rand() * 26) : 138 + Math.floor(rand() * 26);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, ${0.06 + rand() * 0.1})`;
    aCtx.fillRect(x, y, 1, len);

    const rShade = bright ? 38 + Math.floor(rand() * 14) : 64 + Math.floor(rand() * 18);
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.22)`;
    rCtx.fillRect(x, y, 1, len);

    const bShade = bright ? 148 + Math.floor(rand() * 22) : 112 + Math.floor(rand() * 18);
    bCtx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.24)`;
    bCtx.fillRect(x, y, 1, len);
  }

  // Subtle inset rectangular bullion bevel frame
  aCtx.strokeStyle = 'rgba(240, 245, 255, 0.38)';
  aCtx.lineWidth = 4;
  aCtx.strokeRect(22, 26, width - 44, height - 52);

  // Stamped crisp bullion markings matching Fine Titanium .999 bar
  const drawStamp = (
    ctx: CanvasRenderingContext2D,
    fill: string,
    offsetY = 0
  ) => {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fill;

    ctx.font = '700 56px Georgia, "Times New Roman", serif';
    ctx.fillText('FINE', width * 0.5, height * 0.24 + offsetY);

    ctx.font = '700 62px Georgia, "Times New Roman", serif';
    ctx.fillText('TITANIUM', width * 0.5, height * 0.36 + offsetY);

    ctx.font = '700 60px Georgia, "Times New Roman", serif';
    ctx.fillText('.999', width * 0.5, height * 0.47 + offsetY);

    ctx.font = '700 44px Georgia, "Times New Roman", serif';
    ctx.fillText('NET WT', width * 0.5, height * 0.65 + offsetY);

    ctx.font = '700 52px Georgia, "Times New Roman", serif';
    ctx.fillText('1000 g', width * 0.5, height * 0.75 + offsetY);
    ctx.restore();
  };

  // Crisp bright frosted-white laser/stamp engraving with subtle dark shadow edge
  drawStamp(aCtx, 'rgba(54, 60, 70, 0.42)', 2);
  drawStamp(aCtx, 'rgba(244, 248, 254, 0.92)', 0);
  drawStamp(rCtx, 'rgb(168, 168, 168)', 0);
  drawStamp(bCtx, 'rgb(36, 36, 36)', 0);

  const configure = (canvas: HTMLCanvasElement, isSRGB: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configure(albedoCanvas, true);
  const roughnessMap = configure(roughCanvas, false);
  const bumpMap = configure(bumpCanvas, false);

  return {
    albedoMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export interface BasaltAnvilMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates dark charcoal jeweler's slate/basalt forging slab PBR maps
 * (like the dark stone workbench plate seen in fine atelier benches).
 */
export function createBasaltAnvilMaps(maxAnisotropy: number): BasaltAnvilMaps {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  aCtx.fillStyle = '#1c1d20';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(174, 174, 174)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, size, size);

  let seed = 55109;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Mineral slate mottling & subtle metallic tool scuffs
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 14 + rand() * 58;
    const ry = 8 + rand() * 34;
    const light = rand() > 0.52;
    const g = aCtx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, light ? 'rgba(54, 57, 63, 0.16)' : 'rgba(12, 12, 14, 0.22)');
    g.addColorStop(1, 'rgba(28, 29, 32, 0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - rx, y - ry, rx * 2, ry * 2);

    const rShade = light ? 152 : 196;
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.16)`;
    rCtx.fillRect(x - rx * 0.5, y - ry * 0.5, rx, ry);
  }

  // Fine mineral grain & subtle titanium dust flecks
  for (let i = 0; i < 3600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 2;
    const speck = rand();
    if (speck > 0.96) {
      // Tiny silver titanium filing dust
      aCtx.fillStyle = 'rgba(182, 190, 200, 0.24)';
      rCtx.fillStyle = 'rgba(72, 72, 72, 0.35)';
    } else if (speck > 0.48) {
      aCtx.fillStyle = 'rgba(46, 48, 53, 0.22)';
      rCtx.fillStyle = 'rgba(162, 162, 162, 0.25)';
    } else {
      aCtx.fillStyle = 'rgba(14, 15, 17, 0.28)';
      rCtx.fillStyle = 'rgba(198, 198, 198, 0.25)';
    }
    aCtx.fillRect(x, y, sz, sz);
    rCtx.fillRect(x, y, sz, sz);
    const bVal = speck > 0.5 ? 148 : 104;
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.32)`;
    bCtx.fillRect(x, y, sz, sz);
  }

  const configure = (canvas: HTMLCanvasElement, isSRGB: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configure(albedoCanvas, true);
  const roughnessMap = configure(roughCanvas, false);
  const bumpMap = configure(bumpCanvas, false);

  return {
    albedoMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates a bright, wrap-around Silver-Studio Jewelry Light-Tent PMREM environment
 * specifically engineered so Grade-5 Titanium crystals, stamped .999 titanium bullion,
 * the half-mandrel, and the completed titanium solitaire ring ALWAYS gleam as radiant,
 * authentic SILVER titanium — with ZERO black walls or pitch-black reflection patches!
 */
export function createForgeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xc4ccd8);

  const disposedGeos: THREE.BufferGeometry[] = [];
  const disposedMats: THREE.Material[] = [];

  // Luminous bright silver-mist cyclorama shell (eliminates black reflections on metallic titanium!)
  const roomGeo = new THREE.BoxGeometry(28, 20, 28);
  const roomMat = new THREE.MeshBasicMaterial({
    color: 0xb0bac8,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(roomGeo, roomMat));
  disposedGeos.push(roomGeo);
  disposedMats.push(roomMat);

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    colorHex: number,
    intensity: number
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    disposedGeos.push(geo);
    disposedMats.push(mat);
  };

  // Large bright overhead silver-white silk diffuser dome (gives liquid silver sheen across curved titanium!)
  addPanel(20.0, 9.5, [0.0, 9.2, 1.5], 0xffffff, 2.8);
  // Secondary overhead architectural highlight ribbon
  addPanel(16.0, 3.2, [0.0, 8.6, -5.2], 0xf0f5ff, 2.6);
  // Wrap-around front-left, front-right & front-center white diffusers (keeps front & sides bright silver!)
  addPanel(9.0, 12.5, [-9.6, 2.8, 5.2], 0xf4f8ff, 2.5);
  addPanel(9.0, 12.5, [9.6, 2.6, 5.0], 0xfffaf4, 2.4);
  addPanel(14.0, 6.5, [0.0, 2.0, 10.2], 0xf2f6fc, 2.1);
  // Rear bright silver rim bank (lights up the inner ring shank & prongs cleanly!)
  addPanel(16.0, 8.0, [0.0, 3.8, -10.0], 0xe8eff9, 2.2);
  // Warm champagne-silver workbench bounce floor (bright metallic underside — NEVER pitch black!)
  addPanel(22.0, 22.0, [0, -8.5, 0], 0xa69488, 1.35);
  // Crisp jewelry strobes for sharp crystalline facets & 58-facet diamond fire
  addPanel(1.3, 1.3, [-3.8, 6.8, 6.6], 0xffffff, 6.8);
  addPanel(1.2, 1.2, [4.2, 6.2, 6.4], 0xf2f7ff, 6.4);
  addPanel(1.1, 1.1, [0.0, 8.2, 2.8], 0xffffff, 7.0);
  // Soft cool-slate tonal accent strips (gives sculptural metallic silver contrast WITHOUT ever turning black!)
  addPanel(5.2, 2.8, [-7.2, 0.8, -5.8], 0x626c7c, 1.0);
  addPanel(5.2, 2.8, [7.2, 0.8, -5.8], 0x626c7c, 1.0);

  const renderTarget = pmremGenerator.fromScene(envScene, 0.025);
  const envTex = renderTarget.texture;

  disposedGeos.forEach((g) => g.dispose());
  disposedMats.forEach((m) => m.dispose());
  pmremGenerator.dispose();

  return envTex;
}

export interface SteelMandrelMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates high-resolution machined stainless-steel / aluminum JewelTech-style
 * UPPER-HALF Ring Sizing Mandrel PBR maps featuring:
 * - Fine circumferential lathe-turning sheen
 * - Precision circumferential sizing groove lines
 * - Recessed matte-silver dual-scale measurement strip facing the camera with
 *   dark charcoal "No. 1..18" and ruby-red "U 41..58" markings (Size 9 | 49 aligned at wrap station!)
 */
export function createSteelMandrelMaps(maxAnisotropy: number): SteelMandrelMaps {
  const width = 4096; // High-res along chrome US mandrel axial length (u = 0 rounded tip -> u = 1 end cap)
  const height = 1024; // Around circumference (v = 0..1; camera-facing front is y ≈ 0.50 * height)

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Mirror-polished bright chrome silver base matching uploaded Chrome Ring Sizing Mandrel
  aCtx.fillStyle = '#edf1f7';
  aCtx.fillRect(0, 0, width, height);

  // Sleek mirror-chrome roughness (~0.10 -> 26/255)
  rCtx.fillStyle = 'rgb(26, 26, 26)';
  rCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, width, height);

  let seed = 94811;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Layer 1: Ultra-fine machined chrome lathe micro-polish lines
  for (let x = 0; x < width; x += 2) {
    const delta = (rand() - 0.5) * 8;
    const shade = Math.round(236 + delta);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 1}, ${Math.min(255, shade + 3)}, 0.22)`;
    aCtx.fillRect(x, 0, 2, height);

    const rShade = Math.round(22 + rand() * 14);
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.35)`;
    rCtx.fillRect(x, 0, 2, height);

    const bShade = Math.round(122 + rand() * 12);
    bCtx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.35)`;
    bCtx.fillRect(x, 0, 2, height);
  }

  // Layer 2: Subtle mirror-chrome circumferential specular streaks
  for (let i = 0; i < 3200; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 50 + rand() * 260;
    const w = rand() > 0.75 ? 1.8 : 0.9;
    const bright = rand() > 0.45;

    const aShade = bright ? 246 + Math.floor(rand() * 9) : 202 + Math.floor(rand() * 18);
    aCtx.fillStyle = `rgba(${aShade}, ${aShade + 1}, ${Math.min(255, aShade + 2)}, ${0.06 + rand() * 0.10})`;
    aCtx.fillRect(x, y, w, len);
    if (y + len > height) aCtx.fillRect(x, 0, w, y + len - height);
  }

  // Layer 3: Exact Brushed Stainless-Steel US Ring Sizing Scale (0..13, US)
  // matching the uploaded Stainless Steel Ring Mandrel Gallery 1:1!
  // Geometry spans x = -0.64 (tip 0) to +1.24 (cap), totalLen = 1.88:
  // - Brushed stainless sizing cone: u = 0.000..0.723 (x = -0.64..+0.72) -> 72.3% of length
  // - Size 0 at u = 0.050, Size 6 at u = 0.340 (x = 0.0 wrap station), Size 13 at u = 0.678, US at u = 0.706
  // - Contoured mirror-chrome handle: u = 0.723..0.986 (x = +0.72..+1.21) -> 26.3% of length
  // - Emerald green + yellow end cap: u = 0.986..1.000
  const frontY = height * 0.478; // Directly aligned to elevated camera sightline!
  const startU = 0.050;
  const stepU = 0.0483;
  const handleStartPx = Math.round(width * 0.723);

  // Brushed satin stainless steel finish on numbered cone vs ultra-glossy mirror chrome on handle
  aCtx.fillStyle = '#dfe4ec';
  aCtx.fillRect(0, 0, handleStartPx, height);
  rCtx.fillStyle = 'rgb(62, 62, 62)';
  rCtx.fillRect(0, 0, handleStartPx, height);

  // Fine circumferential satin brushing exclusively across the numbered stainless steel cone
  for (let x = 0; x < handleStartPx; x += 2) {
    const shade = Math.round(218 + (rand() - 0.5) * 18);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${Math.min(255, shade + 5)}, 0.32)`;
    aCtx.fillRect(x, 0, 2, height);
    const rVal = Math.round(52 + rand() * 26);
    rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.45)`;
    rCtx.fillRect(x, 0, 2, height);
    const bVal = Math.round(118 + rand() * 20);
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.45)`;
    bCtx.fillRect(x, 0, 2, height);
  }

  // Mirror-polished chrome handle region (u >= 0.723)
  aCtx.fillStyle = '#f2f5fa';
  aCtx.fillRect(handleStartPx, 0, width - handleStartPx, height);
  rCtx.fillStyle = 'rgb(10, 10, 10)';
  rCtx.fillRect(handleStartPx, 0, width - handleStartPx, height);
  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(handleStartPx, 0, width - handleStartPx, height);

  // Sharp machined step groove separating brushed stainless cone from mirror-chrome handle shoulder
  aCtx.fillStyle = 'rgba(34, 38, 44, 0.90)';
  aCtx.fillRect(handleStartPx - 4, 0, 5, height);
  aCtx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  aCtx.fillRect(handleStartPx + 1, 0, 4, height);
  bCtx.fillStyle = 'rgb(20, 20, 20)';
  bCtx.fillRect(handleStartPx - 4, 0, 5, height);
  bCtx.fillStyle = 'rgb(240, 240, 240)';
  bCtx.fillRect(handleStartPx + 1, 0, 4, height);

  const drawEngravedMark = (
    ctx: CanvasRenderingContext2D,
    text: string,
    cx: number,
    cy: number,
    fill: string,
    fontPx: number
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `700 ${fontPx}px "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fill;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  for (let sizeNum = 0; sizeNum <= 13; sizeNum++) {
    const gx = Math.round((startU + sizeNum * stepU) * width);

    // Crisp deep machined circumferential whole-size groove ring around the stainless cone
    aCtx.fillStyle = 'rgba(42, 46, 54, 0.86)';
    aCtx.fillRect(gx - 3, 0, 5, height);
    aCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    aCtx.fillRect(gx + 2, 0, 3, height);

    rCtx.fillStyle = 'rgb(156, 156, 156)';
    rCtx.fillRect(gx - 3, 0, 5, height);

    bCtx.fillStyle = 'rgb(28, 28, 28)';
    bCtx.fillRect(gx - 3, 0, 5, height);
    bCtx.fillStyle = 'rgb(230, 230, 230)';
    bCtx.fillRect(gx + 2, 0, 3, height);

    // Delicate machined half-size circumferential groove halfway between whole numbers
    if (sizeNum < 13) {
      const halfGx = Math.round(gx + stepU * width * 0.5);
      aCtx.fillStyle = 'rgba(78, 84, 94, 0.58)';
      aCtx.fillRect(halfGx - 1, 0, 3, height);
      aCtx.fillStyle = 'rgba(250, 252, 255, 0.72)';
      aCtx.fillRect(halfGx + 2, 0, 2, height);
      bCtx.fillStyle = 'rgb(74, 74, 74)';
      bCtx.fillRect(halfGx - 1, 0, 3, height);
    }

    // Bold, razor-sharp jet-black engraved US numeral sitting cleanly beside each whole-size ring
    const labelX = gx + stepU * width * 0.28;
    const numeralPx = sizeNum >= 10 ? 78 : 88;
    drawEngravedMark(aCtx, String(sizeNum), labelX, frontY, 'rgba(10, 12, 16, 0.98)', numeralPx);
    drawEngravedMark(rCtx, String(sizeNum), labelX, frontY, 'rgb(205, 205, 205)', numeralPx);
    drawEngravedMark(bCtx, String(sizeNum), labelX, frontY, 'rgb(22, 22, 22)', numeralPx);
  }

  // Bold engraved "US" hallmark directly below Size 13 above the contoured mirror-chrome shoulder
  const usX = Math.round((startU + 13.56 * stepU) * width);
  drawEngravedMark(aCtx, 'US', usX, frontY, 'rgba(10, 12, 16, 0.98)', 74);
  drawEngravedMark(rCtx, 'US', usX, frontY, 'rgb(205, 205, 205)', 74);
  drawEngravedMark(bCtx, 'US', usX, frontY, 'rgb(22, 22, 22)', 74);

  // Signature emerald-green ring & bright yellow center end cap (u >= 0.986) matching uploaded photo
  const capStartX = Math.round(width * 0.986);
  aCtx.fillStyle = '#0a8f41';
  aCtx.fillRect(capStartX, 0, width - capStartX, height);
  rCtx.fillStyle = 'rgb(74, 74, 74)';
  rCtx.fillRect(capStartX, 0, width - capStartX, height);
  const innerCapX = Math.round(width * 0.993);
  aCtx.fillStyle = '#f5dc14';
  aCtx.fillRect(innerCapX, 0, width - innerCapX, height);

  const configure = (canvas: HTMLCanvasElement, isSRGB: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configure(albedoCanvas, true);
  const roughnessMap = configure(roughCanvas, false);
  const bumpMap = configure(bumpCanvas, false);

  return {
    albedoMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

