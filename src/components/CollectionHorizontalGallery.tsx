import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CollectionPiece, SIGNATURE_RING_SHOWCASE } from '../data/collection';

interface CollectionHorizontalGalleryProps {
  onBackToTop: () => void;
  onScrollToY?: (targetY: number) => void;
  onVisibilityChange?: (isWhiteHeaderActive: boolean, coverRatio: number) => void;
}

/**
 * Scroll-Driven Horizontal Left-to-Right Luxury Titanium Ring Gallery.
 *
 * - Dedicated 8-ring Grade-5 Titanium collection rendered as clean floating
 *   studio cutouts across seamless full-height architectural hairline bays.
 * - Zero dead scroll buffer: compact vertical pin track (`245vh`) paired with
 *   full-bleed edge-to-edge bays (`flex-1 min-h-0`) eliminating empty vertical
 *   and horizontal scroll gaps.
 * - Hover-only editorial reveal theater: at rest each bay displays only the
 *   floating ring and quiet index number; on hover/focus, the ring levitates
 *   with cursor-responsive 3D magnetic tilt, a blooming architectural orbital
 *   halo, and a choreographed staggered reveal of Name, Price, Spec & Inspect CTA.
 */
export const CollectionHorizontalGallery: React.FC<CollectionHorizontalGalleryProps> = ({
  onBackToTop,
  onScrollToY,
  onVisibilityChange,
}) => {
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
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [bagCount, setBagCount] = useState<number>(0);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);

  const onVisibilityChangeRef = useRef(onVisibilityChange);
  onVisibilityChangeRef.current = onVisibilityChange;

  const openPiece = useCallback((piece: CollectionPiece) => {
    setSelectedPiece(piece);
    setSelectedSize(piece.sizes[0] ?? '');
    setAddedFeedback(false);
  }, []);

  const closePiece = useCallback(() => {
    setSelectedPiece(null);
    setAddedFeedback(false);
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

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.06, currentProgress).toFixed(4)})`;
      }

      const clampedTilt = Math.max(-2.2, Math.min(2.2, -velocityPx * 0.011));
      const count = SIGNATURE_RING_SHOWCASE.length;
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
    setBagCount((c) => c + 1);
    setAddedFeedback(true);
  }, []);

  const activePiece = SIGNATURE_RING_SHOWCASE[activeIndex] ?? SIGNATURE_RING_SHOWCASE[0];

  return (
    <section
      id="collection"
      data-header-theme="light"
      ref={sectionRef}
      aria-label="Titanium & Co. Signature Ring Collection"
      className="relative z-20 w-full h-[245vh] bg-white text-[#1A1417] border-t border-[#ECE8EA]"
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

              return (
                <article
                  key={piece.id}
                  onClick={() => openPiece(piece)}
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onPointerMove={(e) => handleBayPointerMove(idx, e)}
                  onPointerLeave={() => handleBayPointerLeave(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => handleBayPointerLeave(idx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openPiece(piece);
                    }
                  }}
                  aria-label={`${piece.name}, ${piece.priceFormatted} — Inspect titanium piece`}
                  className={`group relative flex flex-col justify-between h-full w-[86vw] sm:w-[50vw] lg:w-[33.3333vw] shrink-0 bg-white border-r border-[#EAEAEA] px-7 md:px-10 py-6 md:py-8 overflow-hidden cursor-pointer transition-[background-color,opacity] duration-500 ease-out hover:bg-[#FAF8F9] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand ${
                    isDimmed ? 'opacity-65' : 'opacity-100'
                  }`}
                >
                  {/* Cursor-Tracking Soft Studio Light Sheen (Hover Only) */}
                  <div
                    ref={(el) => {
                      itemSheenRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-16 opacity-0 transition-opacity duration-500 will-change-transform"
                    style={{
                      background:
                        'radial-gradient(circle 240px at 50% 48%, rgba(var(--brand-primary-rgb), 0.055) 0%, rgba(255, 255, 255, 0) 70%)',
                    }}
                  />

                  {/* Top Row: Quiet Index Always Present · Category Slides In Only on Hover */}
                  <div className="relative z-10 flex items-center justify-between text-[11px] font-sans-luxury font-light tracking-[0.26em] uppercase">
                    <span
                      className={`tabular-nums transition-colors duration-300 ${
                        isHovered ? 'text-brand font-normal' : 'text-[#A0969B]'
                      }`}
                    >
                      {piece.index}
                    </span>

                    <span className="text-[#5C5357] opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-400 ease-out">
                      {piece.category}
                    </span>
                  </div>

                  {/* Center Stage: Floating Titanium Ring Cutout + Blooming Orbital Halo on Hover */}
                  <div className="relative z-10 flex-1 flex items-center justify-center">
                    {/* Expanding Architectural Double-Orbit Halo (Appears on Hover) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute w-[250px] h-[250px] sm:w-[280px] sm:h-[280px] lg:w-[300px] lg:h-[300px] flex items-center justify-center opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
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

                    {/* 3D Magnetic Hover Tilt & Levitation Wrapper */}
                    <div
                      ref={(el) => {
                        itemTiltRefs.current[idx] = el;
                      }}
                      className="relative w-full max-w-[260px] sm:max-w-[295px] lg:max-w-[330px] aspect-square flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                    >
                      {failedImages[piece.id] ? (
                        <div className="w-40 h-40 rounded-full border border-[#DDD5D9] bg-[#F7F4F6] flex flex-col items-center justify-center text-center p-4">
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
                  <div className="relative z-10 min-h-[112px] flex flex-col items-center justify-end text-center">
                    {/* Expanding Architectural Hairline Rule */}
                    <div
                      aria-hidden="true"
                      className="w-12 h-px bg-brand/45 mb-4 scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100 group-focus-visible:scale-x-100 group-focus-visible:opacity-100 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />

                    {/* Ring Name — Staggered Rise on Hover */}
                    <h2 className="font-editorial font-normal text-[24px] md:text-[27px] text-[#1A1417] tracking-[0.025em] leading-tight opacity-0 translate-y-5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-450 delay-75 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      {piece.name}
                    </h2>

                    {/* Tabular Price & Titanium Detail — Staggered Rise on Hover */}
                    <div className="mt-1.5 flex items-center justify-center gap-2.5 font-sans-luxury font-light text-[13px] md:text-[14px] text-[#5C5357] opacity-0 translate-y-5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-450 delay-150 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      <span className="tabular-nums font-normal text-brand">
                        {piece.priceFormatted}
                      </span>
                      <span className="text-[#C8BFC4]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[11px] tracking-[0.08em] text-[#7A7175] truncate max-w-[200px]">
                        {piece.weight} · Ti-6Al-4V
                      </span>
                    </div>

                    {/* Inspect Ring Action — Staggered Final Reveal */}
                    <span className="mt-3.5 inline-flex items-center gap-2.5 font-sans-luxury text-[10px] font-medium tracking-[0.26em] uppercase text-brand opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-450 delay-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      <span>Inspect Piece</span>
                      <span
                        className="block w-5 h-px bg-brand transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Minimal Architectural Bottom Control Rail */}
        <div className="relative z-10 w-full border-t border-[#EAEAEA] bg-white shrink-0">
          <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 h-14 md:h-16 flex items-center justify-between gap-6">
            {/* Left: Active Focal Ring Counter */}
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.24em] text-brand whitespace-nowrap">
                {activePiece.index} / 0{SIGNATURE_RING_SHOWCASE.length}
              </span>
              <span className="hidden sm:block w-6 h-px bg-[#D8D2D5]" aria-hidden="true" />
              <span className="hidden sm:inline-block font-editorial text-[16px] text-[#1A1417] truncate">
                {activePiece.name}
              </span>
              <span className="hidden md:inline-block font-sans-luxury text-[11px] font-light tracking-[0.18em] text-[#7A7175] whitespace-nowrap">
                · Hover any piece to reveal
              </span>
            </div>

            {/* Center: Continuous Hairline Horizontal Progress Track */}
            <div
              className="hidden sm:block flex-1 max-w-[300px] lg:max-w-[420px] h-px bg-[#E5E0E2] overflow-hidden"
              aria-hidden="true"
            >
              <div
                ref={progressBarRef}
                className="w-full h-full bg-brand origin-left will-change-transform"
                style={{ transform: 'scaleX(0.06)' }}
              />
            </div>

            {/* Right: Crisp Prev / Next Controls + Bag Counter + Top Return */}
            <div className="flex items-center gap-4 md:gap-6 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollToPieceIndex(activeIndex - 1)}
                  disabled={activeIndex === 0}
                  aria-label="Previous ring"
                  className="inline-flex items-center justify-center w-10 h-10 text-[#1A1417] hover:text-brand disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M10.5 3.5L6 8L10.5 12.5"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToPieceIndex(activeIndex + 1)}
                  disabled={activeIndex === SIGNATURE_RING_SHOWCASE.length - 1}
                  aria-label="Next ring"
                  className="inline-flex items-center justify-center w-10 h-10 text-[#1A1417] hover:text-brand disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M5.5 3.5L10 8L5.5 12.5"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              {bagCount > 0 && (
                <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.2em] uppercase text-brand whitespace-nowrap">
                  Bag ({bagCount})
                </span>
              )}

              <button
                type="button"
                onClick={onBackToTop}
                className="inline-flex items-center gap-2 min-h-[40px] font-sans-luxury text-[10px] md:text-[11px] font-normal tracking-[0.24em] uppercase text-[#5C5357] hover:text-brand transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
              >
                <span>Back to Top</span>
                <span aria-hidden="true">↑</span>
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
          className="fixed inset-0 z-50 flex justify-end bg-[#1F0C15]/45 transition-opacity duration-200"
          onClick={closePiece}
        >
          <div
            className="relative w-full max-w-[460px] h-full bg-white text-[#1A1417] border-l border-[#EAEAEA] flex flex-col justify-between overflow-y-auto px-7 md:px-10 py-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-5 border-b border-[#EFECEF]">
                <div className="flex items-center gap-3 font-sans-luxury text-[11px] tracking-[0.26em] uppercase text-[#7A7175]">
                  <span className="tabular-nums">{selectedPiece.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPiece.category}</span>
                </div>
                <button
                  type="button"
                  onClick={closePiece}
                  aria-label="Close ring details"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.26em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
                >
                  Close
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
              <dl className="mt-6 border-t border-[#EFECEF] divide-y divide-[#EFECEF] text-[12px] font-sans-luxury">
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
                            : 'bg-white text-[#1A1417] border-[#DDD7DA] hover:border-brand'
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
            <div className="pt-8 mt-8 border-t border-[#EFECEF]">
              <button
                type="button"
                onClick={handleAddToBag}
                className="w-full min-h-[48px] px-6 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.28em] uppercase hover:bg-brand-hover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                {addedFeedback
                  ? `Added to Bag — ${selectedPiece.name}`
                  : `Add to Bag · ${selectedPiece.priceFormatted}`}
              </button>
              <p className="text-center font-sans-luxury text-[11px] font-light text-[#8A8185] mt-3">
                Complimentary insured courier delivery · Lifetime titanium care
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
