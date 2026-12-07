import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ScrollExperienceState } from '../types/experience';
import {
  createBrushedTitaniumMaps,
  createLuxuryJewelryEnvironment,
} from '../three/proceduralTextures';
import { createTitaniumRing } from '../three/createTitaniumRing';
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
    const scene = new THREE.Scene();
    const initialBrandTheme = getBrandTheme(scrollStateRef.current.brandTheme);
    scene.fog = new THREE.FogExp2(initialBrandTheme.hexNum, 0.042);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(container.clientHeight || window.innerHeight, 1);
    const camera = new THREE.PerspectiveCamera(34, aspect, 0.05, 45);
    camera.position.set(0, 0.2, 5.1);

    // Bespoke luxury jewellery darkroom PMREM environment
    const envTexture = createLuxuryJewelryEnvironment(renderer);
    scene.environment = envTexture;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // 1. Multi-Part Cathedral 4-Prong Solitaire Titanium Ring (renderOrder = 2)
    const titaniumMaps = createBrushedTitaniumMaps(maxAniso);
    const ringAsset = createTitaniumRing(titaniumMaps);
    ringAsset.materials.polishedMetal.bumpMap = titaniumMaps.bumpMap;
    ringAsset.materials.polishedMetal.bumpScale = 0.0012;
    scene.add(ringAsset.group);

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
    const hemiLight = new THREE.HemisphereLight(0xf2edf6, initialBrandTheme.bounceHexNum, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf6, 2.35);
    keyLight.position.set(3.2, 4.8, 4.4);
    scene.add(keyLight);

    // Sweeping specular spotlight for live diamond scintillation & titanium luster
    const sweepLight = new THREE.SpotLight(0xf6f8fc, 3.8, 18, Math.PI / 4.0, 0.72, 1.3);
    sweepLight.position.set(-3.6, 2.8, 3.6);
    sweepLight.target.position.set(0.0, 0.0, 0.0);
    scene.add(sweepLight);
    scene.add(sweepLight.target);

    // Crisp rim light separating titanium silhouette cleanly from deep burgundy background
    const rimLight = new THREE.DirectionalLight(0xf5f8ff, 1.85);
    rimLight.position.set(-4.2, 2.8, -3.8);
    scene.add(rimLight);

    // Warm human-skin bounce light beneath cathedral arches so polished titanium reflects real skin tone!
    const skinBounceLight = new THREE.PointLight(0xe6aa8e, 0, 3.6, 2);
    skinBounceLight.position.set(0, 0, 0);
    scene.add(skinBounceLight);

    // Subtle lower studio bounce
    const underBounce = new THREE.PointLight(initialBrandTheme.underBounceHexNum, 1.05, 10, 2);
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
    let dampedPointerX = 0;
    let dampedPointerY = 0;
    let heroIdleSpin = 0;
    let lastTimestamp = performance.now();
    let elapsedTime = 0;
    let introDoneNotified = false;
    let contextLost = false;
    let disposed = false;
    let frameId = 0;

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
        7.8,
        dt
      );
      dampedPointerX = THREE.MathUtils.damp(dampedPointerX, state.pointerX, 4.5, dt);
      dampedPointerY = THREE.MathUtils.damp(dampedPointerY, state.pointerY, 4.5, dt);

      // Gentle, dignified slow turntable rotation ONLY while resting at top of Hero
      if (state.currentProgress < 0.015) {
        heroIdleSpin = (heroIdleSpin + dt * 0.22) % (Math.PI * 2);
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

      if (!contextLost && nextOpacity > 0.004) {
        camera.position.copy(sample.cameraPos);
        camera.lookAt(sample.cameraLookAt);
        if (Math.abs(camera.fov - sample.cameraFov) > 0.01) {
          camera.fov = sample.cameraFov;
          camera.updateProjectionMatrix();
        }

        // Update 3D Titanium Solitaire Ring + real-skin contact grounding
        ringAsset.group.position.copy(sample.ringPos);
        ringAsset.group.quaternion.copy(sample.ringQuat);
        ringAsset.group.scale.setScalar(sample.ringScale);
        ringAsset.materials.contactShadow.opacity = sample.contactShadowOpacity;
        ringAsset.materials.galleryShadow.opacity = sample.galleryShadowOpacity;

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

        // Update studio lighting & warm real-skin bounce light beneath the cathedral crown
        keyLight.position.copy(sample.keyLightPos);
        sweepLight.position.copy(sample.sweepLightPos);
        sweepLight.intensity = sample.sweepLightIntensity;
        sweepLight.target.position.copy(sample.ringPos);
        sweepLight.target.updateMatrixWorld();

        skinBounceLight.position.set(
          sample.ringPos.x,
          sample.ringPos.y - 0.06,
          sample.ringPos.z - 0.14
        );
        skinBounceLight.intensity = sample.skinBounceIntensity;

        // Live interactive Titanium Finish Color update strictly on the 3D ring's PBR metallic surface
        // (Hand, skin, lighting, and background remain 100% unchanged!)
        const activeFinish = getTitaniumFinish(state.selectedFinish);
        const colorStep = 1 - Math.exp(-8.5 * dt);
        targetMetalColor.setHex(activeFinish.metalHex);
        targetGalleryColor.setHex(activeFinish.galleryHex);

        ringAsset.materials.polishedMetal.color.lerp(targetMetalColor, colorStep);
        ringAsset.materials.polishedMetal.roughness = THREE.MathUtils.damp(
          ringAsset.materials.polishedMetal.roughness,
          activeFinish.roughness,
          8.5,
          dt
        );
        ringAsset.materials.polishedMetal.metalness = THREE.MathUtils.damp(
          ringAsset.materials.polishedMetal.metalness,
          activeFinish.metalness,
          8.5,
          dt
        );
        ringAsset.materials.polishedMetal.clearcoat = THREE.MathUtils.damp(
          ringAsset.materials.polishedMetal.clearcoat,
          activeFinish.clearcoat,
          8.5,
          dt
        );
        ringAsset.materials.polishedMetal.anisotropy = THREE.MathUtils.damp(
          ringAsset.materials.polishedMetal.anisotropy,
          activeFinish.anisotropy,
          8.5,
          dt
        );
        ringAsset.materials.polishedMetal.envMapIntensity = THREE.MathUtils.damp(
          ringAsset.materials.polishedMetal.envMapIntensity,
          activeFinish.envMapIntensity,
          8.5,
          dt
        );
        if (ringAsset.materials.polishedMetal.bumpMap) {
          ringAsset.materials.polishedMetal.bumpScale = THREE.MathUtils.damp(
            ringAsset.materials.polishedMetal.bumpScale,
            activeFinish.anisotropy * 0.005,
            8.5,
            dt
          );
        }
        ringAsset.materials.galleryAccent.color.lerp(targetGalleryColor, colorStep);
        ringAsset.materials.galleryAccent.roughness = THREE.MathUtils.damp(
          ringAsset.materials.galleryAccent.roughness,
          Math.min(0.45, activeFinish.roughness + 0.055),
          8.5,
          dt
        );
        ringAsset.materials.galleryAccent.metalness = THREE.MathUtils.damp(
          ringAsset.materials.galleryAccent.metalness,
          activeFinish.metalness,
          8.5,
          dt
        );

        // Live sync 3D scene fog & studio under-bounce with active primary website theme
        const activeBrandTheme = getBrandTheme(state.brandTheme);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(activeBrandTheme.hexNum);
        }
        hemiLight.groundColor.setHex(activeBrandTheme.bounceHexNum);
        underBounce.color.setHex(activeBrandTheme.underBounceHexNum);

        // Live 58-facet Brilliant Diamond scintillation
        diamondLightDir.copy(sample.sweepLightPos).sub(sample.ringPos).normalize();
        ringAsset.materials.diamondShader.uniforms.uTime.value = elapsedTime;
        ringAsset.materials.diamondShader.uniforms.uLightDir.value.copy(diamondLightDir);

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
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      ringAsset.dispose();
      titaniumMaps.dispose();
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
      className="absolute inset-0 z-15 w-full h-full pointer-events-none will-change-[opacity]"
      aria-hidden="true"
    />
  );
};
