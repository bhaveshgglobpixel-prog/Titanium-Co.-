import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ScrollExperienceState } from '../types/experience';
import {
  createBrushedTitaniumMaps,
  createLuxuryJewelryEnvironment,
} from '../three/proceduralTextures';
import { createTitaniumRing, TitaniumRingAsset } from '../three/createTitaniumRing';
import {
  HERO_DEFAULT_METAL_HEX,
  HERO_DEFAULT_METALNESS,
  HERO_DEFAULT_ROUGHNESS,
  HeroModelRingAsset,
  loadHeroModelRing,
} from '../three/createHeroModelRing';
import { createRealModelHand } from '../three/createRealModelHand';
import { ChoreographySample, evaluateChoreography } from '../three/cameraChoreography';
import { getTitaniumFinish } from '../data/titaniumFinishes';
import { getBrandTheme } from '../data/themes';

interface RingCanvasProps {
  scrollStateRef: React.MutableRefObject<ScrollExperienceState>;
  onWebGLUnavailable: () => void;
  onIntroComplete?: () => void;
}

function detectSoftwareWebGL(): { available: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      return { available: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { available: true, isSoftwareGl };
  } catch {
    return { available: false, isSoftwareGl: true };
  }
}

/**
 * Generates a soft circular luminous mote texture for ultra-delicate studio dust
 * drifting upward as the visitor scrolls downward through the luxury chamber.
 */
function createLightMoteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.0, 'rgba(255, 252, 248, 0.95)');
  g.addColorStop(0.35, 'rgba(248, 236, 240, 0.42)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const RingCanvas: React.FC<RingCanvasProps> = ({
  scrollStateRef,
  onWebGLUnavailable,
  onIntroComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dragHintRef = useRef<HTMLDivElement | null>(null);
  const loadingHintRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef({ onWebGLUnavailable, onIntroComplete });
  callbacksRef.current = { onWebGLUnavailable, onIntroComplete };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { available, isSoftwareGl } = detectSoftwareWebGL();
    if (!available) {
      callbacksRef.current.onWebGLUnavailable();
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      callbacksRef.current.onWebGLUnavailable();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.42;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    // Background pass scene (shares exact camera): light motes + real photographed model hand at Z = 0
    const bgScene = new THREE.Scene();

    // Foreground 3D scene: depth finger occluder (renderOrder 1) -> 3D titanium solitaire ring (renderOrder 2)
    const initialTheme = getBrandTheme(scrollStateRef.current.brandTheme);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(initialTheme.hexNum, 0.042);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(container.clientHeight || window.innerHeight, 1);
    const camera = new THREE.PerspectiveCamera(34, aspect, 0.05, 45);
    camera.position.set(0, 0.2, 5.1);

    // Bespoke luxury jewellery darkroom PMREM environment
    const envTexture = createLuxuryJewelryEnvironment(renderer);
    scene.environment = envTexture;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // 1. Hero Ring Slot (loads real GLB once; falls back to procedural ring ONLY if loading fails)
    let titaniumMaps: ReturnType<typeof createBrushedTitaniumMaps> | null = null;
    let heroModel: HeroModelRingAsset | null = null;
    let fallbackRing: TitaniumRingAsset | null = null;
    let ringReady = false;
    let modelFade = 0;

    // 2. Real Human Model Hand in bgScene (Pass 1) + Pixel-Exact Alpha-Masked Hand Depth Occluder in scene (Pass 2)
    const realHandAsset = createRealModelHand(maxAniso);
    realHandAsset.group.visible = false;
    bgScene.add(realHandAsset.group);
    scene.add(realHandAsset.handDepthOccluder);
    scene.add(realHandAsset.seatHaloMesh);

    // 3. Delicate Atmospheric Studio Light Motes (drift UPWARD as visitor scrolls DOWNWARD)
    const moteCount = 64;
    const moteBasePositions = new Float32Array(moteCount * 3);
    const motePositions = new Float32Array(moteCount * 3);
    let seed = 13579;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < moteCount; i++) {
      const x = (rand() - 0.5) * 6.8;
      const y = (rand() - 0.5) * 9.0;
      const z = -1.2 - rand() * 3.6;
      moteBasePositions[i * 3] = x;
      moteBasePositions[i * 3 + 1] = y;
      moteBasePositions[i * 3 + 2] = z;
      motePositions[i * 3] = x;
      motePositions[i * 3 + 1] = y;
      motePositions[i * 3 + 2] = z;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteTex = createLightMoteTexture();
    const moteMat = new THREE.PointsMaterial({
      map: moteTex,
      color: 0xfff5f0,
      size: 0.048,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motePoints = new THREE.Points(moteGeo, moteMat);
    motePoints.frustumCulled = false;
    motePoints.renderOrder = -1;
    bgScene.add(motePoints);

    // 4. Balanced Luminous Luxury Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf2edf6, initialTheme.bounceHexNum, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf6, 2.7);
    keyLight.position.set(3.2, 4.8, 4.4);
    scene.add(keyLight);

    // Sweeping specular spotlight for live diamond scintillation & titanium luster
    const sweepLight = new THREE.SpotLight(0xf6f8fc, 4.2, 18, Math.PI / 4.0, 0.72, 1.3);
    sweepLight.position.set(-3.6, 2.8, 3.6);
    sweepLight.target.position.set(0.0, 0.0, 0.0);
    scene.add(sweepLight);
    scene.add(sweepLight.target);

    // Crisp rim light separating titanium silhouette cleanly from background
    const rimLight = new THREE.DirectionalLight(0xf5f8ff, 2.25);
    rimLight.position.set(-4.2, 2.8, -3.8);
    scene.add(rimLight);

    // Warm human-skin bounce light beneath cathedral arches so polished titanium reflects real skin tone!
    const skinBounceLight = new THREE.PointLight(0xe6aa8e, 0, 3.6, 2);
    skinBounceLight.position.set(0, 0, 0);
    scene.add(skinBounceLight);

    // Subtle lower studio bounce
    const underBounce = new THREE.PointLight(initialTheme.underBounceHexNum, 1.05, 10, 2);
    underBounce.position.set(0.2, -2.2, 1.8);
    scene.add(underBounce);

    // Hardware GPU elongated studio softbox panels
    const rectLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();

      const topStrip = new THREE.RectAreaLight(0xffffff, 2.35, 5.6, 1.2);
      topStrip.position.set(0.4, 3.8, 2.6);
      topStrip.lookAt(0.0, 0, 0);
      scene.add(topStrip);
      rectLights.push(topStrip);

      const sideStrip = new THREE.RectAreaLight(0xf5f8ff, 1.85, 1.1, 4.8);
      sideStrip.position.set(-4.2, 0.8, 2.8);
      sideStrip.lookAt(0.0, 0, 0);
      scene.add(sideStrip);
      rectLights.push(sideStrip);
    }

    if (!isSoftwareGl) {
      renderer.compile(bgScene, camera);
      renderer.compile(scene, camera);
    }

    // Pre-allocated zero-GC animation sample
    const sample: ChoreographySample = {
      cameraPos: new THREE.Vector3(),
      cameraLookAt: new THREE.Vector3(),
      cameraFov: 34,
      ringPos: new THREE.Vector3(),
      ringQuat: new THREE.Quaternion(),
      ringScale: 0.72,
      hand: {
        visible: false,
        opacity: 0,
        position: new THREE.Vector3(),
        scale: 1.0,
        rotationZ: 0,
        fingerFlexWeight: 0,
        occluderVisible: false,
        seatHaloVisible: false,
        seatHaloPosition: new THREE.Vector3(),
        seatHaloOpacity: 0,
        seatHaloScale: 1,
        seatGlow: 0,
      },
      sweepLightPos: new THREE.Vector3(),
      sweepLightIntensity: 4.0,
      keyLightPos: new THREE.Vector3(3.2, 4.8, 4.4),
      skinBounceIntensity: 0,
      contactShadowOpacity: 0,
      galleryShadowOpacity: 0,
      exposure: 1.1,
      floorOpacity: 0.42,
      particleScrollY: 0,
      canvasOpacity: 1,
    };

    const diamondLightDir = new THREE.Vector3();
    const targetMetalColor = new THREE.Color();
    const targetGalleryColor = new THREE.Color();
    const orbitEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    const orbitQuat = new THREE.Quaternion();
    let dampedPointerX = 0;
    let dampedPointerY = 0;
    let heroIdleSpin = 0;
    let isDragging = false;
    let lastDragX = 0;
    let lastDragY = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let velYaw = 0;
    let velPitch = 0;
    let lastDragTime = -10;
    let hasDragged = false;
    let lastTimestamp = performance.now();
    let elapsedTime = 0;
    let introDoneNotified = false;
    let contextLost = false;
    let disposed = false;
    let isHeroOffScreen = false;
    let frameId = 0;

    const updateOffScreenFlag = () => {
      const parentEl = container.parentElement;
      const parentHidden = parentEl
        ? parentEl.style.visibility === 'hidden' ||
          getComputedStyle(parentEl).visibility === 'hidden'
        : false;
      isHeroOffScreen = document.hidden || parentHidden;
    };
    updateOffScreenFlag();

    const visibilityObserver = new MutationObserver(updateOffScreenFlag);
    if (container.parentElement) {
      visibilityObserver.observe(container.parentElement, {
        attributes: true,
        attributeFilter: ['style'],
      });
    }
    document.addEventListener('visibilitychange', updateOffScreenFlag);

    // Show subtle loading indicator while LR-3-compressed.glb loads
    if (loadingHintRef.current) {
      loadingHintRef.current.style.opacity = '1';
    }

    loadHeroModelRing()
      .then((asset) => {
        if (disposed) {
          asset.dispose();
          return;
        }
        heroModel = asset;
        modelFade = 0;
        asset.setFadeOpacity(0);
        scene.add(asset.group);
        ringReady = true;
        if (loadingHintRef.current) {
          loadingHintRef.current.style.opacity = '0';
        }
      })
      .catch((error) => {
        console.error(
          'Failed to load hero 3D ring model (LR-3-compressed.glb); showing fallback ring.',
          error
        );
        if (disposed) return;
        titaniumMaps = createBrushedTitaniumMaps(maxAniso);
        const fb = createTitaniumRing(titaniumMaps);
        fb.materials.polishedMetal.bumpMap = titaniumMaps.bumpMap;
        fb.materials.polishedMetal.bumpScale = 0.0012;
        fb.materials.diamondShader.uniforms.uTintColor.value.setHex(0x0b4d2e);
        fb.materials.diamondShader.uniforms.uTintStrength.value = 1.0;
        scene.add(fb.group);
        fallbackRing = fb;
        ringReady = true;
        if (loadingHintRef.current) {
          loadingHintRef.current.style.opacity = '0';
        }
      });

    const handleDragStart = (e: PointerEvent) => {
      if (scrollStateRef.current.currentProgress >= 0.455) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      hasDragged = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      velYaw = 0;
      velPitch = 0;
      lastDragTime = elapsedTime;
      container.classList.add('cursor-grabbing');
    };

    const handleDragMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      const dYaw = dx * 0.0095;
      const dPitch = dy * 0.007;
      dragYaw += dYaw;
      dragPitch = THREE.MathUtils.clamp(dragPitch + dPitch, -0.85, 0.85);
      velYaw = dYaw;
      velPitch = dPitch;
      lastDragTime = elapsedTime;
    };

    const handleDragEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      container.classList.remove('cursor-grabbing');
    };

    container.addEventListener('pointerdown', handleDragStart);
    window.addEventListener('pointermove', handleDragMove, { passive: true });
    window.addEventListener('pointerup', handleDragEnd);
    window.addEventListener('pointercancel', handleDragEnd);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(container.clientHeight || window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Software WebGL fence-based pacing
    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastTimestamp) / 1000, 0.08);
      lastTimestamp = now;
      elapsedTime += dt;

      const state = scrollStateRef.current;

      if (state.introProgress < 1) {
        const speed = state.targetProgress > 0.015 ? 1.8 : 0.45;
        state.introProgress = Math.min(1, state.introProgress + dt * speed);
        if (state.introProgress >= 1 && !introDoneNotified) {
          introDoneNotified = true;
          callbacksRef.current.onIntroComplete?.();
        }
      }

      // Silky frame-rate-independent damping for scroll & cursor parallax
      state.currentProgress = THREE.MathUtils.damp(
        state.currentProgress,
        state.targetProgress,
        11.0,
        dt
      );
      dampedPointerX = THREE.MathUtils.damp(dampedPointerX, state.pointerX, 4.5, dt);
      dampedPointerY = THREE.MathUtils.damp(dampedPointerY, state.pointerY, 4.5, dt);

      // Gentle, dignified slow turntable rotation ONLY while resting at top of Hero (paused while/after dragging)
      if (state.currentProgress < 0.015 && !isDragging && elapsedTime - lastDragTime > 3.0) {
        heroIdleSpin = (heroIdleSpin + dt * 0.22) % (Math.PI * 2);
      }

      // Smooth inertial glide after dragging the 3D ring
      if (!isDragging) {
        dragYaw += velYaw;
        dragPitch = THREE.MathUtils.clamp(dragPitch + velPitch, -0.85, 0.85);
        const inertiaDamp = Math.exp(-4.8 * dt);
        velYaw *= inertiaDamp;
        velPitch *= inertiaDamp;
        if (Math.abs(velYaw) < 0.0001) velYaw = 0;
        if (Math.abs(velPitch) < 0.0001) velPitch = 0;
      }

      evaluateChoreography(
        state.currentProgress,
        state.introProgress,
        state.viewportMode,
        camera.aspect,
        dampedPointerX,
        dampedPointerY,
        elapsedTime,
        heroIdleSpin,
        sample
      );

      const nextOpacity = sample.canvasOpacity;
      container.style.opacity = nextOpacity.toFixed(4);

      if (dragHintRef.current) {
        const showHint =
          ringReady &&
          !hasDragged &&
          state.introProgress > 0.72 &&
          state.currentProgress < 0.065;
        dragHintRef.current.style.opacity = showHint ? '1' : '0';
      }

      if (!contextLost && !isHeroOffScreen && nextOpacity > 0.004) {
        camera.position.copy(sample.cameraPos);
        camera.lookAt(sample.cameraLookAt);
        if (Math.abs(camera.fov - sample.cameraFov) > 0.01) {
          camera.fov = sample.cameraFov;
          camera.updateProjectionMatrix();
        }

        // Smooth fade-in once the real GLB ring finishes loading
        if (heroModel && modelFade < 1) {
          modelFade = Math.min(1, modelFade + dt * 1.85);
          heroModel.setFadeOpacity(modelFade);
        }

        // Blend interactive 360° user orbit cleanly back to choreographed alignment before the hand rises
        const dragWeight = 1 - THREE.MathUtils.smoothstep(state.currentProgress, 0.34, 0.45);
        orbitEuler.set(dragPitch * dragWeight, dragYaw * dragWeight, 0, 'YXZ');
        orbitQuat.setFromEuler(orbitEuler);

        // Compute mobile width constraint so the full ring (including side wings) stays inside mobile screen width
        let effectiveScale = sample.ringScale;
        if (state.viewportMode === 'mobile' && state.currentProgress < 0.33 && heroModel) {
          const dist = Math.max(camera.position.distanceTo(sample.ringPos), 0.5);
          const visHeight = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
          const visWidth = visHeight * camera.aspect;
          const maxScaleForWidth = (visWidth * 0.74) / Math.max(heroModel.localWidth, 0.1);
          effectiveScale = Math.min(effectiveScale, maxScaleForWidth);
        }

        // Update active ring wrapper group (real GLB model, or fallback ring strictly if GLB failed)
        if (heroModel) {
          heroModel.group.position.copy(sample.ringPos);
          heroModel.group.quaternion.copy(orbitQuat).multiply(sample.ringQuat);
          heroModel.group.scale.setScalar(effectiveScale);
          heroModel.materials.contactShadow.opacity = sample.contactShadowOpacity;
          heroModel.materials.galleryShadow.opacity = sample.galleryShadowOpacity;
        } else if (fallbackRing) {
          fallbackRing.group.position.copy(sample.ringPos);
          fallbackRing.group.quaternion.copy(orbitQuat).multiply(sample.ringQuat);
          fallbackRing.group.scale.setScalar(effectiveScale);
          fallbackRing.materials.contactShadow.opacity = sample.contactShadowOpacity;
          fallbackRing.materials.galleryShadow.opacity = sample.galleryShadowOpacity;
        }

        // Update Real Photographed Model Hand Plane (renderOrder = 0) & Pixel-Exact Alpha Depth Occluder (renderOrder = 1)
        const h = sample.hand;
        realHandAsset.group.visible = h.visible;
        if (h.visible) {
          realHandAsset.group.position.copy(h.position);
          realHandAsset.group.scale.setScalar(h.scale);
          realHandAsset.group.rotation.z = h.rotationZ;
          realHandAsset.materials.handShader.uniforms.uOpacity.value = h.opacity;
          realHandAsset.materials.handShader.uniforms.uSeatGlow.value = h.seatGlow;
          realHandAsset.materials.handShader.uniforms.uTime.value = elapsedTime;
          realHandAsset.materials.handShader.uniforms.uFlexWeight.value = h.fingerFlexWeight;
        }

        const showDepthOccluder = h.visible && h.occluderVisible;
        realHandAsset.handDepthOccluder.visible = showDepthOccluder;
        if (showDepthOccluder) {
          realHandAsset.handDepthOccluder.position.set(h.position.x, h.position.y, -0.004);
          realHandAsset.handDepthOccluder.scale.setScalar(h.scale);
          realHandAsset.handDepthOccluder.rotation.z = h.rotationZ;
          realHandAsset.materials.depthOccluderShader.uniforms.uTime.value = elapsedTime;
          realHandAsset.materials.depthOccluderShader.uniforms.uFlexWeight.value = h.fingerFlexWeight;
        }

        realHandAsset.seatHaloMesh.visible = h.seatHaloVisible;
        if (h.seatHaloVisible) {
          realHandAsset.seatHaloMesh.position.copy(h.seatHaloPosition);
          realHandAsset.seatHaloMesh.scale.setScalar(h.seatHaloScale);
          realHandAsset.materials.seatHalo.opacity = h.seatHaloOpacity;
        }

        // Update upward-drifting atmospheric studio light motes (scroll-linked upward parallax!)
        const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const spanY = 9.0;
        const halfSpanY = spanY * 0.5;
        for (let i = 0; i < moteCount; i++) {
          const baseIdx = i * 3;
          const bx = moteBasePositions[baseIdx];
          const by = moteBasePositions[baseIdx + 1];
          const bz = moteBasePositions[baseIdx + 2];

          const rawY = by + sample.particleScrollY + elapsedTime * 0.06;
          const wrappedY = ((((rawY + halfSpanY) % spanY) + spanY) % spanY) - halfSpanY;
          arr[baseIdx] = bx + Math.sin(elapsedTime * 0.4 + i) * 0.04;
          arr[baseIdx + 1] = wrappedY;
          arr[baseIdx + 2] = bz;
        }
        posAttr.needsUpdate = true;

        // Update studio lighting & warm real-skin bounce light beneath the crown
        keyLight.position.copy(sample.keyLightPos);
        sweepLight.position.copy(sample.sweepLightPos);
        if (dragWeight > 0.05) {
          sweepLight.position.x += Math.sin(dragYaw * dragWeight) * 1.45;
          sweepLight.position.y += Math.sin(dragPitch * dragWeight) * 0.65;
        }
        sweepLight.intensity = sample.sweepLightIntensity;
        sweepLight.target.position.copy(sample.ringPos);
        sweepLight.target.updateMatrixWorld();

        skinBounceLight.position.set(
          sample.ringPos.x,
          sample.ringPos.y - 0.06,
          sample.ringPos.z - 0.14
        );
        skinBounceLight.intensity = sample.skinBounceIntensity;

        // Live interactive Titanium Finish Color update on the active ring surface
        const activeFinish = getTitaniumFinish(state.selectedFinish);
        const colorStep = 1 - Math.exp(-8.5 * dt);

        if (heroModel) {
          const isDefaultNatural = state.selectedFinish === 'natural';
          targetMetalColor.setHex(
            isDefaultNatural ? HERO_DEFAULT_METAL_HEX : activeFinish.metalHex
          );
          heroModel.materials.metal.color.lerp(targetMetalColor, colorStep);
          heroModel.materials.metal.roughness = THREE.MathUtils.damp(
            heroModel.materials.metal.roughness,
            isDefaultNatural ? HERO_DEFAULT_ROUGHNESS : activeFinish.roughness,
            8.5,
            dt
          );
          heroModel.materials.metal.metalness = THREE.MathUtils.damp(
            heroModel.materials.metal.metalness,
            isDefaultNatural ? HERO_DEFAULT_METALNESS : activeFinish.metalness,
            8.5,
            dt
          );
          heroModel.materials.metal.envMapIntensity = THREE.MathUtils.damp(
            heroModel.materials.metal.envMapIntensity,
            isDefaultNatural ? 1.15 : activeFinish.envMapIntensity * 0.72,
            8.5,
            dt
          );
        } else if (fallbackRing) {
          targetMetalColor.setHex(activeFinish.metalHex);
          targetGalleryColor.setHex(activeFinish.galleryHex);

          fallbackRing.materials.polishedMetal.color.lerp(targetMetalColor, colorStep);
          fallbackRing.materials.polishedMetal.roughness = THREE.MathUtils.damp(
            fallbackRing.materials.polishedMetal.roughness,
            activeFinish.roughness,
            8.5,
            dt
          );
          fallbackRing.materials.polishedMetal.metalness = THREE.MathUtils.damp(
            fallbackRing.materials.polishedMetal.metalness,
            activeFinish.metalness,
            8.5,
            dt
          );
          fallbackRing.materials.polishedMetal.clearcoat = THREE.MathUtils.damp(
            fallbackRing.materials.polishedMetal.clearcoat,
            activeFinish.clearcoat,
            8.5,
            dt
          );
          fallbackRing.materials.polishedMetal.anisotropy = THREE.MathUtils.damp(
            fallbackRing.materials.polishedMetal.anisotropy,
            activeFinish.anisotropy,
            8.5,
            dt
          );
          fallbackRing.materials.polishedMetal.envMapIntensity = THREE.MathUtils.damp(
            fallbackRing.materials.polishedMetal.envMapIntensity,
            activeFinish.envMapIntensity,
            8.5,
            dt
          );
          if (fallbackRing.materials.polishedMetal.bumpMap) {
            fallbackRing.materials.polishedMetal.bumpScale = THREE.MathUtils.damp(
              fallbackRing.materials.polishedMetal.bumpScale,
              activeFinish.anisotropy * 0.005,
              8.5,
              dt
            );
          }
          fallbackRing.materials.galleryAccent.color.lerp(targetGalleryColor, colorStep);
          fallbackRing.materials.galleryAccent.roughness = THREE.MathUtils.damp(
            fallbackRing.materials.galleryAccent.roughness,
            Math.min(0.45, activeFinish.roughness + 0.055),
            8.5,
            dt
          );
          fallbackRing.materials.galleryAccent.metalness = THREE.MathUtils.damp(
            fallbackRing.materials.galleryAccent.metalness,
            activeFinish.metalness,
            8.5,
            dt
          );
        }

        // Keep Hero 3D scene fog & studio under-bounce matched to active brand theme
        const activeTheme = getBrandTheme(state.brandTheme);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(activeTheme.hexNum);
        }
        hemiLight.groundColor.setHex(activeTheme.bounceHexNum);
        underBounce.color.setHex(activeTheme.underBounceHexNum);

        // Live Emerald Gemstone scintillation
        diamondLightDir.copy(sample.sweepLightPos).sub(sample.ringPos).normalize();
        if (heroModel) {
          for (let i = 0; i < heroModel.materials.stoneShaders.length; i++) {
            const sh = heroModel.materials.stoneShaders[i];
            sh.uniforms.uTime.value = elapsedTime;
            sh.uniforms.uLightDir.value.copy(diamondLightDir);
          }
        } else if (fallbackRing) {
          fallbackRing.materials.diamondShader.uniforms.uTime.value = elapsedTime;
          fallbackRing.materials.diamondShader.uniforms.uLightDir.value.copy(diamondLightDir);
        }

        renderer.toneMappingExposure = sample.exposure;
        renderer.clear();
        renderer.render(bgScene, camera);
        renderer.clearDepth();
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', updateOffScreenFlag);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointerdown', handleDragStart);
      window.removeEventListener('pointermove', handleDragMove);
      window.removeEventListener('pointerup', handleDragEnd);
      window.removeEventListener('pointercancel', handleDragEnd);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      heroModel?.dispose();
      fallbackRing?.dispose();
      titaniumMaps?.dispose();
      realHandAsset.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      moteTex.dispose();
      envTexture.dispose();
      rectLights.forEach((l) => scene.remove(l));

      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [scrollStateRef]);

  return (
    <div
      ref={mountRef}
      style={{ touchAction: 'pan-y' }}
      className="absolute inset-0 z-15 w-full h-full pointer-events-auto cursor-grab select-none will-change-[opacity]"
      aria-hidden="true"
    >
      <div
        ref={loadingHintRef}
        className="pointer-events-none absolute top-1/2 left-1/2 md:left-[68%] -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-3 text-[10px] font-sans-luxury font-light tracking-[0.26em] uppercase text-white/65 opacity-0 transition-opacity duration-300 whitespace-nowrap"
      >
        <span
          className="w-6 h-6 rounded-full border border-white/25 border-t-white/85 animate-spin"
          aria-hidden="true"
        />
        <span>Loading 3D ring</span>
      </div>
      <div
        ref={dragHintRef}
        className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 text-[10px] font-sans-luxury font-light tracking-[0.26em] uppercase text-white/50 opacity-0 transition-opacity duration-500 whitespace-nowrap"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a9 9 0 1 0 9 9" />
          <path d="M17 3h4v4" />
        </svg>
        <span>Drag to rotate · 360°</span>
      </div>
    </div>
  );
};
