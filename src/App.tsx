import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { STORY_CHAPTERS } from './data/chapters';
import { TitaniumFinishId, getTitaniumFinish } from './data/titaniumFinishes';
import {
  BrandThemeId,
  applyBrandThemeToDocument,
  readStoredBrandTheme,
} from './data/themes';
import { ScrollExperienceState } from './types/experience';
import { ViewportMode } from './three/cameraChoreography';
import { RingCanvas } from './components/RingCanvas';
import { EditorialTypography } from './components/EditorialTypography';
import { MinimalHeader } from './components/MinimalHeader';
import { ScrollProgressRail } from './components/ScrollProgressRail';
import { TitaniumFinishFilter } from './components/TitaniumFinishFilter';
import { HeroThemeSelector } from './components/HeroThemeSelector';
import { CollectionHorizontalGallery } from './components/CollectionHorizontalGallery';
import { TitaniumProcessSection } from './components/TitaniumProcessSection';
import { AllProductsSection } from './components/AllProductsSection';
import { BespokeCommissionSection } from './components/BespokeCommissionSection';
import { CareAndStoriesSection } from './components/CareAndStoriesSection';
import { AtelierFooterSection } from './components/AtelierFooterSection';
import {
  AtelierInquiryDrawer,
  AtelierInquiryMode,
} from './components/AtelierInquiryDrawer';
import { StaticFallbackExperience } from './components/StaticFallbackExperience';

gsap.registerPlugin(ScrollTrigger);

function getViewportMode(width: number): ViewportMode {
  if (width < 768) return 'mobile';
  if (width < 1120) return 'tablet';
  return 'desktop';
}

function getActiveChapterId(progress: number): string {
  for (let i = STORY_CHAPTERS.length - 1; i >= 0; i--) {
    const ch = STORY_CHAPTERS[i];
    if (progress >= ch.range[0] - 0.015) {
      return ch.id;
    }
  }
  return STORY_CHAPTERS[0].id;
}

export default function App() {
  const trackRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedFinish, setSelectedFinish] = useState<TitaniumFinishId>('natural');
  const [brandTheme, setBrandTheme] = useState<BrandThemeId>(() => readStoredBrandTheme());
  const [galleryCoverRatio, setGalleryCoverRatio] = useState(0);
  const [headerTheme, setHeaderTheme] = useState<'dark' | 'light'>('dark');
  const [activeSectionId, setActiveSectionId] = useState<string>('hero');
  const [inquiryState, setInquiryState] = useState<{
    open: boolean;
    mode: AtelierInquiryMode;
  }>({ open: false, mode: 'custom' });
  const [viewportMode, setViewportMode] = useState<ViewportMode>(() =>
    typeof window === 'undefined' ? 'desktop' : getViewportMode(window.innerWidth)
  );

  // Synced reactive UI telemetry for typography, hand layer & progress rail
  const [uiState, setUiState] = useState({
    progress: 0,
    introProgress: 0,
    pointerX: 0,
    pointerY: 0,
  });

  // High-frequency mutable state read directly inside the Three.js render loop (zero React overhead)
  const scrollStateRef = useRef<ScrollExperienceState>({
    targetProgress: 0,
    currentProgress: 0,
    introProgress: 0,
    pointerX: 0,
    pointerY: 0,
    viewportMode: typeof window === 'undefined' ? 'desktop' : getViewportMode(window.innerWidth),
    selectedFinish: 'natural',
    brandTheme: readStoredBrandTheme(),
  });

  useEffect(() => {
    scrollStateRef.current.brandTheme = brandTheme;
    applyBrandThemeToDocument(brandTheme);
  }, [brandTheme]);

  const handleSelectBrandTheme = useCallback((themeId: BrandThemeId) => {
    scrollStateRef.current.brandTheme = themeId;
    applyBrandThemeToDocument(themeId);
    setBrandTheme(themeId);
  }, []);

  const handleSelectFinish = useCallback((finishId: TitaniumFinishId) => {
    scrollStateRef.current.selectedFinish = finishId;
    setSelectedFinish(finishId);
  }, []);

  const handleGalleryVisibility = useCallback((_lightHeader: boolean, coverRatio: number) => {
    setGalleryCoverRatio((prev) =>
      Math.abs(prev - coverRatio) < 0.008 ? prev : coverRatio
    );
  }, []);

  const handleOpenInquiry = useCallback((mode: AtelierInquiryMode) => {
    setInquiryState({ open: true, mode });
  }, []);

  const handleCloseInquiry = useCallback(() => {
    setInquiryState((prev) => ({ ...prev, open: false }));
  }, []);

  const isInteractive3D = !reducedMotion && !webglUnavailable;

  // Responsive viewport mode detection
  useEffect(() => {
    const onResize = () => {
      const next = getViewportMode(window.innerWidth);
      scrollStateRef.current.viewportMode = next;
      setViewportMode(next);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Listen to OS reduced-motion preference changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Subtle pointer tracking for cursor-responsive specular reflections & parallax
  useEffect(() => {
    if (!isInteractive3D) return;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      scrollStateRef.current.pointerX = Math.max(-1, Math.min(1, nx));
      scrollStateRef.current.pointerY = Math.max(-1, Math.min(1, ny));
    };
    const onPointerLeave = () => {
      scrollStateRef.current.pointerX = 0;
      scrollStateRef.current.pointerY = 0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [isInteractive3D]);

  // Lenis smooth scroll + GSAP ScrollTrigger cinematic timeline binding
  useEffect(() => {
    if (!isInteractive3D || !trackRef.current) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.88,
      touchMultiplier: 1.15,
    });
    lenisRef.current = lenis;

    // Compute Hero 0..1 progress strictly from the 780vh Hero track (ignoring the bottom Collection track)
    const syncHeroTrackProgress = () => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(el.offsetHeight - window.innerHeight, 1);
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const raw = Math.max(0, Math.min(1, scrollTop / maxScroll));
      scrollStateRef.current.targetProgress = raw;
    };

    lenis.on('scroll', () => {
      ScrollTrigger.update();
      syncHeroTrackProgress();
    });

    const gsapTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(gsapTick);
    gsap.ticker.lagSmoothing(0);

    const trigger = ScrollTrigger.create({
      trigger: trackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollStateRef.current.targetProgress = self.progress;
      },
    });

    // Native scroll fallback guarantees immediate response on scrollbar drag, touch, and keyboard
    window.addEventListener('scroll', syncHeroTrackProgress, { passive: true });
    syncHeroTrackProgress();

    // Coalesced UI sync loop — only updates React state when damped values change noticeably
    let rafId = 0;
    let lastP = -1;
    let lastIntro = -1;
    let lastPx = 0;
    let lastPy = 0;

    const syncUi = () => {
      const s = scrollStateRef.current;
      const pDiff = Math.abs(s.currentProgress - lastP);
      const introDiff = Math.abs(s.introProgress - lastIntro);
      const ptrDiff = Math.abs(s.pointerX - lastPx) + Math.abs(s.pointerY - lastPy);

      if (pDiff > 0.0004 || introDiff > 0.002 || ptrDiff > 0.015) {
        lastP = s.currentProgress;
        lastIntro = s.introProgress;
        lastPx = s.pointerX;
        lastPy = s.pointerY;
        setUiState({
          progress: s.currentProgress,
          introProgress: s.introProgress,
          pointerX: s.pointerX,
          pointerY: s.pointerY,
        });
      }
      rafId = requestAnimationFrame(syncUi);
    };
    rafId = requestAnimationFrame(syncUi);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', syncHeroTrackProgress);
      trigger.kill();
      gsap.ticker.remove(gsapTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isInteractive3D]);

  // Smoothly scroll to an absolute document Y coordinate using Lenis when active
  const handleScrollToY = useCallback((targetY: number, duration = 1.25) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, {
        duration,
        easing: (t: number) => 1 - Math.pow(1 - t, 4),
      });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  // Smooth jump to any normalized chapter progress (0..1) inside the Hero track
  const handleJumpToProgress = useCallback(
    (targetProgress: number) => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(el.offsetHeight - window.innerHeight, 0);
      const targetY = Math.round(targetProgress * maxScroll);
      handleScrollToY(targetY, 1.55);
    },
    [handleScrollToY]
  );

  // Smoothly scroll to any lower section by DOM id
  const handleScrollToSection = useCallback(
    (sectionId: string) => {
      const target = document.getElementById(sectionId);
      if (!target) return;
      const targetY = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY));
      handleScrollToY(targetY, 1.35);
    },
    [handleScrollToY]
  );

  // Continuously adapt MinimalHeader light/dark theme to whichever section sits behind the top bar
  useEffect(() => {
    if (!isInteractive3D) {
      setHeaderTheme('dark');
      return;
    }

    let rafId = 0;
    const evaluateHeaderTheme = () => {
      rafId = 0;
      const themedSections = document.querySelectorAll<HTMLElement>('[data-header-theme]');
      let nextTheme: 'dark' | 'light' = 'dark';
      let nextSectionId = 'hero';
      const probeY = 44;

      for (let i = 0; i < themedSections.length; i++) {
        const rect = themedSections[i].getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          const val = themedSections[i].getAttribute('data-header-theme');
          nextTheme = val === 'light' ? 'light' : 'dark';
          nextSectionId = themedSections[i].id || 'hero';
          break;
        }
      }
      setHeaderTheme((prev) => (prev === nextTheme ? prev : nextTheme));
      setActiveSectionId((prev) => (prev === nextSectionId ? prev : nextSectionId));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(evaluateHeaderTheme);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    evaluateHeaderTheme();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isInteractive3D]);

  // Smooth jump directly to the pinned Signature Collection horizontal gallery
  const handleJumpToCollection = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    handleScrollToY(el.offsetHeight, 1.45);
  }, [handleScrollToY]);

  // Smooth return to opening hero frame from bottom collection
  const handleBackToTop = useCallback(() => {
    handleScrollToY(0, 1.6);
  }, [handleScrollToY]);

  // Replay full opening emergence sequence smoothly from top
  const handleReplay = useCallback(() => {
    scrollStateRef.current.introProgress = 0;
    handleJumpToProgress(0);
  }, [handleJumpToProgress]);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglUnavailable(true);
  }, []);

  const activeChapterId = useMemo(
    () => getActiveChapterId(uiState.progress),
    [uiState.progress]
  );

  return (
    <div id="top" className="relative w-full min-h-screen bg-brand text-white transition-colors duration-300">
      <MinimalHeader
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
        onCloseMenu={() => setMenuOpen(false)}
        onJumpToProgress={handleJumpToProgress}
        onJumpToCollection={isInteractive3D ? handleJumpToCollection : undefined}
        onJumpToSection={isInteractive3D ? handleScrollToSection : undefined}
        onOpenInquiry={handleOpenInquiry}
        activeChapterId={activeChapterId}
        activeSectionId={activeSectionId}
        reducedMotion={reducedMotion}
        surfaceTheme={headerTheme}
        onToggleReducedMotion={() => {
          setMenuOpen(false);
          setReducedMotion((prev) => !prev);
        }}
      />

      {!isInteractive3D ? (
        <StaticFallbackExperience
          reason={webglUnavailable ? 'no-webgl' : 'reduced-motion'}
          onEnableMotion={webglUnavailable ? undefined : () => setReducedMotion(false)}
          activeTheme={brandTheme}
          onSelectTheme={handleSelectBrandTheme}
        />
      ) : (
        <main className="relative w-full">
          {/* Act I: Scroll Track (780vh) paired with a rock-solid fixed viewport stage for zero sticky breakages */}
          <section
            ref={trackRef}
            data-header-theme="dark"
            aria-label="The Art of Emergence"
            className="relative w-full h-[780vh]"
          >
            <div
              className="fixed inset-0 z-10 w-full h-full overflow-hidden bg-brand transition-colors duration-300"
              style={{
                visibility: galleryCoverRatio >= 0.995 ? 'hidden' : 'visible',
              }}
            >
              {/* Single Continuous Unified Primary Studio Atmosphere */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse 76% 70% at 50% 50%, var(--brand-primary-light) 0%, var(--brand-primary) 52%, var(--brand-primary-dark) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Subtle Shadow-Free Luminous Ambient Wash responding live to the Titanium Finish Filter */}
              {uiState.progress >= 0.78 && (
                <div
                  className="absolute inset-0 z-10 pointer-events-none transition-colors duration-500 mix-blend-soft-light"
                  style={{
                    opacity: Math.max(0, Math.min(1, (uiState.progress - 0.8) / 0.14)),
                    background: `radial-gradient(ellipse 62% 72% at 50% 52%, ${getTitaniumFinish(selectedFinish).stageFilterRgba} 0%, transparent 72%)`,
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Steps 01 -> 06: Live 3D Titanium Ring Descending Downward & Fitting onto Centered Vertical 3D Hand (z-15) */}
              <RingCanvas
                scrollStateRef={scrollStateRef}
                onWebGLUnavailable={handleWebGLUnavailable}
              />

              {/* Seamless Bottom-to-Top Primary Atmospheric Fade (zero hard cut at bottom edge or rising wrist) */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[16] h-[30vh]"
                style={{
                  background:
                    'linear-gradient(to top, var(--brand-primary-deep) 0%, rgba(var(--brand-primary-dark-rgb), 0.86) 24%, rgba(var(--brand-primary-rgb), 0.36) 56%, rgba(var(--brand-primary-rgb), 0) 100%)',
                }}
                aria-hidden="true"
              />

              {/* 6-Step Alternating Side Editorial Typography Aligned to Header Margin Grid (z-20) */}
              <EditorialTypography
                progress={uiState.progress}
                introProgress={uiState.introProgress}
                viewportMode={viewportMode}
                onReplay={handleReplay}
              />

              {/* Compact 3-Colour Theme Switcher inside Hero Section (z-30) */}
              <HeroThemeSelector
                activeTheme={brandTheme}
                onSelectTheme={handleSelectBrandTheme}
                galleryCoverRatio={galleryCoverRatio}
              />

              {/* Step 06: Interactive Titanium Metallurgy Color Filter Selector on Right Margin (z-30) */}
              <TitaniumFinishFilter
                progress={uiState.progress}
                viewportMode={viewportMode}
                selectedFinish={selectedFinish}
                onSelectFinish={handleSelectFinish}
                onReplay={handleReplay}
                galleryCoverRatio={galleryCoverRatio}
              />
            </div>

            {/* Discreet 6-Step Architectural Progress Rail & Opening/Final Scroll Cues */}
            <ScrollProgressRail
              progress={uiState.progress}
              introProgress={uiState.introProgress}
              activeChapterId={activeChapterId}
              onJumpToProgress={handleJumpToProgress}
              galleryCoverRatio={galleryCoverRatio}
            />
          </section>

          {/* Act II: Next-Level Horizontal Left-to-Right Scroll-Driven Luxury Collection Showcase */}
          <CollectionHorizontalGallery
            onBackToTop={handleBackToTop}
            onScrollToY={handleScrollToY}
            onVisibilityChange={handleGalleryVisibility}
          />

          {/* Act III: Pinned Continuous 5-Stage Titanium Metallurgy & Ring Forging Experience */}
          <TitaniumProcessSection
            brandTheme={brandTheme}
            onOpenInquiry={handleOpenInquiry}
            onScrollToY={handleScrollToY}
          />

          {/* Act IV (Middle Flagship): All 8 Editions — U.S. Luxury Catalog Grid with Filters, 3D Hover & Shopping Bag */}
          <AllProductsSection onOpenInquiry={handleOpenInquiry} />

          {/* Act V: Bespoke Commissions (Sketch to Hand) + Animated Titanium Provenance Counters */}
          <BespokeCommissionSection onOpenInquiry={handleOpenInquiry} />

          {/* Act V: Lifetime Care & Repairs + Verified Collector Notes */}
          <CareAndStoriesSection onOpenInquiry={handleOpenInquiry} />

          {/* Act VI: Monthly Bench Letter Dispatch + SoHo Atelier Invitation & Signature Burgundy Footer */}
          <AtelierFooterSection
            onOpenInquiry={handleOpenInquiry}
            onScrollToSection={handleScrollToSection}
            onBackToTop={handleBackToTop}
          />
        </main>
      )}

      {/* Interactive Bespoke Commission & SoHo Studio Visit Drawer */}
      <AtelierInquiryDrawer
        open={inquiryState.open}
        initialMode={inquiryState.mode}
        onClose={handleCloseInquiry}
      />
    </div>
  );
}
