import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  createTitaniumProcessScene,
  evaluateProcessTemperature,
  ProcessPhaseId,
  TitaniumProcessController,
} from '../three/createTitaniumProcessScene';
import { BrandThemeId, DEFAULT_BRAND_THEME, getBrandTheme } from '../data/themes';
import liquidTitaniumImg from '../assets/images/process_01_liquid_titanium_1796275636363.jpg';
import printingRingImg from '../assets/images/process_02_3d_printing_1796275638424.jpg';
import diamondSettingImg from '../assets/images/process_04_diamond_setting_1796275641319.jpg';
import completedRingImg from '../assets/images/process_05_completed_ring_1796275640893.jpg';

gsap.registerPlugin(ScrollTrigger);

const HAND_TIP_OFFSET_X_PCT = 23.33;
const HAND_TIP_OFFSET_Y_PCT = 76.74;

interface ProcessStageCopy {
  index: string;
  phase: ProcessPhaseId;
  label: string;
  title: string;
  description: string;
  technicalNote: string;
  fallbackPhoto: string;
  anchorProgress: number;
}

const PROCESS_STAGES: ProcessStageCopy[] = [
  {
    index: '01',
    phase: 'liquid',
    label: 'Step 01 · Raw Titanium to Liquid',
    title: 'Raw Ore to Liquid Titanium',
    description:
      'Unrefined aerospace Grade-5 titanium sponge rests cold in the refractory hearth before copper induction coils heat it past 1,668 °C into a living pool of liquid titanium.',
    technicalNote: 'RAW TI-6AL-4V · 24 °C → 1,668 °C LIQUIDUS',
    fallbackPhoto: liquidTitaniumImg,
    anchorProgress: 0.16,
  },
  {
    index: '02',
    phase: 'printing',
    label: 'Step 02 · 3D Printing',
    title: 'Precision 3D Printing',
    description:
      'An optical DMLS laser sweeps across a dark titanium powder bed, sintering the exact upright solitaire ring—circular shank, shoulders, and four open prongs—layer by 15-micron layer.',
    technicalNote: 'DMLS LASER SINTERING · EXACT SOLITAIRE RING GEOMETRY',
    fallbackPhoto: printingRingImg,
    anchorProgress: 0.42,
  },
  {
    index: '03',
    phase: 'setting',
    label: 'Step 03 · Diamond Setting',
    title: 'Hand Diamond Setting',
    description:
      'Once cooled to studio temperature, our master jeweller guides a 58-facet brilliant solitaire into the four open titanium prongs with steel tweezers and locks the girdle tight.',
    technicalNote: '58-FACET SOLITAIRE · 4-PRONG TITANIUM CROWN',
    fallbackPhoto: diamondSettingImg,
    anchorProgress: 0.72,
  },
  {
    index: '04',
    phase: 'completed',
    label: 'Step 04 · Full Ring Preview',
    title: 'The Completed Ring',
    description:
      'Stepping back to reveal the complete Grade-5 titanium solitaire in full proportion—satin-brushed shank, mirror bevels, and razor-sharp diamond fire built for life.',
    technicalNote: 'GRADE-5 AEROSPACE TITANIUM · LIFETIME FINISH',
    fallbackPhoto: completedRingImg,
    anchorProgress: 0.96,
  },
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

interface TitaniumProcessSectionProps {
  brandTheme?: BrandThemeId;
  onScrollToY?: (y: number, duration?: number) => void;
}

/**
 * Act III — Live Scroll-Scrubbed 3D Titanium Ring Creation Experience
 *
 * Stage 01: Raw Rough Titanium -> Induction Heating -> Molten Liquid Titanium
 * Stage 02: Precision 3D Printing (DMLS powder bed, recoater blade, laser + sparks)
 * Stage 03: Real Master Jeweller's Hand placing the 58-facet diamond into 4 titanium prongs
 * Stage 04: Ring smoothly shrinks & pulls back into a poised full-ring studio preview
 */
export const TitaniumProcessSection: React.FC<TitaniumProcessSectionProps> = ({
  brandTheme = DEFAULT_BRAND_THEME,
  onScrollToY,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const handOverlayRef = useRef<HTMLDivElement | null>(null);
  const seatFlashRef = useRef<HTMLDivElement | null>(null);

  const controllerRef = useRef<TitaniumProcessController | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const progressRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const inViewRef = useRef(false);

  const [uiState, setUiState] = useState<{
    progress: number;
    activeStep: number;
    meltSubStage: 'raw' | 'heating' | 'liquid';
    temperatureC: number;
    showTempHud: boolean;
  }>({
    progress: 0,
    activeStep: 0,
    meltSubStage: 'raw',
    temperatureC: 24,
    showTempHud: true,
  });

  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Sync 3D process studio backdrop to the active website theme color
  useEffect(() => {
    const theme = getBrandTheme(brandTheme);
    controllerRef.current?.setPrimaryTheme(
      theme.hexNum,
      theme.bounceHexNum,
      brandTheme === 'celadon'
    );
  }, [brandTheme]);

  // Mount Live Three.js WebGL Process Scene
  useEffect(() => {
    const host = canvasHostRef.current;
    const section = sectionRef.current;
    if (!host || !section || reducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;

    try {
      const testCanvas = document.createElement('canvas');
      const testGl =
        testCanvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
        testCanvas.getContext('webgl', { powerPreference: 'high-performance' });
      if (!testGl) {
        setWebglFailed(true);
        return;
      }
      isSoftwareGl = detectSoftwareGl(testGl);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    const domEl = renderer.domElement;
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    domEl.style.display = 'block';
    host.appendChild(domEl);

    const controller = createTitaniumProcessScene(renderer, isSoftwareGl, width, height);
    const initialTheme = getBrandTheme(brandTheme);
    controller.setPrimaryTheme(
      initialTheme.hexNum,
      initialTheme.bounceHexNum,
      brandTheme === 'celadon'
    );
    controllerRef.current = controller;

    // Observe viewport visibility so WebGL only draws while in or near viewport
    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries.some((e) => e.isIntersecting);
      },
      { rootMargin: '240px 0px' }
    );
    io.observe(section);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 1);
      const h = Math.max(Math.round(entry.contentRect.height), 1);
      renderer.setSize(w, h, false);
      controller.resize(w, h);
    });
    resizeObserver.observe(host);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = section.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
      pointerTargetRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerTargetRef.current.y = Math.max(-1, Math.min(1, ny));
    };
    const onPointerLeave = () => {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
    };
    section.addEventListener('pointermove', onPointerMove, { passive: true });
    section.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let hasDrawnInitial = false;
    let lastUiCommit = 0;
    let lastCommittedStep = -1;
    let lastCommittedSub: 'raw' | 'heating' | 'liquid' = 'raw';
    const startTime = performance.now();

    const syncHandAndFlash = (
      telemetry: ReturnType<TitaniumProcessController['update']>
    ) => {
      const handEl = handOverlayRef.current;
      if (handEl) {
        if (telemetry.hand.visible && telemetry.hand.opacity > 0.005) {
          const xPct = (telemetry.hand.tipScreenX * 100).toFixed(3);
          const yPct = (telemetry.hand.tipScreenY * 100).toFixed(3);
          handEl.style.left = `${xPct}%`;
          handEl.style.top = `${yPct}%`;
          handEl.style.opacity = telemetry.hand.opacity.toFixed(3);
          handEl.style.visibility = 'visible';
          handEl.style.transform = `translate3d(-${HAND_TIP_OFFSET_X_PCT}%, -${HAND_TIP_OFFSET_Y_PCT}%, 0) rotate(${telemetry.hand.rotationDeg.toFixed(2)}deg) scale(${telemetry.hand.scale.toFixed(3)})`;
        } else {
          handEl.style.opacity = '0';
          handEl.style.visibility = 'hidden';
        }
      }

      const flashEl = seatFlashRef.current;
      if (flashEl) {
        if (telemetry.hand.seatFlash > 0.01) {
          const xPct = (telemetry.hand.tipScreenX * 100).toFixed(3);
          const yPct = (telemetry.hand.tipScreenY * 100).toFixed(3);
          const flashScale = 0.55 + telemetry.hand.seatFlash * 0.9;
          flashEl.style.left = `${xPct}%`;
          flashEl.style.top = `${yPct}%`;
          flashEl.style.opacity = telemetry.hand.seatFlash.toFixed(3);
          flashEl.style.transform = `translate3d(-50%, -50%, 0) scale(${flashScale.toFixed(3)})`;
          flashEl.style.visibility = 'visible';
        } else {
          flashEl.style.opacity = '0';
          flashEl.style.visibility = 'hidden';
        }
      }
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 32);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;

      if (!inViewRef.current && hasDrawnInitial) {
        scheduleNext();
        return;
      }

      const elapsedSec = (now - startTime) * 0.001;
      pointerSmoothRef.current.x +=
        (pointerTargetRef.current.x - pointerSmoothRef.current.x) * 0.08;
      pointerSmoothRef.current.y +=
        (pointerTargetRef.current.y - pointerSmoothRef.current.y) * 0.08;

      const telemetry = controller.update(
        progressRef.current,
        elapsedSec,
        pointerSmoothRef.current.x,
        pointerSmoothRef.current.y
      );
      controller.render();
      hasDrawnInitial = true;

      syncHandAndFlash(telemetry);

      if (
        telemetry.activeStep !== lastCommittedStep ||
        telemetry.meltSubStage !== lastCommittedSub ||
        now - lastUiCommit > 60
      ) {
        lastCommittedStep = telemetry.activeStep;
        lastCommittedSub = telemetry.meltSubStage;
        lastUiCommit = now;
        setUiState({
          progress: telemetry.progress,
          activeStep: telemetry.activeStep,
          meltSubStage: telemetry.meltSubStage,
          temperatureC: telemetry.temperatureC,
          showTempHud: telemetry.showTempHud,
        });
      }

      scheduleNext();
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      io.disconnect();
      resizeObserver.disconnect();
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      controller.dispose();
      controllerRef.current = null;
      renderer.dispose();
      if (domEl.parentNode === host) {
        host.removeChild(domEl);
      }
    };
  }, [reducedMotion]);

  // GSAP ScrollTrigger Pinned Continuous 4-Stage Ring Creation Timeline
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    const scrollProxy = { p: 0 };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=460%',
          pin: true,
          scrub: 0.85,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = clamp01(self.progress);
            progressRef.current = p;

            if (webglFailed) {
              const step = p >= 0.825 ? 3 : p >= 0.56 ? 2 : p >= 0.28 ? 1 : 0;
              const sub: 'raw' | 'heating' | 'liquid' =
                p < 0.055 ? 'raw' : p < 0.17 ? 'heating' : 'liquid';
              setUiState({
                progress: p,
                activeStep: step,
                meltSubStage: sub,
                temperatureC: evaluateProcessTemperature(p),
                showTempHud: p < 0.56,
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
  }, [reducedMotion, webglFailed]);

  const handleSelectStep = useCallback(
    (idx: number) => {
      const stage = PROCESS_STAGES[idx];
      if (!stage) return;

      if (reducedMotion) {
        progressRef.current = stage.anchorProgress;
        setUiState({
          progress: stage.anchorProgress,
          activeStep: idx,
          meltSubStage: idx === 0 ? 'liquid' : 'raw',
          temperatureC: evaluateProcessTemperature(stage.anchorProgress),
          showTempHud: idx < 2,
        });
        return;
      }

      const trig = triggerRef.current;
      if (trig) {
        const targetScroll = trig.start + (trig.end - trig.start) * stage.anchorProgress;
        if (onScrollToY) {
          onScrollToY(Math.round(targetScroll), 1.15);
        } else {
          window.scrollTo({ top: targetScroll, behavior: 'smooth' });
        }
      }
    },
    [onScrollToY, reducedMotion]
  );

  const activeStage = PROCESS_STAGES[uiState.activeStep] ?? PROCESS_STAGES[0];

  // Dynamic Step 01 sub-headline reflecting the real physical transformation:
  // Raw Titanium Ore (24 °C) -> Induction Heating (24 -> 1,668 °C) -> Liquid Titanium (1,668 °C)
  const stageDisplayTitle =
    uiState.activeStep === 0
      ? uiState.meltSubStage === 'raw'
        ? 'Raw Rough Titanium'
        : uiState.meltSubStage === 'heating'
          ? 'Induction Heating'
          : 'Liquid Titanium'
      : activeStage.title;

  const stageDisplayLabel =
    uiState.activeStep === 0
      ? uiState.meltSubStage === 'raw'
        ? 'Step 01 · Raw Grade-5 Sponge'
        : uiState.meltSubStage === 'heating'
          ? 'Step 01 · Heating to 1,668 °C'
          : 'Step 01 · Molten Liquid Pool'
      : activeStage.label;

  const activeTheme = getBrandTheme(brandTheme);
  const isCeladon = brandTheme === 'celadon';
  const tempRatio = clamp01(uiState.temperatureC / 1668);
  const useFallbackPhotos = reducedMotion || webglFailed;
  const useDarkGreen = isCeladon;
  const isLightStage =
    isCeladon || (!useFallbackPhotos && uiState.activeStep === 3 && activeTheme.tone === 'light');
  const darkInkHex = isCeladon ? '#1D2F24' : activeTheme.ink;
  const headingInk = isCeladon ? '#1D2F24' : activeTheme.ink;
  const accentTextStyle = isLightStage ? { color: darkInkHex } : undefined;
  const primaryTextClass = isCeladon
    ? 'text-[#1D2F24]'
    : isLightStage
      ? 'text-[var(--brand-ink)]'
      : 'text-white';
  const secondaryTextClass = isCeladon
    ? 'text-[#1D2F24]/90'
    : isLightStage
      ? 'text-[var(--brand-ink)]/90'
      : 'text-white/90';
  const mutedTextClass = isCeladon
    ? 'text-[#1D2F24]/78'
    : isLightStage
      ? 'text-[var(--brand-ink)]/78'
      : 'text-white/80';
  const subtleTextClass = isCeladon
    ? 'text-[#1D2F24]/68'
    : isLightStage
      ? 'text-[var(--brand-ink)]/68'
      : 'text-white/70';
  const dividerClass = isCeladon
    ? 'border-[#1D2F24]/22'
    : isLightStage
      ? 'border-[var(--brand-ink)]/22'
      : 'border-white/22';
  const trackBgClass = isCeladon
    ? 'bg-[#1D2F24]/22'
    : isLightStage
      ? 'bg-[var(--brand-ink)]/22'
      : 'bg-white/22';

  return (
    <section
      id="atelier-bench"
      ref={sectionRef}
      data-header-theme={isLightStage ? 'light' : 'dark'}
      data-surface-tone={isLightStage ? 'light' : 'dark'}
      aria-label="The Atelier Bench — Four-stage interactive 3D Titanium ring manufacturing process"
      style={isCeladon ? { backgroundColor: '#B8D1BE' } : undefined}
      className={`relative z-20 w-full h-dvh min-h-[640px] ${
        isCeladon ? 'bg-[#B8D1BE]' : 'bg-brand'
      } overflow-hidden border-t ${dividerClass} transition-colors duration-300 ${primaryTextClass}`}
    >
      {/* Live Interactive Three.js 3D WebGL Ring Creation Canvas (Steps 01–04) */}
      {!useFallbackPhotos ? (
        <div
          ref={canvasHostRef}
          className="absolute inset-0 z-0 pointer-events-none"
          aria-hidden="true"
        />
      ) : !isCeladon || uiState.activeStep >= 2 ? (
        /* Graceful Documentary Photography Fallback (Green theme keeps Steps 01–02 clean #B8D1BE) */
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          <img
            src={activeStage.fallbackPhoto}
            alt={activeStage.title}
            className="w-full h-full object-cover object-[64%_50%] opacity-90 transition-opacity duration-500"
          />
        </div>
      ) : null}

      {/* Real Master Jeweller's Hand + Steel Tweezers Locked to 3D Diamond in Step 03 */}
      {!useFallbackPhotos && (
        <div
          ref={handOverlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute z-20 will-change-transform select-none"
          style={{
            opacity: 0,
            visibility: 'hidden',
            width: 'max(72vw, 500px)',
            transformOrigin: `${HAND_TIP_OFFSET_X_PCT}% ${HAND_TIP_OFFSET_Y_PCT}%`,
          }}
        >
          <img
            src="/assets/jeweler_hand_tweezers.png"
            alt=""
            draggable={false}
            className={`w-full h-auto block select-none brightness-[0.94] contrast-[1.04] saturate-[0.96]${
              isCeladon ? '' : ' drop-shadow-[0_26px_40px_rgba(0,0,0,0.56)]'
            }`}
          />
        </div>
      )}

      {/* Optical Starburst Seating Flash right when the Diamond Clicks into the 4 Prongs */}
      {!useFallbackPhotos && (
        <div
          ref={seatFlashRef}
          aria-hidden="true"
          className="pointer-events-none absolute z-20 w-36 h-36 will-change-transform"
          style={{
            opacity: 0,
            visibility: 'hidden',
            background:
              'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(255,232,190,0.62) 22%, rgba(255,255,255,0) 68%)',
          }}
        />
      )}

      {/* Subtle Editorial Left & Edge Vignette Scrims blended into active brand theme (non-Green themes only) */}
      {!isCeladon && (
        <>
          <div
            className="absolute inset-0 z-10 pointer-events-none transition-all duration-500"
            style={{
              background:
                uiState.activeStep === 3
                  ? 'linear-gradient(90deg, rgba(var(--brand-primary-rgb), 0.90) 0%, rgba(var(--brand-primary-rgb), 0.56) 36%, rgba(var(--brand-primary-rgb), 0.10) 62%, rgba(var(--brand-primary-rgb), 0.42) 100%)'
                  : 'linear-gradient(90deg, rgba(var(--brand-primary-rgb), 0.86) 0%, rgba(var(--brand-primary-rgb), 0.52) 38%, rgba(var(--brand-primary-rgb), 0.16) 66%, rgba(var(--brand-primary-rgb), 0.48) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 z-10 pointer-events-none transition-all duration-500"
            style={{
              background:
                uiState.activeStep === 3
                  ? 'linear-gradient(180deg, rgba(var(--brand-primary-rgb), 0.78) 0%, rgba(var(--brand-primary-rgb), 0.18) 22%, rgba(var(--brand-primary-rgb), 0) 74%, rgba(var(--brand-primary-rgb), 0.78) 100%)'
                  : 'linear-gradient(180deg, rgba(var(--brand-primary-rgb), 0.74) 0%, rgba(var(--brand-primary-rgb), 0.16) 22%, rgba(var(--brand-primary-rgb), 0) 74%, rgba(var(--brand-primary-rgb), 0.76) 100%)',
            }}
            aria-hidden="true"
          />
        </>
      )}

      {/* Main Responsive Editorial Overlay Container */}
      <div className="relative z-30 w-full h-full max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 lg:px-16 pt-24 pb-8 md:pt-28 md:pb-12 flex flex-col justify-between select-text">
        {/* Top Row */}
        <div className={`flex flex-wrap items-baseline justify-between gap-4 border-b pb-4 ${dividerClass}`}>
          <div>
            <p className={`font-sans-luxury text-[10px] sm:text-[11px] font-light tracking-[0.26em] uppercase ${mutedTextClass}`}>
              The bench · Four-stage ring creation
            </p>
            <h2
              className="font-editorial font-light text-[22px] sm:text-[26px] md:text-[30px] tracking-[0.02em] mt-1 leading-tight transition-colors duration-300"
              style={{ color: headingInk }}
            >
              From raw titanium ore to a hand-set solitaire.
            </h2>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            {uiState.showTempHud && (
              <span
                className={`hidden sm:inline font-sans-luxury tabular-nums text-[11px] tracking-[0.2em] uppercase ${primaryTextClass}`}
                style={{ color: headingInk }}
              >
                {uiState.temperatureC.toLocaleString()} °C
              </span>
            )}
            <span className={`font-sans-luxury tabular-nums text-[11px] tracking-[0.24em] uppercase ${secondaryTextClass}`}>
              {activeStage.index} / 04
            </span>
          </div>
        </div>

        {/* Middle Row: Vertical Thermal Gauge + Active Step Copy + Right 4-Stage Switcher */}
        <div className="flex-1 flex items-center justify-between gap-6 py-4">
          <div className="flex items-start gap-5 sm:gap-7 max-w-[430px]">
            {/* Minimal Vertical Thermal Gauge */}
            <div
              className="flex flex-col items-center shrink-0 pt-1 transition-opacity duration-500"
              style={{ opacity: uiState.showTempHud || reducedMotion ? 1 : 0.42 }}
              aria-label={`Process temperature ${uiState.temperatureC} degrees Celsius`}
            >
              <span
                className={`font-sans-luxury tabular-nums text-[10px] font-medium tracking-[0.16em] ${primaryTextClass}`}
                style={accentTextStyle}
              >
                {uiState.temperatureC.toLocaleString()}°C
              </span>

              <div className={`relative w-[2px] h-28 sm:h-36 mt-3 overflow-hidden ${trackBgClass}`}>
                <div
                  className="absolute bottom-0 inset-x-0 origin-bottom will-change-transform"
                  style={{
                    height: '100%',
                    transform: `scaleY(${Math.max(0.03, tempRatio)})`,
                    background: isLightStage ? darkInkHex : '#FFFFFF',
                  }}
                />
              </div>

              <span className={`font-sans-luxury text-[9px] tracking-[0.22em] uppercase mt-2.5 [writing-mode:vertical-rl] rotate-180 ${subtleTextClass}`}>
                Ti-6Al-4V
              </span>
            </div>

            {/* Active Stage Copy — consistently aligned on the left for all four steps including Step 04 */}
            <div className="transition-all duration-500">
              <p
                className={`font-sans-luxury text-[10px] sm:text-[11px] font-normal tracking-[0.26em] uppercase ${primaryTextClass}`}
                style={accentTextStyle}
              >
                {stageDisplayLabel}
              </p>

              <h3
                className="font-editorial font-light text-[32px] sm:text-[40px] md:text-[46px] leading-[1.06] tracking-[0.02em] mt-2.5 transition-colors duration-300"
                style={{ color: headingInk }}
              >
                {stageDisplayTitle}
              </h3>

              <p className={`font-sans-luxury font-light text-[13px] sm:text-[15px] leading-[1.72] mt-4 max-w-[35ch] ${secondaryTextClass}`}>
                {activeStage.description}
              </p>

              <div className={`mt-5 pt-4 border-t ${dividerClass}`}>
                <p className={`font-sans-luxury tabular-nums text-[10px] sm:text-[11px] tracking-[0.22em] uppercase ${mutedTextClass}`}>
                  {activeStage.technicalNote}
                </p>
              </div>
            </div>
          </div>

          {/* Right Vertical 4-Stage Switcher */}
          <nav
            aria-label="Titanium manufacturing stages"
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
                  className={`group flex items-center gap-3 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-1 ${
                    useDarkGreen
                      ? 'focus-visible:ring-[#1D2F24]/70'
                      : isLightStage
                        ? 'focus-visible:ring-[var(--brand-ink)]/70'
                        : 'focus-visible:ring-white/70'
                  }`}
                >
                  <span
                    className={`font-sans-luxury text-[10px] tracking-[0.22em] uppercase transition-all duration-300 ${
                      isCurrent
                        ? `${primaryTextClass} opacity-100 translate-x-0`
                        : `${subtleTextClass} opacity-0 group-hover:opacity-90 translate-x-1 group-hover:translate-x-0`
                    }`}
                  >
                    {stage.title}
                  </span>
                  <span
                    className={`font-sans-luxury tabular-nums text-[10px] tracking-[0.2em] transition-colors ${
                      isCurrent
                        ? primaryTextClass
                        : useDarkGreen
                          ? 'text-[#1D2F24]/68 group-hover:text-[#1D2F24]'
                          : isLightStage
                            ? 'text-[var(--brand-ink)]/68 group-hover:text-[var(--brand-ink)]'
                            : isCeladon
                              ? 'text-white/85 group-hover:text-white'
                              : 'text-white/68 group-hover:text-white'
                    }`}
                  >
                    {stage.index}
                  </span>
                  <span
                    className={`block h-px transition-all duration-300 ${
                      isCurrent
                        ? useDarkGreen
                          ? 'w-7 bg-[#1D2F24]'
                          : isLightStage
                            ? 'w-7 bg-[var(--brand-ink)]'
                            : 'w-7 bg-[#FFFFFF]'
                        : useDarkGreen
                          ? 'w-3 bg-[#1D2F24]/35 group-hover:w-5 group-hover:bg-[#1D2F24]/75'
                          : isLightStage
                            ? 'w-3 bg-[var(--brand-ink)]/35 group-hover:w-5 group-hover:bg-[var(--brand-ink)]/75'
                            : isCeladon
                              ? 'w-3 bg-white/45 group-hover:w-5 group-hover:bg-white/85'
                              : 'w-3 bg-white/30 group-hover:w-5 group-hover:bg-white/65'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>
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
                      ? useDarkGreen
                        ? 'border-[#1D2F24] text-[#1D2F24]'
                        : isLightStage
                          ? 'border-[var(--brand-ink)] text-[var(--brand-ink)]'
                          : 'border-[#FFFFFF] text-white'
                      : useDarkGreen
                        ? 'border-[#1D2F24]/28 text-[#1D2F24]/72'
                        : isLightStage
                          ? 'border-[var(--brand-ink)]/28 text-[var(--brand-ink)]/72'
                          : isCeladon
                            ? 'border-white/45 text-white/90'
                            : 'border-white/28 text-white/70'
                  }`}
                >
                  {stage.index}
                </button>
              ))}
            </div>

            <p className={`hidden md:block font-sans-luxury text-[10px] font-light tracking-[0.24em] uppercase ${mutedTextClass}`}>
              {uiState.progress < 0.89
                ? 'Scroll · Raw Titanium → Liquid Melt → 3D Printing → Hand Diamond Setting → Full Preview'
                : 'Continue scrolling to explore all pieces ↓'}
            </p>

            <span className={`font-sans-luxury tabular-nums text-[10px] tracking-[0.22em] ${mutedTextClass}`}>
              {Math.round(uiState.progress * 100)}%
            </span>
          </div>

          <div className={`w-full h-px overflow-hidden ${trackBgClass}`} aria-hidden="true">
            <div
              className="h-full origin-left will-change-transform"
              style={{
                transform: `scaleX(${Math.max(0.02, uiState.progress)})`,
                background: isLightStage ? darkInkHex : '#FFFFFF',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
