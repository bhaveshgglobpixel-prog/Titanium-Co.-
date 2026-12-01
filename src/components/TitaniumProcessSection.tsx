import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  createTitaniumProcessScene,
  evaluateProcessTemperature,
  TitaniumProcessController,
  TitaniumProcessTelemetry,
} from '../three/createTitaniumProcessScene';
import { BrandThemeId, DEFAULT_BRAND_THEME, getBrandTheme } from '../data/themes';

gsap.registerPlugin(ScrollTrigger);

interface ProcessStageCopy {
  index: string;
  label: string;
  title: string;
  description: string;
  technicalNote: string;
  anchorProgress: number;
}

const PROCESS_STAGES: ProcessStageCopy[] = [
  {
    index: '01',
    label: 'Step 01 · Raw Crystalline Titanium',
    title: 'Pure Titanium Crystals',
    description:
      'Razor-faceted crystalline Grade-5 titanium sponge granules rest on our warm walnut bench—authentic, bright silver aerospace metal before forging.',
    technicalNote: 'RAW CRYSTALLINE GRADE-5 TITANIUM · TI-6AL-4V · 22 °C',
    anchorProgress: 0.05,
  },
  {
    index: '02',
    label: 'Step 02 · Induction Heating & Slump',
    title: 'Thermal Awakening',
    description:
      'Vacuum-grade induction heats the raw titanium crystals through straw-violet oxide iridescence into glowing copper-amber as sharp crystal facets begin to soften.',
    technicalNote: 'INDUCTION HEATING · 22 °C -> 1,280 °C',
    anchorProgress: 0.19,
  },
  {
    index: '03',
    label: 'Step 03 · 1,668 °C Liquid Molten Titanium',
    title: 'Living Liquid Titanium',
    description:
      'At 1,668 °C liquidus, solid titanium liquefies completely—droplets coalesce into a rippling, swirling pool of incandescent liquid titanium with mirror-bright surface tension.',
    technicalNote: 'LIQUID MOLTEN TITANIUM · 1,668 °C LIQUIDUS',
    anchorProgress: 0.37,
  },
  {
    index: '04',
    label: 'Step 04 · Precision Chrome Mandrel Sizing',
    title: 'Sized Around the Mandrel',
    description:
      'A sleek mirror-chrome US sizing mandrel glides in from the right above the molten pool as glowing titanium draws upward and wraps delicately around US Size 6.',
    technicalNote: 'CHROME US RING MANDREL (0–13 US) · SIZE 6 · 1,080 °C',
    anchorProgress: 0.59,
  },
  {
    index: '05',
    label: 'Step 05 · Quenched Titanium & Hand-Set Solitaire',
    title: 'Master-Set Titanium Solitaire',
    description:
      'The chrome mandrel withdraws to reveal a delicate, satin-brushed Grade-5 titanium ring; four petite tulip prongs rise from the apex as our master setter places the small 58-facet diamond by hand.',
    technicalNote: 'SATIN TI-6AL-4V · HAND-SET 58-FACET SOLITAIRE',
    anchorProgress: 0.915,
  },
];

const RING_CLIMAX_COPY: Record<
  Exclude<TitaniumProcessTelemetry['ringPhase'], 'none'>,
  { label: string; title: string; description: string; technicalNote: string }
> = {
  mandrel: {
    label: 'Step 04 · Precision Chrome Mandrel Sizing',
    title: 'Sized Around the Mandrel',
    description:
      'A sleek mirror-chrome US sizing mandrel enters from the right over the liquid pool while incandescent Grade-5 titanium wraps snugly around US Size 6 until closed.',
    technicalNote: 'CHROME US MANDREL · SIZE 6 · 1,080 °C HOT WRAP',
  },
  quenched: {
    label: 'Step 05A · Quenched Satin Titanium Band',
    title: 'Pure Grade-5 Titanium',
    description:
      'As the steel mandrel slides cleanly out of the bore, the closed band quenches past fleeting titanium oxide temper into cool, featherlight, satin-brushed Grade-5 titanium.',
    technicalNote: 'SATIN-BRUSHED TI-6AL-4V · 3.2 G · 24 °C AMBIENT',
  },
  prongs: {
    label: 'Step 05B · Rising 4-Prong Setting',
    title: 'Sculpted Prong Basket',
    description:
      'From the 12 o’clock apex of the upright satin titanium ring, twin gallery collars and four tapered tulip claw prongs rise smoothly into architectural position.',
    technicalNote: '4-CLAW TULIP GALLERY · ±0.005 MM ALIGNMENT',
  },
  setting: {
    label: 'Step 05C · Master Bench Diamond Setting',
    title: 'Placed by Hand',
    description:
      'With precision brushed-steel gem tweezers, our master jeweler lowers the 58-facet round brilliant solitaire straight into the four Grade-5 titanium prongs.',
    technicalNote: 'HAND-SET SOLITAIRE · 20× BINOCULAR PRECISION',
  },
  diamond: {
    label: 'Step 05D · Solitaire Crowned',
    title: 'Titanium Solitaire Finished',
    description:
      'Locked securely inside four Grade-5 aerospace titanium prongs—featherlight, indestructible, and engineered for life.',
    technicalNote: '58-FACET BRILLIANT DIAMOND · GRADE-5 TITANIUM SETTING',
  },
};

function detectWebGL(): { available: boolean; isSoftwareGl: boolean } {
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

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// Measured exact pixel tip coordinate of /assets/jeweler_hand_tweezers.png (1376x768)
const HAND_TIP_OFFSET_X_PCT = 23.33;
const HAND_TIP_OFFSET_Y_PCT = 76.74;

interface TitaniumProcessSectionProps {
  brandTheme?: BrandThemeId;
  onOpenInquiry?: (mode: 'custom' | 'visit') => void;
  onScrollToY?: (y: number, duration?: number) => void;
}

export const TitaniumProcessSection: React.FC<TitaniumProcessSectionProps> = ({
  brandTheme = DEFAULT_BRAND_THEME,
  onOpenInquiry,
  onScrollToY,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const handOverlayRef = useRef<HTMLDivElement | null>(null);
  const seatFlashRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const controllerRef = useRef<TitaniumProcessController | null>(null);
  const brandThemeRef = useRef<BrandThemeId>(brandTheme);
  brandThemeRef.current = brandTheme;

  const progressRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number; targetX: number; targetY: number }>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  });
  const isVisibleRef = useRef<boolean>(false);

  const [uiState, setUiState] = useState<{
    progress: number;
    activeStep: number;
    ringPhase: TitaniumProcessTelemetry['ringPhase'];
    temperatureC: number;
    showTempHud: boolean;
  }>({
    progress: 0,
    activeStep: 0,
    ringPhase: 'none',
    temperatureC: 22,
    showTempHud: false,
  });
  const [sceneReady, setSceneReady] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // GSAP ScrollTrigger Pinned Continuous Scroll Timeline
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    const scrollProxy = { p: 0 };
    let lastUiStep = -1;
    let lastRingPhase = 'none';
    let lastUiTemp = -1;
    let lastShowTemp = false;
    let lastUiCommitTime = 0;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=620%',
          pin: true,
          scrub: 0.85,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = clamp01(self.progress);
            progressRef.current = p;

            const now = performance.now();
            const step =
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
            const temp = evaluateProcessTemperature(p);
            const showTempHud = p >= 0.09 && p < 0.77;

            if (
              step !== lastUiStep ||
              ringPhase !== lastRingPhase ||
              showTempHud !== lastShowTemp ||
              Math.abs(temp - lastUiTemp) >= 5 ||
              now - lastUiCommitTime > 45
            ) {
              lastUiStep = step;
              lastRingPhase = ringPhase;
              lastUiTemp = temp;
              lastShowTemp = showTempHud;
              lastUiCommitTime = now;
              setUiState({
                progress: p,
                activeStep: step,
                ringPhase,
                temperatureC: temp,
                showTempHud,
              });
            }
          },
        },
      });

      triggerRef.current = tl.scrollTrigger ?? null;
      tl.to(scrollProxy, { p: 1, duration: 1, ease: 'none' });
    }, section);

    const refreshRaf = requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      cancelAnimationFrame(refreshRaf);
      triggerRef.current = null;
      ctx.revert();
    };
  }, [reducedMotion]);

  // Three.js WebGL Initialization, Render Loop & Direct Zero-Latency Real-Hand Synchronization
  useEffect(() => {
    const host = canvasHostRef.current;
    const section = sectionRef.current;
    if (!host || !section) return;

    const { available, isSoftwareGl } = detectWebGL();
    if (!available) {
      setWebglFallback(true);
      setSceneReady(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      setSceneReady(true);
      return;
    }

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x211814, 1);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    host.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    const controller: TitaniumProcessController = createTitaniumProcessScene(
      renderer,
      isSoftwareGl,
      width,
      height
    );
    const initialTheme = getBrandTheme(brandThemeRef.current);
    controller.setPrimaryTheme(initialTheme.hexNum, initialTheme.bounceHexNum);
    controllerRef.current = controller;

    const glContext = isSoftwareGl ? renderer.getContext() : null;
    const gl2 =
      glContext &&
      typeof WebGL2RenderingContext !== 'undefined' &&
      glContext instanceof WebGL2RenderingContext
        ? glContext
        : null;

    let frameId = 0;
    let disposed = false;
    const startTime = performance.now();

    const syncHandOverlay = (telemetry: TitaniumProcessTelemetry) => {
      const handEl = handOverlayRef.current;
      if (handEl) {
        const h = telemetry.hand;
        if (!h.visible || h.opacity <= 0.004) {
          handEl.style.opacity = '0';
        } else {
          const w = host.clientWidth || window.innerWidth;
          const vh = host.clientHeight || window.innerHeight;
          const px = h.tipScreenX * w;
          const py = h.tipScreenY * vh;
          handEl.style.opacity = h.opacity.toFixed(3);
          handEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-${HAND_TIP_OFFSET_X_PCT}%, -${HAND_TIP_OFFSET_Y_PCT}%) rotate(${h.rotationDeg.toFixed(2)}deg) scale(${h.scale.toFixed(3)})`;
        }
      }

      const flashEl = seatFlashRef.current;
      if (flashEl) {
        const f = telemetry.hand.seatFlash;
        if (f <= 0.005) {
          flashEl.style.opacity = '0';
        } else {
          const w = host.clientWidth || window.innerWidth;
          const vh = host.clientHeight || window.innerHeight;
          const px = telemetry.hand.tipScreenX * w;
          const py = telemetry.hand.tipScreenY * vh;
          flashEl.style.opacity = (f * 0.92).toFixed(3);
          flashEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(0.55 + f * 0.95).toFixed(3)})`;
        }
      }
    };

    const afterDraw = (cb: () => void) => {
      if (!gl2) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl2.deleteSync(sync);
          return;
        }
        const status = sync ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
        if (status === gl2.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl2.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const stepFrame = () => {
      if (disposed) return;

      if (!isVisibleRef.current) {
        if (isSoftwareGl) {
          frameId = window.setTimeout(stepFrame, 120);
        } else {
          frameId = requestAnimationFrame(stepFrame);
        }
        return;
      }

      const elapsed = (performance.now() - startTime) * 0.001;
      const ptr = pointerRef.current;
      ptr.x += (ptr.targetX - ptr.x) * 0.08;
      ptr.y += (ptr.targetY - ptr.y) * 0.08;

      const telemetry = controller.update(progressRef.current, elapsed, ptr.x, ptr.y);
      controller.render();
      syncHandOverlay(telemetry);

      if (isSoftwareGl) {
        afterDraw(stepFrame);
      } else {
        frameId = requestAnimationFrame(stepFrame);
      }
    };

    const initTelemetry = controller.update(progressRef.current, 0, 0, 0);
    controller.render();
    syncHandOverlay(initTelemetry);
    setSceneReady(true);
    if (isSoftwareGl) {
      afterDraw(stepFrame);
    } else {
      frameId = requestAnimationFrame(stepFrame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries[0]?.isIntersecting ?? false;
      },
      { rootMargin: '250px 0px 250px 0px' }
    );
    observer.observe(section);

    const handleResize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      controller.resize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(host);

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = section.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
      pointerRef.current.targetX = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.targetY = THREE.MathUtils.clamp(ny, -1, 1);
    };
    section.addEventListener('pointermove', handlePointerMove, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer.disconnect();
      resizeObs.disconnect();
      section.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      controller.dispose();
      renderer.dispose();
      if (canvas.parentElement === host) {
        host.removeChild(canvas);
      }
    };
  }, []);

  const handleSelectStep = useCallback(
    (idx: number) => {
      const stage = PROCESS_STAGES[idx];
      if (!stage) return;

      if (reducedMotion || webglFallback) {
        const nextRingPhase: TitaniumProcessTelemetry['ringPhase'] =
          idx === 4 ? 'diamond' : idx === 3 ? 'mandrel' : 'none';
        progressRef.current = stage.anchorProgress;
        setUiState({
          progress: stage.anchorProgress,
          activeStep: idx,
          ringPhase: nextRingPhase,
          temperatureC: evaluateProcessTemperature(stage.anchorProgress),
          showTempHud: idx >= 1 && idx <= 3,
        });
        return;
      }

      const trig = triggerRef.current;
      if (trig) {
        const targetScroll =
          trig.start + (trig.end - trig.start) * stage.anchorProgress;
        if (onScrollToY) {
          onScrollToY(Math.round(targetScroll), 1.15);
        } else {
          window.scrollTo({ top: targetScroll, behavior: 'smooth' });
        }
      }
    },
    [onScrollToY, reducedMotion, webglFallback]
  );

  const activeStage = PROCESS_STAGES[uiState.activeStep] ?? PROCESS_STAGES[0];
  const activeCopy =
    uiState.ringPhase !== 'none' ? RING_CLIMAX_COPY[uiState.ringPhase] : activeStage;
  const tempRatio = clamp01(uiState.temperatureC / 1668);
  const isFinalReveal = uiState.progress >= 0.962;
  const finalRevealOpacity =
    reducedMotion || webglFallback
      ? uiState.activeStep === 4
        ? 1
        : 0
      : clamp01((uiState.progress - 0.958) / 0.038);

  useEffect(() => {
    const activeTheme = getBrandTheme(brandTheme);
    controllerRef.current?.setPrimaryTheme(activeTheme.hexNum, activeTheme.bounceHexNum);
  }, [brandTheme]);

  const primaryBgBlend =
    reducedMotion || webglFallback
      ? uiState.activeStep === 4
        ? 1
        : 0
      : clamp01((uiState.progress - 0.72) / 0.12);
  const [themeR, themeG, themeB] = getBrandTheme(brandTheme).rgb;
  const scrimR = Math.round(33 + (themeR - 33) * primaryBgBlend);
  const scrimG = Math.round(24 + (themeG - 24) * primaryBgBlend);
  const scrimB = Math.round(20 + (themeB - 20) * primaryBgBlend);

  return (
    <section
      id="atelier-bench"
      ref={sectionRef}
      data-header-theme="dark"
      aria-label="The Atelier Bench — Real Grade-5 Titanium ring crafting process"
      className="relative z-20 w-full h-dvh min-h-[640px] text-white overflow-hidden border-t border-white/10 transition-colors duration-300"
      style={{ backgroundColor: `rgb(${scrimR}, ${scrimG}, ${scrimB})` }}
    >
      {/* Full-Bleed Continuous 3D WebGL Titanium Process Stage */}
      <div
        ref={canvasHostRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      {/* Fallback Editorial Surface if WebGL Unavailable */}
      {webglFallback && (
        <div
          className="absolute inset-0 z-0"
          style={{
            background:
              primaryBgBlend > 0.5
                ? 'radial-gradient(ellipse 70% 60% at 50% 50%, var(--brand-primary-light) 0%, var(--brand-primary) 62%, var(--brand-primary-dark) 100%)'
                : 'radial-gradient(ellipse 70% 60% at 58% 54%, rgba(122, 68, 34, 0.38) 0%, #2a1d17 55%, #211814 100%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Subtle Left & Top/Bottom Editorial Scrims smoothly shifting from warm forge into brand primary burgundy (#311521) */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: `linear-gradient(90deg, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0.64) 0%, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0.28) 32%, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0) 58%, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0.16) 100%)`,
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: `linear-gradient(180deg, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0.44) 0%, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0) 22%, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0) 78%, rgba(${scrimR}, ${scrimG}, ${scrimB}, 0.48) 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Optical Seating Glint Starburst (Fires when real hand clicks diamond into the 4 titanium prongs) */}
      <div
        ref={seatFlashRef}
        aria-hidden="true"
        className="pointer-events-none fixed sm:absolute top-0 left-0 z-20 w-36 h-36 opacity-0 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(255,253,248,0.95) 0%, rgba(255,240,215,0.45) 26%, rgba(255,255,255,0) 70%)',
          mixBlendMode: 'screen',
        }}
      />

      {/* Real Master Jeweler's Hand Holding Precision Steel Diamond Tweezers (Full-scale, seamlessly reaching in from right edge with zero cut-off!) */}
      <div
        ref={handOverlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20 w-[min(78vw,1080px)] min-w-[540px] aspect-[1376/768] opacity-0 will-change-transform"
        style={{
          transformOrigin: `${HAND_TIP_OFFSET_X_PCT}% ${HAND_TIP_OFFSET_Y_PCT}%`,
        }}
      >
        <img
          src="/assets/jeweler_hand_tweezers.png"
          alt=""
          draggable={false}
          className="relative z-10 w-full h-full object-contain select-none brightness-[0.88] contrast-[1.06] saturate-[0.90] drop-shadow-[0_28px_36px_rgba(0,0,0,0.68)]"
        />
        {/* Seamless dark tailored sleeve continuation pinned flush behind the cuff right edge (y=21.88%..74.35%) so the arm NEVER cuts off on any screen width */}
        <div
          className="pointer-events-none absolute inset-y-0 z-0"
          style={{
            left: '99.4%',
            width: '120%',
            clipPath: 'polygon(0% 21.88%, 100% 2%, 100% 60%, 0% 74.35%)',
            background:
              'linear-gradient(172deg, #1b1f22 18%, #121517 34%, #0b0d0f 56%, #060809 74%, #030405 85%)',
            filter: 'drop-shadow(0 28px 36px rgba(0, 0, 0, 0.68))',
          }}
        />
      </div>

      {/* Minimalist Loading Curtain until Three.js scene mounts first frame */}
      {!sceneReady && (
        <div className="absolute inset-0 z-40 bg-[#211814] flex items-center justify-center transition-opacity duration-500">
          <p className="font-sans-luxury text-[11px] tracking-[0.28em] uppercase text-white/60">
            Preparing titanium forge chamber
          </p>
        </div>
      )}

      {/* Floating Editorial METAL TEMPERATURE Readout */}
      <div
        aria-live="polite"
        className="pointer-events-none absolute z-20 left-1/2 md:left-[52%] top-[33%] sm:top-[35%] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-400"
        style={{
          opacity: uiState.showTempHud && !isFinalReveal ? 1 : 0,
        }}
      >
        <p className="font-sans-luxury text-[9px] sm:text-[10px] font-medium tracking-[0.28em] uppercase text-[#E6A36D]/90">
          METAL TEMPERATURE
        </p>
        <p
          className="font-sans-luxury tabular-nums text-[28px] sm:text-[36px] font-semibold tracking-[0.04em] leading-none mt-1"
          style={{
            color:
              uiState.temperatureC >= 1500
                ? '#FFD4A3'
                : uiState.temperatureC >= 600
                  ? '#FF9E44'
                  : '#D48A4E',
            textShadow: '0 0 24px rgba(255, 132, 36, 0.45)',
          }}
        >
          {uiState.temperatureC.toLocaleString()} °C
        </p>
      </div>

      {/* Main Responsive HUD Overlay Container */}
      <div className="relative z-30 w-full h-full max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 lg:px-16 pt-24 pb-8 md:pt-28 md:pb-12 flex flex-col justify-between pointer-events-none">
        {/* Top Row: Unified Bench Eyebrow & Technical Stage Indicator */}
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/12 pb-4">
          <div>
            <p className="font-sans-luxury text-[10px] sm:text-[11px] font-light tracking-[0.26em] uppercase text-white/60">
              The bench · How a Grade-5 titanium ring is forged
            </p>
            <h2 className="font-editorial font-light text-[22px] sm:text-[26px] md:text-[30px] tracking-[0.02em] text-white/95 mt-1 leading-tight">
              From pure .999 titanium to a hand-set solitaire.
            </h2>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="font-sans-luxury tabular-nums text-[11px] tracking-[0.24em] uppercase text-white/75">
              {activeStage.index} / 05
            </span>
          </div>
        </div>

        {/* Middle Row: Left-Side Vertical Thermal Gauge + Side Editorial Scroll Content */}
        <div className="flex-1 flex items-center justify-between gap-6 py-4">
          <div className="flex items-start gap-5 sm:gap-7 max-w-[430px]">
            {/* Minimal Vertical Thermal Gauge */}
            <div
              className="flex flex-col items-center shrink-0 pt-1 transition-opacity duration-500"
              style={{ opacity: uiState.showTempHud || reducedMotion ? 1 : 0.35 }}
              aria-label={`Titanium temperature ${uiState.temperatureC} degrees Celsius`}
            >
              <span className="font-sans-luxury tabular-nums text-[10px] font-medium tracking-[0.16em] text-[#FF9E42]">
                {uiState.temperatureC.toLocaleString()}°C
              </span>

              <div className="relative w-[2px] h-28 sm:h-36 bg-white/15 mt-3 overflow-hidden">
                <div
                  className="absolute bottom-0 inset-x-0 origin-bottom will-change-transform"
                  style={{
                    height: '100%',
                    transform: `scaleY(${Math.max(0.03, tempRatio)})`,
                    background:
                      'linear-gradient(to top, #C64612 0%, #FF7B1F 55%, #FFD68A 100%)',
                  }}
                />
              </div>

              <span className="font-sans-luxury text-[9px] tracking-[0.22em] uppercase text-white/45 mt-2.5 [writing-mode:vertical-rl] rotate-180">
                Ti-6Al-4V
              </span>
            </div>

            {/* Active Stage Editorial Copy */}
            <div
              className="transition-all duration-500"
              style={{
                opacity: isFinalReveal ? 0 : 1,
                transform: isFinalReveal ? 'translateY(-12px)' : 'translateY(0px)',
                pointerEvents: isFinalReveal ? 'none' : 'auto',
              }}
            >
              <p className="font-sans-luxury text-[10px] sm:text-[11px] font-normal tracking-[0.26em] uppercase text-[#F3B078]">
                {activeCopy.label}
              </p>

              <h3 className="font-editorial font-light text-[32px] sm:text-[40px] md:text-[46px] leading-[1.06] tracking-[0.02em] text-white mt-2.5">
                {activeCopy.title}
              </h3>

              <p className="font-sans-luxury font-light text-[13px] sm:text-[15px] leading-[1.7] text-white/80 mt-4 max-w-[36ch]">
                {activeCopy.description}
              </p>

              {/* Sub-Stage Ring Shaping Progression */}
              {uiState.ringPhase !== 'none' && (
                <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-sans-luxury tracking-[0.18em] uppercase">
                  <span
                    className={
                      uiState.ringPhase === 'mandrel' ? 'text-[#FF9E42]' : 'text-white/40'
                    }
                  >
                    Mandrel
                  </span>
                  <span className="text-white/25" aria-hidden="true">
                    →
                  </span>
                  <span
                    className={
                      uiState.ringPhase === 'quenched' ? 'text-white' : 'text-white/40'
                    }
                  >
                    Quenched Ti
                  </span>
                  <span className="text-white/25" aria-hidden="true">
                    →
                  </span>
                  <span
                    className={
                      uiState.ringPhase === 'prongs' ? 'text-white' : 'text-white/40'
                    }
                  >
                    Prongs
                  </span>
                  <span className="text-white/25" aria-hidden="true">
                    →
                  </span>
                  <span
                    className={
                      uiState.ringPhase === 'setting' || uiState.ringPhase === 'diamond'
                        ? 'text-white'
                        : 'text-white/40'
                    }
                  >
                    Hand-Set
                  </span>
                </div>
              )}

              <div className="mt-5 pt-4 border-t border-white/14">
                <p className="font-sans-luxury tabular-nums text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-white/65">
                  {activeCopy.technicalNote}
                </p>
              </div>
            </div>
          </div>

          {/* Right Vertical Minimal Step Switcher Rail */}
          <nav
            aria-label="Titanium crafting stages"
            className="hidden md:flex flex-col items-end gap-3.5 pointer-events-auto shrink-0"
          >
            {PROCESS_STAGES.map((stage, idx) => {
              const isCurrent = uiState.activeStep === idx;
              return (
                <button
                  key={stage.index}
                  type="button"
                  onClick={() => handleSelectStep(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="group flex items-center gap-3 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/70"
                >
                  <span
                    className={`font-sans-luxury text-[10px] tracking-[0.22em] uppercase transition-all duration-300 ${
                      isCurrent
                        ? 'text-white opacity-100 translate-x-0'
                        : 'text-white/45 opacity-0 group-hover:opacity-80 translate-x-1 group-hover:translate-x-0'
                    }`}
                  >
                    {stage.title}
                  </span>
                  <span
                    className={`font-sans-luxury tabular-nums text-[10px] tracking-[0.2em] transition-colors ${
                      isCurrent ? 'text-[#FF9E42]' : 'text-white/45 group-hover:text-white/80'
                    }`}
                  >
                    {stage.index}
                  </span>
                  <span
                    className={`block h-px transition-all duration-300 ${
                      isCurrent
                        ? 'w-7 bg-[#FF9E42]'
                        : 'w-3 bg-white/25 group-hover:w-5 group-hover:bg-white/60'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>
        </div>

        {/* Final Centered Luxury Reveal Overlay */}
        <div
          className="absolute inset-x-0 bottom-20 sm:bottom-24 px-6 flex flex-col items-center text-center transition-all duration-500"
          style={{
            opacity: finalRevealOpacity,
            transform: `translateY(${(1 - finalRevealOpacity) * 18}px)`,
            pointerEvents: finalRevealOpacity > 0.65 ? 'auto' : 'none',
          }}
        >
          <p className="font-sans-luxury text-[10px] sm:text-[11px] font-light tracking-[0.34em] uppercase text-[#F3B078]">
            Step 05 · Grade-5 Aerospace Titanium
          </p>
          <p className="font-editorial font-light text-[34px] sm:text-[46px] md:text-[54px] leading-[1.05] tracking-[0.04em] text-white mt-2">
            ENGINEERED TO LAST.
          </p>
          <p className="font-sans-luxury font-light text-[13px] sm:text-[15px] tracking-[0.3em] uppercase text-white/85 mt-2">
            HAND-SET WITH PRECISION.
          </p>

          {onOpenInquiry && (
            <button
              type="button"
              onClick={() => onOpenInquiry('custom')}
              className="mt-6 inline-flex items-center gap-3 min-h-[44px] px-7 py-2.5 bg-white text-[#0c0907] font-sans-luxury text-[10px] sm:text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-[#F3ECEF] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>See how custom orders work</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>

        {/* Bottom Hairline Scroll Progress + Mobile Stage Selector */}
        <div className="pt-3 pointer-events-auto">
          <div className="flex items-center justify-between gap-4 mb-2.5">
            <div className="flex md:hidden items-center gap-2">
              {PROCESS_STAGES.map((stage, idx) => (
                <button
                  key={stage.index}
                  type="button"
                  onClick={() => handleSelectStep(idx)}
                  className={`px-2 py-1 text-[10px] font-sans-luxury tabular-nums tracking-[0.18em] border transition-colors cursor-pointer ${
                    uiState.activeStep === idx
                      ? 'border-[#FF9E42] text-white'
                      : 'border-white/15 text-white/45'
                  }`}
                >
                  {stage.index}
                </button>
              ))}
            </div>

            <p className="hidden md:block font-sans-luxury text-[10px] font-light tracking-[0.24em] uppercase text-white/50">
              {uiState.progress < 0.94
                ? 'Scroll step by step through titanium forging · Reversible timeline'
                : 'Continue scrolling to explore all pieces ↓'}
            </p>

            <span className="font-sans-luxury tabular-nums text-[10px] tracking-[0.22em] text-white/55">
              {Math.round(uiState.progress * 100)}%
            </span>
          </div>

          <div className="w-full h-px bg-white/15 overflow-hidden" aria-hidden="true">
            <div
              className="h-full bg-gradient-to-r from-[#FF7B1F] via-[#FFB96B] to-white origin-left will-change-transform"
              style={{ transform: `scaleX(${Math.max(0.02, uiState.progress)})` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
