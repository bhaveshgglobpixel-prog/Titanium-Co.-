import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { STORY_CHAPTERS } from './data/chapters';
import { TitaniumFinishId } from './data/titaniumFinishes';
import {
  BrandThemeId,
  applyBrandThemeToDocument,
  getBrandTheme,
  readStoredBrandTheme,
} from './data/themes';
import { ScrollExperienceState } from './types/experience';
import { ViewportMode } from './three/cameraChoreography';
import { useStore } from './context/StoreContext';
import { RingCanvas } from './components/RingCanvas';
import { EditorialTypography } from './components/EditorialTypography';
import { MinimalHeader } from './components/MinimalHeader';
import { ScrollProgressRail } from './components/ScrollProgressRail';
import { TitaniumFinishFilter } from './components/TitaniumFinishFilter';
import { HeroThemeSelector } from './components/HeroThemeSelector';
import { CollectionHorizontalGallery } from './components/CollectionHorizontalGallery';
import { TitaniumProcessSection } from './components/TitaniumProcessSection';
import { AllProductsSection } from './components/AllProductsSection';
import { TitaniumShowcaseSection } from './components/TitaniumShowcaseSection';
import { BespokeCommissionSection } from './components/BespokeCommissionSection';
import { CareAndStoriesSection } from './components/CareAndStoriesSection';
import { AtelierFooterSection } from './components/AtelierFooterSection';
import {
  AtelierInquiryDrawer,
  AtelierInquiryMode,
} from './components/AtelierInquiryDrawer';
import { StaticFallbackExperience } from './components/StaticFallbackExperience';
import { CartDrawer } from './components/CartDrawer';
import { WishlistDrawer } from './components/WishlistDrawer';
import { AccountDrawer } from './components/AccountDrawer';
import { ShopAllPage } from './components/ShopAllPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { BlogPage } from './components/BlogPage';
import { BlogArticlePage } from './components/BlogArticlePage';
import { FooterInfoPage } from './components/FooterInfoPages';
import { AtelierConciergeChat } from './components/AtelierConciergeChat';
import { TitaniumSketchLoader } from './components/TitaniumSketchLoader';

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
  const { route, navigate, cartToast, setCartOpen } = useStore();
  const trackRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const pendingSectionRef = useRef<string | null>(null);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [showIntroLoader, setShowIntroLoader] = useState(true);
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

  // Synced reactive UI telemetry for typography & progress rail
  const [uiState, setUiState] = useState({
    progress: 0,
    introProgress: 0,
    pointerX: 0,
    pointerY: 0,
  });

  // High-frequency mutable state read directly inside the Three.js render loop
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

  const isHomePage = route.page === 'home';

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

  const isInteractive3D = isHomePage && !reducedMotion && !webglUnavailable;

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

  // Subtle pointer tracking for cursor-responsive specular reflections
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

  // Lenis smooth scroll + GSAP ScrollTrigger cinematic timeline binding (Homepage only)
  useEffect(() => {
    if (!isInteractive3D || !trackRef.current) {
      setGalleryCoverRatio(0);
      return;
    }

    const lenis = new Lenis({
      lerp: 0.13,
      smoothWheel: true,
      wheelMultiplier: 1.38,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;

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

    window.addEventListener('scroll', syncHeroTrackProgress, { passive: true });
    syncHeroTrackProgress();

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

  // Execute any pending section jump after navigating back to homepage from /shop or /blog
  useEffect(() => {
    if (!isHomePage || !pendingSectionRef.current) return;
    const sectionId = pendingSectionRef.current;
    pendingSectionRef.current = null;

    const timer = window.setTimeout(() => {
      if (sectionId === 'collection' && trackRef.current) {
        handleScrollToY(trackRef.current.offsetHeight, 1.2);
        return;
      }
      const target = document.getElementById(sectionId);
      if (target) {
        const targetY = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY));
        handleScrollToY(targetY, 1.2);
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [isHomePage, handleScrollToY]);

  // Smooth jump to any normalized chapter progress (0..1) inside the Hero track
  const handleJumpToProgress = useCallback(
    (targetProgress: number) => {
      if (!isHomePage) {
        navigate('/');
        return;
      }
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(el.offsetHeight - window.innerHeight, 0);
      const targetY = Math.round(targetProgress * maxScroll);
      handleScrollToY(targetY, 1.55);
    },
    [handleScrollToY, isHomePage, navigate]
  );

  // Smoothly scroll to any lower homepage section by DOM id (even from subpages)
  const handleScrollToSection = useCallback(
    (sectionId: string) => {
      if (!isHomePage) {
        pendingSectionRef.current = sectionId;
        navigate('/');
        return;
      }
      const target = document.getElementById(sectionId);
      if (!target) return;
      const targetY = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY));
      handleScrollToY(targetY, 1.35);
    },
    [handleScrollToY, isHomePage, navigate]
  );

  // Continuously adapt MinimalHeader light/dark theme to whichever section sits behind the top bar
  useEffect(() => {
    if (!isHomePage) {
      setHeaderTheme('light');
      setActiveSectionId(route.page);
      return;
    }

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
  }, [isHomePage, isInteractive3D, route.page]);

  // Smooth jump directly to the pinned Signature Collection horizontal gallery
  const handleJumpToCollection = useCallback(() => {
    if (!isHomePage) {
      pendingSectionRef.current = 'collection';
      navigate('/');
      return;
    }
    const el = trackRef.current;
    if (!el) return;
    handleScrollToY(el.offsetHeight, 1.45);
  }, [handleScrollToY, isHomePage, navigate]);

  // Smooth return to opening hero frame
  const handleBackToTop = useCallback(() => {
    if (!isHomePage) {
      navigate('/');
      return;
    }
    handleScrollToY(0, 1.6);
  }, [handleScrollToY, isHomePage, navigate]);

  // Replay full opening emergence sequence smoothly from top
  const handleReplay = useCallback(() => {
    scrollStateRef.current.introProgress = 0;
    handleJumpToProgress(0);
  }, [handleJumpToProgress]);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglUnavailable(true);
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setShowIntroLoader(false);
  }, []);

  const activeChapterId = useMemo(
    () => getActiveChapterId(uiState.progress),
    [uiState.progress]
  );

  return (
    <div
      id="top"
      className={`relative w-full min-h-screen transition-colors duration-300 ${
        isHomePage ? 'bg-brand text-white' : 'bg-[var(--page-bg)] text-[#1A1417]'
      }`}
    >
      {showIntroLoader && (
        <TitaniumSketchLoader onComplete={handleLoaderComplete} />
      )}

      <MinimalHeader
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
        onCloseMenu={() => setMenuOpen(false)}
        onJumpToProgress={handleJumpToProgress}
        onJumpToCollection={handleJumpToCollection}
        onJumpToSection={handleScrollToSection}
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

      {route.page === 'shop' ? (
        <>
          <ShopAllPage query={route.query} onOpenInquiry={handleOpenInquiry} />
          <AtelierFooterSection
            showDispatch={false}
            onOpenInquiry={handleOpenInquiry}
            onScrollToSection={handleScrollToSection}
            onBackToTop={handleBackToTop}
          />
        </>
      ) : route.page === 'product' ? (
        <>
          <ProductDetailPage productId={route.productId} onOpenInquiry={handleOpenInquiry} />
          <AtelierFooterSection
            showDispatch={false}
            onOpenInquiry={handleOpenInquiry}
            onScrollToSection={handleScrollToSection}
            onBackToTop={handleBackToTop}
          />
        </>
      ) : route.page === 'blog' ? (
        <>
          <BlogPage />
          <AtelierFooterSection
            showDispatch={false}
            onOpenInquiry={handleOpenInquiry}
            onScrollToSection={handleScrollToSection}
            onBackToTop={handleBackToTop}
          />
        </>
      ) : route.page === 'blog-article' ? (
        <>
          <BlogArticlePage slug={route.slug} />
          <AtelierFooterSection
            showDispatch={false}
            onOpenInquiry={handleOpenInquiry}
            onScrollToSection={handleScrollToSection}
            onBackToTop={handleBackToTop}
          />
        </>
      ) : route.page === 'privacy-policy' ||
        route.page === 'faq' ||
        route.page === 'contact' ||
        route.page === 'track-order' ||
        route.page === 'our-company' ||
        route.page === 'careers' ||
        route.page === 'vision-mission' ? (
        <>
          <FooterInfoPage page={route.page} onOpenInquiry={handleOpenInquiry} />
          <AtelierFooterSection
            showDispatch={false}
            onOpenInquiry={handleOpenInquiry}
            onScrollToSection={handleScrollToSection}
            onBackToTop={handleBackToTop}
          />
        </>
      ) : !isInteractive3D ? (
        <StaticFallbackExperience
          reason={webglUnavailable ? 'no-webgl' : 'reduced-motion'}
          onEnableMotion={webglUnavailable ? undefined : () => setReducedMotion(false)}
          activeTheme={brandTheme}
          onSelectTheme={handleSelectBrandTheme}
        />
      ) : (
        <main className="relative w-full">
          {/* Act I: Scroll Track (780vh) paired with fixed viewport stage */}
          <section
            ref={trackRef}
            data-header-theme="dark"
            aria-label="The Art of Emergence"
            className="relative w-full h-[350vh]"
          >
            <div
              data-surface-tone={getBrandTheme(brandTheme).tone}
              className="fixed inset-0 z-10 w-full h-full overflow-hidden bg-brand text-[var(--brand-hero-ink)] transition-colors duration-300"
              style={{
                visibility: galleryCoverRatio >= 0.995 ? 'hidden' : 'visible',
              }}
            >
              {/* Single Continuous Unified Primary Studio Atmosphere (follows active brand theme) */}
              <div
                className="absolute inset-0 pointer-events-none transition-colors duration-300"
                style={{
                  background:
                    'radial-gradient(ellipse 76% 70% at 50% 50%, var(--brand-primary-light) 0%, var(--brand-primary) 52%, var(--brand-primary-dark) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Steps 01 -> 06: Live 3D Titanium Ring Descending Downward & Fitting onto Centered Vertical 3D Hand (z-15) */}
              <RingCanvas
                scrollStateRef={scrollStateRef}
                onWebGLUnavailable={handleWebGLUnavailable}
              />

              {/* Seamless Bottom-to-Top Primary Atmospheric Fade */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[16] h-[30vh]"
                style={{
                  background:
                    'linear-gradient(to top, var(--brand-primary-deep) 0%, rgba(var(--brand-primary-rgb), 0.86) 24%, rgba(var(--brand-primary-rgb), 0.36) 56%, rgba(var(--brand-primary-rgb), 0) 100%)',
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

              {/* Compact Editorial Theme Switcher inside Hero Section (z-30) */}
              <HeroThemeSelector
                activeTheme={brandTheme}
                onSelectTheme={handleSelectBrandTheme}
                galleryCoverRatio={galleryCoverRatio}
              />

              {/* Step 06: Interactive 10-Finish Titanium Metallurgy Colour Selector on Right Margin (z-30) */}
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

          {/* Act II: Horizontal Left-to-Right Scroll-Driven Luxury Collection Showcase with 8-Product Dynamic Progress Line */}
          <CollectionHorizontalGallery
            onBackToTop={handleBackToTop}
            onScrollToY={handleScrollToY}
            onVisibilityChange={handleGalleryVisibility}
          />

          {/* Act III: Pinned Continuous 5-Stage Titanium Metallurgy & Ring Manufacturing Experience */}
          <TitaniumProcessSection
            brandTheme={brandTheme}
            onScrollToY={handleScrollToY}
          />

          {/* Act IV: All 8 Editions — Flagship Catalog Grid with Cart Hover Interaction */}
          <AllProductsSection onOpenInquiry={handleOpenInquiry} />

          {/* Genuine Titanium Jewellery Editorial Triptych — 4 Studio Pieces Framing Center Model Portrait */}
          <TitaniumShowcaseSection brandTheme={brandTheme} />

          {/* Act V: Animated Titanium Provenance Counters */}
          <BespokeCommissionSection />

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

      {/* Global E-Commerce Drawers & Floating Atelier Concierge */}
      <CartDrawer />
      <WishlistDrawer />
      <AccountDrawer />
      <AtelierInquiryDrawer
        open={inquiryState.open}
        initialMode={inquiryState.mode}
        onClose={handleCloseInquiry}
      />
      <AtelierConciergeChat onOpenInquiry={handleOpenInquiry} />

      {/* Subtle Add-to-Cart Feedback Toast */}
      {cartToast && (
        <div
          role="status"
          aria-live="polite"
          data-surface-tone="dark"
          className="fixed bottom-5 left-5 md:bottom-7 md:left-7 z-[45] max-w-[340px] bg-[#1A1417] text-white border border-white/15 px-4 py-3 shadow-xl flex items-center justify-between gap-4"
        >
          <span className="font-sans-luxury font-light text-[12px] leading-snug">
            {cartToast}
          </span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="font-sans-luxury text-[10px] font-medium tracking-[0.2em] uppercase text-white underline underline-offset-4 shrink-0 cursor-pointer"
          >
            View Cart
          </button>
        </div>
      )}
    </div>
  );
}
