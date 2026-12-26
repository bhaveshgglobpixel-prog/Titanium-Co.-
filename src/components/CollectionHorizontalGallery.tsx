import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CollectionPiece, SIGNATURE_RING_SHOWCASE } from '../data/collection';
import { PRODUCT_MODEL_IMAGES as MODEL_PREVIEW_BY_ID } from '../data/productModelImages';
import { useStore } from '../context/StoreContext';

interface CollectionHorizontalGalleryProps {
  onBackToTop?: () => void;
  onScrollToY?: (targetY: number) => void;
  onVisibilityChange?: (isWhiteHeaderActive: boolean, coverRatio: number) => void;
}

/**
 * Scroll-Driven Horizontal Left-to-Right Luxury Titanium Ring Gallery.
 *
 * - Dedicated 8-piece Grade-5 Titanium collection rendered as clean floating
 *   studio cutouts across seamless full-height architectural hairline bays.
 * - Scroll-linked thin progress line flanked by minimalist prev/next arrows,
 *   progressing smoothly from 1/8 (Product 1) to full 8/8 completion (Product 8)
 *   and reversing cleanly when scrolling backwards.
 */
export const CollectionHorizontalGallery: React.FC<CollectionHorizontalGalleryProps> = ({
  onScrollToY,
  onVisibilityChange,
}) => {
  const { addToCart, navigate, wishlistIds, toggleWishlist } = useStore();
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const itemImageRefs = useRef<(HTMLImageElement | null)[]>([]);
  const itemTiltRefs = useRef<(HTMLDivElement | null)[]>([]);
  const itemSheenRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedPiece, setSelectedPiece] = useState<CollectionPiece | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const drawerCloseTimerRef = useRef<number | null>(null);
  const drawerOpenRafRef = useRef<number | null>(null);

  const onVisibilityChangeRef = useRef(onVisibilityChange);
  onVisibilityChangeRef.current = onVisibilityChange;

  const openPiece = useCallback((piece: CollectionPiece) => {
    if (drawerCloseTimerRef.current !== null) {
      window.clearTimeout(drawerCloseTimerRef.current);
      drawerCloseTimerRef.current = null;
    }
    if (drawerOpenRafRef.current !== null) {
      cancelAnimationFrame(drawerOpenRafRef.current);
    }
    setSelectedPiece(piece);
    setSelectedSize(piece.sizes[0] ?? '');
    setAddedFeedback(false);
    setIsDrawerOpen(false);
    drawerOpenRafRef.current = requestAnimationFrame(() => {
      drawerOpenRafRef.current = requestAnimationFrame(() => {
        setIsDrawerOpen(true);
        drawerOpenRafRef.current = null;
      });
    });
  }, []);

  const closePiece = useCallback(() => {
    if (drawerOpenRafRef.current !== null) {
      cancelAnimationFrame(drawerOpenRafRef.current);
      drawerOpenRafRef.current = null;
    }
    setIsDrawerOpen(false);
    setAddedFeedback(false);
    if (drawerCloseTimerRef.current !== null) {
      window.clearTimeout(drawerCloseTimerRef.current);
    }
    drawerCloseTimerRef.current = window.setTimeout(() => {
      setSelectedPiece(null);
      drawerCloseTimerRef.current = null;
    }, 300);
  }, []);

  useEffect(() => {
    return () => {
      if (drawerCloseTimerRef.current !== null) {
        window.clearTimeout(drawerCloseTimerRef.current);
      }
      if (drawerOpenRafRef.current !== null) {
        cancelAnimationFrame(drawerOpenRafRef.current);
      }
    };
  }, []);

  // Close drawer on Escape
  useEffect(() => {
    if (!selectedPiece) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePiece();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPiece, closePiece]);

  // Crisp Scroll-Driven Horizontal Translation + Inner Parallax + Velocity Micro-Tilt Loop
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    let rafId = 0;
    let currentProgress = 0;
    let currentX = 0;
    let lastActiveIdx = 0;
    let lastHeaderWhite = false;
    let lastCoverRatio = -1;
    let lastTime = performance.now();

    const count = SIGNATURE_RING_SHOWCASE.length;
    const baseStepScale = 1 / count; // 1/8 = 0.125 when Product 1 is active

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;

      const rect = section.getBoundingClientRect();
      const vh = Math.max(window.innerHeight, 1);
      const vw = Math.max(window.innerWidth, 1);

      const coverRatio = Math.max(0, Math.min(1, (vh - rect.top) / vh));
      const isWhiteHeader = rect.top <= 48;

      if (
        isWhiteHeader !== lastHeaderWhite ||
        Math.abs(coverRatio - lastCoverRatio) > 0.01
      ) {
        lastHeaderWhite = isWhiteHeader;
        lastCoverRatio = coverRatio;
        onVisibilityChangeRef.current?.(isWhiteHeader, coverRatio);
      }

      // Exact horizontal progress (0..1) with zero dead buffer at entry or exit
      const scrollableDistance = Math.max(section.offsetHeight - vh, 1);
      const rawProgress = Math.max(0, Math.min(1, -rect.top / scrollableDistance));

      // Responsive luxury exponential inertia
      const dampFactor = 1 - Math.exp(-11.5 * dt);
      currentProgress += (rawProgress - currentProgress) * dampFactor;

      const maxTranslate = Math.max(track.scrollWidth - vw, 0);
      const targetX = currentProgress * maxTranslate;
      const velocityPx = targetX - currentX;
      currentX += velocityPx * Math.min(1, dampFactor * 1.15);

      track.style.transform = `translate3d(${(-currentX).toFixed(2)}px, 0, 0)`;

      // Dynamic 8-product scroll-linked progress line:
      // Starts cleanly at 1/8 (Product 01) and fills smoothly to 8/8 (100% at Product 08), reversing smoothly on scroll back.
      if (progressBarRef.current) {
        const lineScale = Math.min(1, Math.max(baseStepScale, baseStepScale + currentProgress * (1 - baseStepScale)));
        progressBarRef.current.style.transform = `scaleX(${lineScale.toFixed(4)})`;
      }

      const clampedTilt = Math.max(-2.2, Math.min(2.2, -velocityPx * 0.011));
      const bayWidth = track.scrollWidth / count;

      for (let i = 0; i < count; i++) {
        const img = itemImageRefs.current[i];
        if (!img) continue;

        const bayCenterScreenX = i * bayWidth + bayWidth * 0.5 - currentX;
        const normFromCenter = (bayCenterScreenX - vw * 0.5) / Math.max(vw * 0.68, 1);
        const clampedNorm = Math.max(-1.35, Math.min(1.35, normFromCenter));

        const innerShiftX = -clampedNorm * 20;
        const centerProximity = Math.max(0, 1 - Math.abs(clampedNorm));
        const arcLiftY = -centerProximity * 10;
        const turnY = -clampedNorm * 8;
        const focusScale = 0.95 + centerProximity * 0.07;

        img.style.transform = `perspective(900px) translate3d(${innerShiftX.toFixed(2)}px, ${arcLiftY.toFixed(2)}px, 0) rotateY(${turnY.toFixed(2)}deg) rotateZ(${clampedTilt.toFixed(2)}deg) scale(${focusScale.toFixed(4)})`;
      }

      const nextIdx = Math.min(
        count - 1,
        Math.max(0, Math.round(currentProgress * (count - 1)))
      );
      if (nextIdx !== lastActiveIdx) {
        lastActiveIdx = nextIdx;
        setActiveIndex(nextIdx);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Magnetic 3D hover tilt & specular sheen tracker per ring bay
  const handleBayPointerMove = useCallback(
    (idx: number, e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'touch') return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;

      const tiltEl = itemTiltRefs.current[idx];
      if (tiltEl) {
        tiltEl.style.transform = `perspective(900px) translate3d(${(nx * 14).toFixed(1)}px, ${(ny * 10 - 18).toFixed(1)}px, 0) rotateX(${(-ny * 12).toFixed(2)}deg) rotateY(${(nx * 14).toFixed(2)}deg) scale(1.1)`;
      }

      const sheenEl = itemSheenRefs.current[idx];
      if (sheenEl) {
        sheenEl.style.opacity = '1';
        sheenEl.style.transform = `translate3d(${(nx * 36).toFixed(1)}%, ${(ny * 36).toFixed(1)}%, 0)`;
      }
    },
    []
  );

  const handleBayPointerLeave = useCallback((idx: number) => {
    setHoveredIdx((prev) => (prev === idx ? null : prev));
    const tiltEl = itemTiltRefs.current[idx];
    if (tiltEl) {
      tiltEl.style.transform =
        'perspective(900px) translate3d(0px, 0px, 0) rotateX(0deg) rotateY(0deg) scale(1)';
    }
    const sheenEl = itemSheenRefs.current[idx];
    if (sheenEl) {
      sheenEl.style.opacity = '0';
    }
  }, []);

  // Step cleanly to any ring index
  const scrollToPieceIndex = useCallback(
    (targetIdx: number) => {
      const section = sectionRef.current;
      if (!section) return;
      const count = SIGNATURE_RING_SHOWCASE.length;
      const clamped = Math.max(0, Math.min(count - 1, targetIdx));
      const ratio = clamped / (count - 1);
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(section.offsetHeight - window.innerHeight, 1);
      const targetScrollY = Math.round(sectionTop + ratio * scrollable);
      if (onScrollToY) {
        onScrollToY(targetScrollY);
      } else {
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      }
    },
    [onScrollToY]
  );

  const handleAddToBag = useCallback(() => {
    if (!selectedPiece) return;
    addToCart(selectedPiece, { size: selectedSize || selectedPiece.sizes[0] });
    setAddedFeedback(true);
  }, [addToCart, selectedPiece, selectedSize]);

  const activePiece = SIGNATURE_RING_SHOWCASE[activeIndex] ?? SIGNATURE_RING_SHOWCASE[0];

  return (
    <section
      id="collection"
      data-header-theme="light"
      ref={sectionRef}
      aria-label="Titanium & Co. Signature Ring Collection"
      className="relative z-20 w-full h-[245vh] bg-white text-[#1A1417] border-t border-[var(--brand-surface-tint)]/70"
    >
      {/* Full-Viewport Sticky Museum Ring Stage — Zero Empty Vertical Gaps */}
      <div className="sticky top-0 w-full h-dvh overflow-hidden bg-white flex flex-col pt-16 md:pt-20">
        {/* Seamless Edge-to-Edge Horizontal Ring Bays Track */}
        <div className="relative flex-1 min-h-0 w-full overflow-hidden border-t border-[#EAEAEA]">
          <div
            ref={trackRef}
            className="flex h-full w-max gap-0 will-change-transform"
          >
            {SIGNATURE_RING_SHOWCASE.map((piece, idx) => {
              const isHovered = hoveredIdx === idx;
              const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
              const modelImage = MODEL_PREVIEW_BY_ID[piece.id];
              const isModelView = Boolean(modelImage) && isHovered;

              return (
                <article
                  key={piece.id}
                  onClick={() => openPiece(piece)}
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onPointerMove={(e) => handleBayPointerMove(idx, e)}
                  onPointerLeave={() => handleBayPointerLeave(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      handleBayPointerLeave(idx);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openPiece(piece);
                    }
                  }}
                  aria-label={`${piece.name}, ${piece.priceFormatted} — Inspect titanium piece`}
                  className={`group relative flex flex-col justify-between h-full w-[86vw] sm:w-[50vw] lg:w-[33.3333vw] shrink-0 bg-white border-r border-[#EAEAEA] px-7 md:px-10 py-6 md:py-8 overflow-hidden cursor-pointer transition-[background-color,opacity] duration-500 ease-out hover:bg-[var(--brand-surface-tint)]/18 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand ${
                    isDimmed ? 'opacity-65' : 'opacity-100'
                  }`}
                >
                  {/* Full-Area Editorial Model Portrait Layer (Edge-to-edge on desktop/fullscreen hover) */}
                  {modelImage && (
                    <div
                      aria-hidden={!isModelView}
                      className={`pointer-events-none absolute inset-0 z-[5] bg-[var(--brand-surface-tint)]/18 transition-opacity duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isModelView ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <img
                        src={modelImage}
                        alt={`Model wearing ${piece.name}`}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        className="w-full h-full object-contain lg:object-cover object-center select-none"
                      />
                      {/* Soft feathered light scrims so overlaid index, label, title, price, spec & action stay crisp and readable */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[18%]"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.56) 52%, rgba(255,255,255,0) 100%)',
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%]"
                        style={{
                          background:
                            'linear-gradient(0deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.88) 44%, rgba(255,255,255,0.42) 76%, rgba(255,255,255,0) 100%)',
                        }}
                      />
                    </div>
                  )}

                  {/* Cursor-Tracking Soft Studio Light Sheen (Hover Only) */}
                  <div
                    ref={(el) => {
                      itemSheenRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-16 z-[6] opacity-0 transition-opacity duration-500 will-change-transform"
                    style={{
                      background:
                        'radial-gradient(circle 240px at 50% 48%, rgba(var(--brand-primary-rgb), 0.055) 0%, rgba(255, 255, 255, 0) 70%)',
                    }}
                  />

                  {/* Top Row: Quiet Index Always Present · Category Slides In Only on Hover */}
                  <div className="relative z-20 flex items-center justify-between text-[11px] font-sans-luxury font-light tracking-[0.26em] uppercase">
                    <span
                      className={`tabular-nums transition-colors duration-300 ${
                        isHovered ? 'text-brand font-medium' : 'text-[#A0969B]'
                      }`}
                    >
                      {piece.index}
                    </span>

                    <span className="text-[#3E363A] font-normal opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-400 ease-out">
                      {isModelView ? 'On Model' : piece.category}
                    </span>
                  </div>

                  {/* Center Stage: Floating Titanium Cutout (Smoothly fades away to reveal the full-area model portrait on hover) */}
                  <div className="relative z-10 flex-1 flex items-center justify-center">
                    {/* Expanding Architectural Double-Orbit Halo (Appears on Hover, dims in Model View) */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute w-[250px] h-[250px] sm:w-[280px] sm:h-[280px] lg:w-[300px] lg:h-[300px] flex items-center justify-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isModelView
                          ? 'opacity-0 scale-90'
                          : 'opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100'
                      }`}
                    >
                      <div className="absolute inset-0 rounded-full border border-brand/14 border-dashed animate-orbit-slow" />
                      <div className="absolute inset-4 rounded-full border border-brand/10" />
                      <div
                        className="absolute inset-8 rounded-full"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(var(--brand-primary-rgb), 0.08) 0%, rgba(255, 255, 255, 0) 72%)',
                        }}
                      />
                    </div>

                    {/* 3D Magnetic Hover Tilt & Levitation Wrapper (Product Cutout) */}
                    <div
                      ref={(el) => {
                        itemTiltRefs.current[idx] = el;
                      }}
                      className={`relative w-full max-w-[260px] sm:max-w-[295px] lg:max-w-[330px] aspect-square flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                        isModelView ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'
                      }`}
                    >
                      {failedImages[piece.id] ? (
                        <div className="w-40 h-40 rounded-full border border-[var(--brand-surface-tint)] bg-[var(--brand-surface-tint)]/25 flex flex-col items-center justify-center text-center p-4">
                          <span className="font-editorial text-[18px] text-brand">
                            {piece.name}
                          </span>
                          <span className="font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#7A7175] mt-1">
                            Grade-5 Titanium
                          </span>
                        </div>
                      ) : (
                        <img
                          ref={(el) => {
                            itemImageRefs.current[idx] = el;
                          }}
                          src={piece.image}
                          alt={`${piece.name} — ${piece.material}`}
                          referrerPolicy="no-referrer"
                          loading="eager"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [piece.id]: true }))
                          }
                          className="w-full h-full object-contain select-none will-change-transform drop-shadow-[0_14px_20px_rgba(26,20,23,0.10)] transition-[filter] duration-500 group-hover:drop-shadow-[0_26px_30px_rgba(var(--brand-primary-rgb),0.18)]"
                        />
                      )}
                    </div>
                  </div>

                  {/* Bottom Hover-Only Editorial Curtain: Name, Price, Spec & Inspect Action Reveal Strictly on Hover / Focus */}
                  <div className="relative z-20 min-h-[112px] flex flex-col items-center justify-end text-center">
                    {/* Expanding Architectural Hairline Rule */}
                    <div
                      aria-hidden="true"
                      className="w-12 h-px bg-brand/55 mb-4 scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100 group-focus-visible:scale-x-100 group-focus-visible:opacity-100 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />

                    {/* Ring Name — Staggered Rise on Hover */}
                    <h2 className="font-editorial font-normal text-[24px] md:text-[27px] text-[#1A1417] tracking-[0.025em] leading-tight opacity-0 translate-y-5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-450 delay-75 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      {piece.name}
                    </h2>

                    {/* Tabular Price & Titanium Detail — Staggered Rise on Hover */}
                    <div className="mt-1.5 flex items-center justify-center gap-2.5 font-sans-luxury font-normal text-[13px] md:text-[14px] text-[#3E363A] opacity-0 translate-y-5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-450 delay-150 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      <span className="tabular-nums font-medium text-brand">
                        {piece.priceFormatted}
                      </span>
                      <span className="text-[#9E9499]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[11px] font-normal tracking-[0.08em] text-[#4F474B] truncate max-w-[200px]">
                        {piece.weight} · Ti-6Al-4V
                      </span>
                    </div>

                    {/* Inspect Piece Action */}
                    <span className="mt-3.5 inline-flex items-center gap-2.5 font-sans-luxury text-[10px] font-medium tracking-[0.26em] uppercase text-brand opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-450 delay-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      <span>Inspect Piece</span>
                      <span
                        className="inline-flex items-center transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      >
                        <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
                          <path
                            d="M1 6H14.5M10.5 2L14.5 6L10.5 10"
                            stroke="currentColor"
                            strokeWidth="1.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Refined Dynamic 8-Product Scroll-Linked Progress Line Rail (Only Arrows + Line) */}
        <div className="relative z-10 w-full border-t border-[#EAEAEA] bg-white shrink-0">
          <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 lg:px-16 h-16 md:h-[72px] flex items-center justify-center">
            {/* Centered Thin Horizontal Progress Line Flanked by Left & Right Chevrons */}
            <div className="w-full max-w-[740px] flex items-center gap-4 sm:gap-6 md:gap-8">
              <button
                type="button"
                onClick={() => scrollToPieceIndex(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Previous piece"
                className="inline-flex items-center justify-center w-9 h-9 text-[#1A1417] hover:text-brand disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand shrink-0"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path
                    d="M11.5 3.5L6 9L11.5 14.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Clickable Thin Architectural Track with Smooth Scroll-Linked Fill */}
              <div
                className="relative flex-1 py-3 cursor-pointer group/bar"
                role="slider"
                aria-label="Collection scroll progress"
                aria-valuemin={1}
                aria-valuemax={SIGNATURE_RING_SHOWCASE.length}
                aria-valuenow={activeIndex + 1}
                aria-valuetext={`${activePiece.name} (${activeIndex + 1} of ${SIGNATURE_RING_SHOWCASE.length})`}
                tabIndex={0}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
                  const targetIdx = Math.min(
                    SIGNATURE_RING_SHOWCASE.length - 1,
                    Math.floor(ratio * SIGNATURE_RING_SHOWCASE.length)
                  );
                  scrollToPieceIndex(targetIdx);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    scrollToPieceIndex(activeIndex + 1);
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    scrollToPieceIndex(activeIndex - 1);
                  }
                }}
              >
                <div className="relative w-full h-[1.5px] bg-[var(--brand-surface-tint)]/70 overflow-hidden">
                  <div
                    ref={progressBarRef}
                    className="absolute inset-0 bg-[#1A1417] origin-left will-change-transform transition-colors duration-200 group-hover/bar:bg-brand"
                    style={{ transform: `scaleX(${(1 / SIGNATURE_RING_SHOWCASE.length).toFixed(4)})` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => scrollToPieceIndex(activeIndex + 1)}
                disabled={activeIndex === SIGNATURE_RING_SHOWCASE.length - 1}
                aria-label="Next piece"
                className="inline-flex items-center justify-center w-9 h-9 text-[#1A1417] hover:text-brand disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand shrink-0"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path
                    d="M6.5 3.5L12 9L6.5 14.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Serene Atelier Ring Inspection Drawer */}
      {selectedPiece && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPiece.name}
          className={`fixed inset-0 z-50 flex justify-end bg-brand/45 transition-opacity duration-300 ease-out ${
            isDrawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={closePiece}
        >
          <div
            className={`relative w-full max-w-[460px] h-full bg-white text-[#1A1417] border-l border-[#EAEAEA] flex flex-col justify-between overflow-y-auto px-7 md:px-10 py-8 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              {/* Drawer Header */}
              <div className="sticky top-0 z-10 bg-white flex items-center justify-between -mt-8 pt-8 pb-5 border-b border-[var(--brand-surface-tint)]/65">
                <div className="flex items-center gap-3 font-sans-luxury text-[11px] tracking-[0.26em] uppercase text-[#7A7175]">
                  <span className="tabular-nums">{selectedPiece.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPiece.category}</span>
                </div>
                <button
                  type="button"
                  onClick={closePiece}
                  aria-label="Close product details"
                  title="Close"
                  className="inline-flex items-center justify-center w-11 h-11 shrink-0 border border-[var(--brand-surface-tint)] bg-white text-[#1A1417] hover:border-brand hover:text-brand hover:bg-[var(--brand-surface-tint)]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* High-Resolution Ring Visual */}
              <div className="w-full aspect-square max-w-[300px] mx-auto my-6 flex items-center justify-center">
                <img
                  src={selectedPiece.image}
                  alt={selectedPiece.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain drop-shadow-[0_16px_22px_rgba(26,20,23,0.12)] select-none"
                />
              </div>

              {/* Editorial Title & Price */}
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-editorial font-normal text-[30px] text-[#1A1417] tracking-[0.02em] leading-tight">
                  {selectedPiece.name}
                </h3>
                <span className="font-sans-luxury tabular-nums text-[16px] font-normal text-brand whitespace-nowrap">
                  {selectedPiece.priceFormatted}
                </span>
              </div>

              <p className="font-sans-luxury font-light text-[14px] text-[#5C5357] leading-[1.7] mt-4">
                {selectedPiece.description}
              </p>

              {/* Metallurgy Specifications */}
              <dl className="mt-6 border-t border-[var(--brand-surface-tint)]/65 divide-y divide-[var(--brand-surface-tint)]/65 text-[12px] font-sans-luxury">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Metal</dt>
                  <dd className="text-[#1A1417] text-right font-light">{selectedPiece.material}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Detail</dt>
                  <dd className="text-[#1A1417] text-right font-light">{selectedPiece.stone}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Finish</dt>
                  <dd className="text-[#1A1417] text-right font-light">{selectedPiece.finish}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Weight</dt>
                  <dd className="text-[#1A1417] tabular-nums text-right font-light">
                    {selectedPiece.weight}
                  </dd>
                </div>
              </dl>

              {/* Size Selection */}
              <div className="mt-6">
                <p className="font-sans-luxury text-[10px] font-normal tracking-[0.24em] uppercase text-[#8A8185] mb-3">
                  Select Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedPiece.sizes.map((size) => {
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setSelectedSize(size);
                          setAddedFeedback(false);
                        }}
                        className={`min-h-[40px] px-4 text-[12px] font-sans-luxury tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-brand text-white border-brand'
                            : 'bg-white text-[#1A1417] border-[var(--brand-surface-tint)] hover:border-brand'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Primary Atelier Action */}
            <div className="pt-8 mt-8 border-t border-[var(--brand-surface-tint)]/65 space-y-3">
              <div className="flex items-stretch gap-2.5">
                <button
                  type="button"
                  onClick={handleAddToBag}
                  className="flex-1 min-h-[48px] px-6 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  {addedFeedback
                    ? `Added to Cart — ${selectedPiece.name}`
                    : `Add to Cart · ${selectedPiece.priceFormatted}`}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(selectedPiece.id)}
                  aria-label={
                    wishlistIds.includes(selectedPiece.id)
                      ? `Remove ${selectedPiece.name} from wishlist`
                      : `Save ${selectedPiece.name} to wishlist`
                  }
                  className={`min-w-[48px] min-h-[48px] border inline-flex items-center justify-center transition-colors cursor-pointer ${
                    wishlistIds.includes(selectedPiece.id)
                      ? 'border-brand text-brand bg-[var(--brand-surface-tint)]/22'
                      : 'border-[var(--brand-surface-tint)] text-[#5C5357] hover:border-brand hover:text-brand'
                  }`}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill={wishlistIds.includes(selectedPiece.id) ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 20.5s-7.5-4.7-9.5-9.2C1.2 8.2 3.2 5 6.5 5c1.9 0 3.5 1 4.5 2.4C12 6 13.6 5 15.5 5c3.3 0 5.3 3.2 4 6.3-2 4.5-7.5 9.2-7.5 9.2z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const id = selectedPiece.id;
                  closePiece();
                  navigate(`/product/${id}`);
                }}
                className="w-full min-h-[44px] px-6 py-2.5 border border-[var(--brand-surface-tint)] text-[#1A1417] font-sans-luxury text-[10px] font-medium tracking-[0.26em] uppercase hover:border-brand hover:text-brand transition-colors cursor-pointer"
              >
                View Full Product Page →
              </button>
              <p className="text-center font-sans-luxury text-[11px] font-light text-[#8A8185] pt-1">
                Complimentary insured courier delivery · Lifetime titanium care
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
