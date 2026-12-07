import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  COLLECTION_PIECES,
  CollectionPiece,
  ProductFilterGroup,
} from '../data/collection';
import { useStore } from '../context/StoreContext';
import { getTitaniumFinish, TitaniumFinishId } from '../data/titaniumFinishes';

gsap.registerPlugin(ScrollTrigger);

const FILTER_GROUPS: ProductFilterGroup[] = [
  'All',
  'Rings',
  'Bracelets',
  'Earrings',
  'Necklaces',
];

const US_CLIENT_SERVICES = [
  {
    id: 'shipping',
    eyebrow: 'FedEx Priority Overnight',
    title: 'Complimentary U.S. Shipping',
    detail:
      'Insured overnight air delivery across all 50 U.S. states from our 48 Mercer Street, New York studio with signature confirmation.',
  },
  {
    id: 'returns',
    eyebrow: 'Prepaid Insured Label',
    title: '30-Day Returns & Exchanges',
    detail:
      'Every presentation box includes a prepaid FedEx return label for effortless exchanges or full refunds within thirty days.',
  },
  {
    id: 'sizing',
    eyebrow: 'SoHo Bench Precision',
    title: 'Complimentary U.S. Resizing',
    detail:
      'One full year of complimentary whole and half-size adjustments crafted directly by our New York bench jewellers.',
  },
  {
    id: 'care',
    eyebrow: 'Lifetime Atelier Guarantee',
    title: 'Prong & Finish Care for Life',
    detail:
      'Complimentary annual ultrasonic cleaning, 20× binocular prong tension checks, and satin or mirror refinishing for life.',
  },
] as const;

const ServiceOutlineIcon: React.FC<{ id: (typeof US_CLIENT_SERVICES)[number]['id'] }> = ({ id }) => {
  if (id === 'shipping') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 7h11v10H3z" />
        <path d="M14 10h4.5L21 13v4h-7v-7z" />
        <circle cx="7.5" cy="18.5" r="1.5" />
        <circle cx="17.5" cy="18.5" r="1.5" />
      </svg>
    );
  }
  if (id === 'returns') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 14L4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
      </svg>
    );
  }
  if (id === 'sizing') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="6.5" />
        <path d="M9.5 6.8L12 3.5l2.5 3.3" />
        <path d="M9 13h6" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6L12 3z" />
      <path d="M9.2 12.2l2 2 3.8-4" />
    </svg>
  );
};

interface ProductCardProps {
  piece: CollectionPiece;
  onInspect: (piece: CollectionPiece) => void;
  onOpenProduct: (piece: CollectionPiece) => void;
  onQuickAdd: (piece: CollectionPiece) => void;
  justAddedId: string | null;
}

const LuxuryProductCard: React.FC<ProductCardProps> = ({
  piece,
  onInspect,
  onOpenProduct,
  onQuickAdd,
  justAddedId,
}) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const frame = frameRef.current;
    const img = imgRef.current;
    const sheen = sheenRef.current;
    if (!frame || !img) return;

    const rect = frame.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;

    img.style.transform = `perspective(800px) rotateX(${(-ny * 9).toFixed(2)}deg) rotateY(${(nx * 11).toFixed(2)}deg) translate3d(${(nx * 10).toFixed(1)}px, ${(ny * 8 - 6).toFixed(1)}px, 0) scale(1.07)`;

    if (sheen) {
      sheen.style.opacity = '1';
      sheen.style.transform = `translate3d(${(nx * 44).toFixed(1)}%, ${(ny * 44).toFixed(1)}%, 0)`;
    }
  };

  const handlePointerLeave = () => {
    const img = imgRef.current;
    const sheen = sheenRef.current;
    if (img) {
      img.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0) scale(1)';
    }
    if (sheen) {
      sheen.style.opacity = '0';
    }
  };

  const isAdded = justAddedId === piece.id;

  return (
    <article data-product-card className="group h-full flex flex-col">
      {/* Architectural Studio Plinth Frame — Strictly Uniform 4:5 Aspect & Centered Scale */}
      <div
        ref={frameRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={() => onOpenProduct(piece)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenProduct(piece);
          }
        }}
        aria-label={`View ${piece.name}, ${piece.priceFormatted}`}
        className="relative w-full aspect-[4/5] shrink-0 bg-[#F7F5F6] border border-[#EBE6E8] overflow-hidden cursor-pointer flex items-center justify-center p-8 transition-colors duration-300 group-hover:bg-[#F3EFF1] group-hover:border-[#D9D0D4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
      >
        {/* Subtle cursor-tracking specular studio sheen */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-12 opacity-0 transition-opacity duration-500 will-change-transform"
          style={{
            background:
              'radial-gradient(circle 190px at 50% 50%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 72%)',
          }}
        />

        {/* Suspended High-Contrast Studio Jewellery Image */}
        <img
          ref={imgRef}
          src={piece.image}
          alt={`${piece.name} — ${piece.subtitle}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="relative z-10 w-[78%] h-[78%] object-contain select-none mix-blend-multiply transition-transform duration-500 ease-out will-change-transform"
        />

        {/* Slide-Up Hover Action Tray: Quick Inspect + Outline Cart Icon Button (replaces Details) */}
        <div className="absolute inset-x-4 bottom-4 z-20 flex items-center gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 transition-all duration-300 ease-out">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(piece);
            }}
            className="flex-1 min-h-[42px] px-3 bg-white/95 text-[#1A1417] border border-[#DDD5D9] text-[10px] font-sans-luxury font-medium tracking-[0.2em] uppercase hover:border-brand hover:text-brand transition-colors cursor-pointer whitespace-nowrap"
          >
            Quick View
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(piece);
            }}
            aria-label={isAdded ? `${piece.name} added to cart` : 'Add to Cart'}
            title="Add to Cart"
            className={`group/cart relative min-w-[44px] min-h-[42px] inline-flex items-center justify-center border transition-all duration-200 cursor-pointer ${
              isAdded
                ? 'bg-[#1A1417] border-[#1A1417] text-white'
                : 'bg-brand border-brand text-white hover:bg-brand-hover hover:scale-[1.03]'
            }`}
          >
            {isAdded ? (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 6h15l-1.5 9h-12z" />
                <path d="M6 6L5 3H2" />
                <circle cx="9.5" cy="19.5" r="1.25" />
                <circle cx="17.5" cy="19.5" r="1.25" />
              </svg>
            )}
            {/* Hover Tooltip */}
            <span
              role="tooltip"
              className="pointer-events-none absolute -top-9 right-0 px-2.5 py-1 bg-[#1A1417] text-white font-sans-luxury text-[9px] tracking-[0.18em] uppercase whitespace-nowrap opacity-0 translate-y-1 group-hover/cart:opacity-100 group-hover/cart:translate-y-0 transition-all duration-200"
            >
              {isAdded ? 'Added' : 'Add to Cart'}
            </span>
          </button>
        </div>
      </div>

      {/* Uniform Editorial Product Info Baseline */}
      <div className="pt-4 flex-1 flex flex-col justify-between gap-1">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenProduct(piece)}
              className="font-editorial font-normal text-[21px] text-[#1A1417] tracking-[0.02em] leading-snug text-left truncate hover:text-brand transition-colors cursor-pointer"
            >
              {piece.name}
            </button>
            <span className="font-sans-luxury tabular-nums text-[14px] font-normal text-[#1A1417] whitespace-nowrap shrink-0">
              {piece.priceFormatted}
            </span>
          </div>

          <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] leading-relaxed truncate">
            {piece.subtitle}
          </p>
        </div>

        {/* Mobile-friendly accessible cart action row */}
        <div className="mt-2.5 flex items-center justify-between sm:hidden border-t border-[#EFECEF] pt-2.5">
          <span className="font-sans-luxury text-[11px] font-light text-[#8A8185] truncate">
            {piece.leadTime}
          </span>
          <button
            type="button"
            onClick={() => onQuickAdd(piece)}
            aria-label="Add to Cart"
            className="min-h-[38px] px-3.5 bg-brand text-white inline-flex items-center gap-2 font-sans-luxury text-[10px] tracking-[0.2em] uppercase cursor-pointer shrink-0"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 6h15l-1.5 9h-12z" />
              <path d="M6 6L5 3H2" />
              <circle cx="9.5" cy="19.5" r="1.25" />
              <circle cx="17.5" cy="19.5" r="1.25" />
            </svg>
            <span>{isAdded ? 'Added' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};

interface AllProductsSectionProps {
  onOpenInquiry?: (mode: 'custom' | 'visit') => void;
}

export const AllProductsSection: React.FC<AllProductsSectionProps> = () => {
  const {
    addToCart,
    lastAddedPieceId,
    totalCartCount,
    setCartOpen,
    navigate,
  } = useStore();

  const sectionRef = useRef<HTMLElement | null>(null);
  const topRuleRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const assuranceRuleRef = useRef<HTMLDivElement | null>(null);

  const [activeFilter, setActiveFilter] = useState<ProductFilterGroup>('All');
  const [inspectPiece, setInspectPiece] = useState<CollectionPiece | null>(null);
  const [inspectSize, setInspectSize] = useState<string>('');
  const [inspectFinish, setInspectFinish] = useState<TitaniumFinishId>('natural');

  const filteredPieces = useMemo(() => {
    return activeFilter === 'All'
      ? [...COLLECTION_PIECES]
      : COLLECTION_PIECES.filter((p) => p.filterGroup === activeFilter);
  }, [activeFilter]);

  // Initial GSAP ScrollTrigger editorial reveal
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-shop-header]', {
        y: 36,
        opacity: 0,
        duration: 0.95,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      });

      if (topRuleRef.current) {
        gsap.from(topRuleRef.current, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 1.15,
          ease: 'power3.inOut',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: topRuleRef.current,
            start: 'top 84%',
            once: true,
          },
        });
      }

      gsap.from('[data-product-card]', {
        y: 44,
        opacity: 0,
        scale: 0.97,
        duration: 0.95,
        stagger: { amount: 0.52, from: 'start' },
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: gridRef.current,
          start: 'top 82%',
          once: true,
        },
      });

      if (assuranceRuleRef.current) {
        gsap.from(assuranceRuleRef.current, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 1.1,
          ease: 'power3.inOut',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: assuranceRuleRef.current,
            start: 'top 88%',
            once: true,
          },
        });
      }

      gsap.from('[data-assurance-item]', {
        y: 22,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-assurance-grid]',
          start: 'top 88%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  // Crisp micro-stagger animation whenever category filter changes
  const isFirstFilterRender = useRef(true);
  useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false;
      return;
    }
    if (!gridRef.current) return;
    const cards = gridRef.current.querySelectorAll('[data-product-card]');
    if (cards.length === 0) return;

    gsap.fromTo(
      cards,
      { y: 22, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.55,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      }
    );
    const rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(rafId);
  }, [activeFilter]);

  useEffect(() => {
    if (!inspectPiece) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectPiece(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectPiece]);

  const handleOpenInspect = useCallback((piece: CollectionPiece) => {
    setInspectPiece(piece);
    setInspectSize(piece.sizes[0] ?? 'One Size');
    setInspectFinish(piece.availableFinishes[0] ?? 'natural');
  }, []);

  return (
    <section
      id="all-products"
      ref={sectionRef}
      data-header-theme="light"
      aria-label="Shop All 8 Titanium & Co. Pieces"
      className="relative z-20 w-full bg-white text-[#1A1417] border-t border-[#EAEAEA]"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-24 md:py-32">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10">
          <div className="max-w-2xl">
            <p
              data-shop-header
              className="font-sans-luxury text-[11px] font-normal tracking-[0.28em] uppercase text-[#7A7175] mb-4"
            >
              The complete edit · 08 pieces · SoHo, New York
            </p>
            <h2
              data-shop-header
              className="font-editorial font-normal text-[40px] sm:text-[50px] md:text-[56px] leading-[1.04] tracking-[0.02em] text-[#1A1417]"
              style={{ textWrap: 'balance' }}
            >
              All pieces, forged for daily permanence.
            </h2>
          </div>

          <div
            data-shop-header
            className="flex flex-wrap items-center justify-between lg:justify-end gap-5 shrink-0"
          >
            <p className="font-sans-luxury font-light text-[13px] text-[#6E656A] max-w-[34ch]">
              Complimentary insured overnight US shipping and free resizing for one year on every piece.
            </p>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-3 min-h-[46px] px-5 border border-brand text-brand hover:bg-brand hover:text-white transition-colors duration-300 font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span>Shopping Cart</span>
              <span className="tabular-nums">({totalCartCount})</span>
            </button>
          </div>
        </div>

        {/* Animated Sweeping Hairline Rule */}
        <div ref={topRuleRef} className="w-full h-px bg-[#EAEAEA]" aria-hidden="true" />

        {/* Clean Category Filter Bar (Showing 08 of 08 & Sort: Featured removed per spec) */}
        <div
          data-shop-header
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-6 border-b border-[#EFECEF]"
        >
          <div
            role="tablist"
            aria-label="Filter jewellery by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_GROUPS.map((group) => {
              const count =
                group === 'All'
                  ? COLLECTION_PIECES.length
                  : COLLECTION_PIECES.filter((p) => p.filterGroup === group).length;
              const isActive = activeFilter === group;
              return (
                <button
                  key={group}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(group)}
                  className={`min-h-[40px] px-4 text-[11px] font-sans-luxury tracking-[0.2em] uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand ${
                    isActive
                      ? 'bg-brand text-white'
                      : 'bg-transparent text-[#5C5357] hover:text-[#1A1417] hover:bg-[#F7F4F5]'
                  }`}
                >
                  {group}{' '}
                  <span className={`tabular-nums ml-1 ${isActive ? 'text-white/75' : 'text-[#9A9095]'}`}>
                    0{count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="group inline-flex items-center gap-2 font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Open Full Shop All</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </button>
        </div>

        {/* 8-Product Flagship Architectural 4×2 Grid */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-fr items-stretch gap-x-6 xl:gap-x-7 gap-y-12 md:gap-y-14 pt-10 md:pt-12"
        >
          {filteredPieces.map((piece) => (
            <LuxuryProductCard
              key={piece.id}
              piece={piece}
              onInspect={handleOpenInspect}
              onOpenProduct={(p) => navigate(`/product/${p.id}`)}
              onQuickAdd={(p) => addToCart(p)}
              justAddedId={lastAddedPieceId}
            />
          ))}
        </div>

        {/* Authentic U.S. Flagship Client Services Section (New York / All 50 States Standard) */}
        <div ref={assuranceRuleRef} className="w-full h-px bg-[#E6DFE3] mt-24 md:mt-28" aria-hidden="true" />

        <div className="pt-14 md:pt-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <p className="font-sans-luxury text-[11px] font-normal tracking-[0.26em] uppercase text-[#7A7175] mb-3">
                Client Services · New York Flagship
              </p>
              <h3
                className="font-editorial font-normal text-[34px] sm:text-[42px] leading-[1.06] tracking-[0.02em] text-[#1A1417]"
                style={{ textWrap: 'balance' }}
              >
                The Titanium & Co. U.S. Standard.
              </h3>
            </div>
            <p className="font-sans-luxury text-[11px] font-light tracking-[0.2em] uppercase text-[#7A7175]">
              All 50 States · Insured FedEx Priority · 48 Mercer St, NY
            </p>
          </div>

          <div
            data-assurance-grid
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[#EAE4E7]"
          >
            {US_CLIENT_SERVICES.map((item) => (
              <div
                key={item.id}
                data-assurance-item
                className="py-8 md:py-10 sm:pr-7 lg:px-7 first:lg:pl-0 last:lg:pr-0 border-b lg:border-b-0 lg:border-r last:lg:border-r-0 border-[#EAE4E7] flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 bg-[#FAF8F9] border border-[#EAE4E7] text-brand flex items-center justify-center mb-6">
                    <ServiceOutlineIcon id={item.id} />
                  </div>
                  <p className="font-sans-luxury text-[10px] font-normal tracking-[0.22em] uppercase text-[#8A8185]">
                    {item.eyebrow}
                  </p>
                  <h4 className="font-editorial font-normal text-[23px] leading-snug text-[#1A1417] mt-2">
                    {item.title}
                  </h4>
                  <p className="font-sans-luxury font-light text-[13px] leading-[1.72] text-[#5C5357] mt-3">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Product Quick-View Slide-Over Drawer */}
      {inspectPiece && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={inspectPiece.name}
          className="fixed inset-0 z-50 flex justify-end bg-[#1F0C15]/50"
          onClick={() => setInspectPiece(null)}
        >
          <div
            className="relative w-full max-w-[470px] h-full bg-white text-[#1A1417] border-l border-[#EAEAEA] flex flex-col justify-between overflow-y-auto px-7 md:px-10 py-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#EFECEF]">
                <div className="flex items-center gap-2.5 text-[11px] font-sans-luxury tracking-[0.24em] uppercase text-[#7A7175]">
                  <span className="tabular-nums">{inspectPiece.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>{inspectPiece.availability}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectPiece(null)}
                  aria-label="Close product preview"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.26em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="w-full aspect-square max-w-[270px] mx-auto my-6 bg-[#F8F6F7] flex items-center justify-center p-6">
                <img
                  src={inspectPiece.image}
                  alt={inspectPiece.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain mix-blend-multiply select-none"
                />
              </div>

              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-editorial font-normal text-[32px] text-[#1A1417] leading-tight">
                  {inspectPiece.name}
                </h3>
                <span className="font-sans-luxury tabular-nums text-[17px] text-brand whitespace-nowrap">
                  {inspectPiece.priceFormatted}
                </span>
              </div>

              <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#5C5357] mt-3">
                {inspectPiece.description}
              </p>

              {/* Finish Swatches */}
              <div className="mt-6">
                <p className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-3">
                  Finish · <span className="text-[#1A1417]">{getTitaniumFinish(inspectFinish).name}</span>
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {inspectPiece.availableFinishes.map((fid) => {
                    const f = getTitaniumFinish(fid);
                    const active = fid === inspectFinish;
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => setInspectFinish(fid)}
                        title={f.name}
                        aria-label={f.name}
                        className={`w-8 h-8 rounded-full p-0.5 border transition-all cursor-pointer ${
                          active ? 'border-brand scale-110' : 'border-transparent hover:border-[#C7BDC2]'
                        }`}
                      >
                        <span
                          className="block w-full h-full rounded-full border border-black/15"
                          style={{ background: f.swatchGradient }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* US Size Selector */}
              <div className="mt-6">
                <p className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-3">
                  Select US Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {inspectPiece.sizes.map((size) => {
                    const active = size === inspectSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setInspectSize(size)}
                        className={`min-h-[40px] px-4 text-[12px] font-sans-luxury tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-brand text-white border-brand'
                            : 'bg-white text-[#1A1417] border-[#DDD6DA] hover:border-brand'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-[#EFECEF] space-y-3">
              <button
                type="button"
                onClick={() => {
                  addToCart(inspectPiece, {
                    size: inspectSize,
                    finishId: inspectFinish,
                    openDrawer: true,
                  });
                  setInspectPiece(null);
                }}
                className="w-full min-h-[48px] px-6 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Add to Cart · {inspectPiece.priceFormatted}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = inspectPiece.id;
                  setInspectPiece(null);
                  navigate(`/product/${target}`);
                }}
                className="w-full min-h-[42px] border border-[#DDD6DA] text-[#1A1417] font-sans-luxury text-[10px] tracking-[0.24em] uppercase hover:border-brand hover:text-brand transition-colors cursor-pointer"
              >
                View Full Product Page →
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
