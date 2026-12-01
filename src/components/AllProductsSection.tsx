import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  COLLECTION_PIECES,
  CollectionPiece,
  ProductFilterGroup,
} from '../data/collection';

gsap.registerPlugin(ScrollTrigger);

interface BagItem {
  piece: CollectionPiece;
  size: string;
  quantity: number;
}

type SortMode = 'featured' | 'price-asc' | 'price-desc';

const FILTER_GROUPS: ProductFilterGroup[] = [
  'All',
  'Rings',
  'Bracelets',
  'Earrings',
  'Necklaces',
];

const US_ASSURANCES = [
  {
    title: 'Complimentary Overnight US Shipping',
    detail: 'Insured FedEx Priority delivery from our SoHo studio',
  },
  {
    title: '30-Day Returns & Exchanges',
    detail: 'Prepaid return label enclosed with every order',
  },
  {
    title: 'US Sizing & Free Resizing',
    detail: 'Complimentary adjustment for twelve months',
  },
  {
    title: 'Lifetime Titanium Care',
    detail: 'Annual prong inspection & mirror refinishing included',
  },
];

interface ProductCardProps {
  piece: CollectionPiece;
  onInspect: (piece: CollectionPiece) => void;
  onQuickAdd: (piece: CollectionPiece) => void;
  justAddedId: string | null;
}

const LuxuryProductCard: React.FC<ProductCardProps> = ({
  piece,
  onInspect,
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
    <article
      data-product-card
      className="group h-full flex flex-col"
    >
      {/* Architectural Studio Plinth Frame — Strictly Uniform 4:5 Aspect & Centered Scale */}
      <div
        ref={frameRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={() => onInspect(piece)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onInspect(piece);
          }
        }}
        aria-label={`Inspect ${piece.name}, ${piece.priceFormatted}`}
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

        {/* Slide-Up Quick Action Tray on Hover / Focus */}
        <div className="absolute inset-x-4 bottom-4 z-20 flex items-center gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 transition-all duration-300 ease-out">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(piece);
            }}
            className={`flex-1 min-h-[40px] px-3 text-[10px] font-sans-luxury font-medium tracking-[0.22em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
              isAdded
                ? 'bg-[#1A1417] text-white'
                : 'bg-brand text-white hover:bg-brand-hover'
            }`}
          >
            {isAdded ? 'Added to Bag' : 'Quick Add'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(piece);
            }}
            className="min-h-[40px] px-3.5 bg-white text-brand border border-[#DDD5D9] text-[10px] font-sans-luxury tracking-[0.2em] uppercase hover:border-brand transition-colors cursor-pointer whitespace-nowrap"
          >
            Details
          </button>
        </div>
      </div>

      {/* Uniform Editorial Product Info Baseline */}
      <div className="pt-4 flex-1 flex flex-col justify-between gap-1">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <button
              type="button"
              onClick={() => onInspect(piece)}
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

        {/* Mobile-friendly accessible quick-add row (visible on touch screens where hover tray is hidden) */}
        <div className="mt-2.5 flex items-center justify-between sm:hidden border-t border-[#EFECEF] pt-2.5">
          <span className="font-sans-luxury text-[11px] font-light text-[#8A8185] truncate">
            {piece.leadTime}
          </span>
          <button
            type="button"
            onClick={() => onQuickAdd(piece)}
            className="min-h-[38px] px-4 bg-brand text-white font-sans-luxury text-[10px] tracking-[0.22em] uppercase cursor-pointer shrink-0"
          >
            {isAdded ? 'Added' : 'Add to Bag'}
          </button>
        </div>
      </div>
    </article>
  );
};

interface AllProductsSectionProps {
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
}

/**
 * Middle Flagship Section — "Shop All Editions · All 8 Pieces"
 *
 * Authentic U.S. luxury direct-to-consumer flagship grid positioned in the heart
 * of the landing page between the Atelier Bench and Bespoke Commissions:
 * - Complete 8-piece architectural 4×2 studio catalog with live category & price filters
 * - Next-level GSAP ScrollTrigger staggered unveil + subtle dual-column scroll parallax
 * - Interactive 3D magnetic tilt & studio sheen hover micro-theater on every piece
 * - Full working Piece Quick-Inspect Drawer & US Shopping Bag Checkout Drawer
 */
export const AllProductsSection: React.FC<AllProductsSectionProps> = ({
  onOpenInquiry,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const topRuleRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const assuranceRuleRef = useRef<HTMLDivElement | null>(null);

  const [activeFilter, setActiveFilter] = useState<ProductFilterGroup>('All');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [inspectPiece, setInspectPiece] = useState<CollectionPiece | null>(null);
  const [inspectSize, setInspectSize] = useState<string>('');
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [orderConfirmedRef, setOrderConfirmedRef] = useState<string | null>(null);

  const filteredPieces = useMemo(() => {
    const base =
      activeFilter === 'All'
        ? [...COLLECTION_PIECES]
        : COLLECTION_PIECES.filter((p) => p.filterGroup === activeFilter);

    if (sortMode === 'price-asc') {
      base.sort((a, b) => a.price - b.price);
    } else if (sortMode === 'price-desc') {
      base.sort((a, b) => b.price - a.price);
    }
    return base;
  }, [activeFilter, sortMode]);

  const totalBagCount = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.quantity, 0),
    [bagItems]
  );

  const bagSubtotal = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.piece.price * item.quantity, 0),
    [bagItems]
  );

  // Initial GSAP ScrollTrigger editorial reveal & subtle alternating-column parallax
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

  // Crisp micro-stagger animation whenever category filter or sort order changes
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
  }, [activeFilter, sortMode]);

  // Escape key closes either inspect or bag drawer
  useEffect(() => {
    if (!inspectPiece && !bagOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectPiece(null);
        setBagOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectPiece, bagOpen]);

  const handleOpenInspect = useCallback((piece: CollectionPiece) => {
    setInspectPiece(piece);
    setInspectSize(piece.sizes[0] ?? 'One Size');
  }, []);

  const addToBag = useCallback((piece: CollectionPiece, chosenSize?: string) => {
    const size = chosenSize || piece.sizes[0] || 'One Size';
    setOrderConfirmedRef(null);
    setBagItems((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.piece.id === piece.id && item.size === size
      );
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { piece, size, quantity: 1 }];
    });
    setJustAddedId(piece.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === piece.id ? null : curr));
    }, 1500);
  }, []);

  const updateBagQuantity = useCallback((pieceId: string, size: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.piece.id === pieceId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handlePlaceOrder = () => {
    const orderNum = `TC-${Math.floor(8100 + (bagSubtotal % 890))}`;
    setOrderConfirmedRef(orderNum);
    setBagItems([]);
  };

  return (
    <section
      id="all-products"
      ref={sectionRef}
      data-header-theme="light"
      aria-label="Shop All 8 Titanium & Co. Pieces"
      className="relative z-20 w-full bg-white text-[#1A1417] border-t border-[#EAEAEA]"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-24 md:py-32">
        {/* Section Header: U.S. Luxury Flagship Title & Live Bag Trigger */}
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
              onClick={() => setBagOpen(true)}
              className="inline-flex items-center gap-3 min-h-[46px] px-5 border border-brand text-brand hover:bg-brand hover:text-white transition-colors duration-300 font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span>Shopping Bag</span>
              <span className="tabular-nums">({totalBagCount})</span>
            </button>
          </div>
        </div>

        {/* Animated Sweeping Hairline Rule */}
        <div ref={topRuleRef} className="w-full h-px bg-[#EAEAEA]" aria-hidden="true" />

        {/* Interactive Filter Tabs + Sort Bar */}
        <div
          data-shop-header
          className="flex flex-col md:flex-row md:items-center justify-between gap-5 py-6 border-b border-[#EFECEF]"
        >
          {/* Functional Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter jewellery by category"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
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

          {/* Sort & Live Count */}
          <div className="flex items-center justify-between md:justify-end gap-5 shrink-0">
            <span className="font-sans-luxury tabular-nums text-[11px] font-light tracking-[0.18em] uppercase text-[#7A7175] whitespace-nowrap">
              Showing 0{filteredPieces.length} of 0{COLLECTION_PIECES.length}
            </span>

            <label className="inline-flex items-center gap-2.5 text-[11px] font-sans-luxury tracking-[0.2em] uppercase text-[#5C5357]">
              <span className="sr-only">Sort products</span>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="min-h-[40px] px-3 bg-white border border-[#DED7DA] text-[11px] font-sans-luxury tracking-[0.16em] uppercase text-[#1A1417] focus:outline-none focus:border-brand cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </label>
          </div>
        </div>

        {/* 8-Product Flagship Architectural 4×2 Grid — Strictly Equal Card Dimensions */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-fr items-stretch gap-x-6 xl:gap-x-7 gap-y-12 md:gap-y-14 pt-10 md:pt-12"
        >
          {filteredPieces.map((piece) => (
            <LuxuryProductCard
              key={piece.id}
              piece={piece}
              onInspect={handleOpenInspect}
              onQuickAdd={(p) => addToBag(p)}
              justAddedId={justAddedId}
            />
          ))}
        </div>

        {/* U.S. Client Concierge & Bespoke Bridge Strip */}
        <div ref={assuranceRuleRef} className="w-full h-px bg-[#EAEAEA] mt-20 md:mt-24" aria-hidden="true" />

        <div
          data-assurance-grid
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-10 md:pt-12"
        >
          {US_ASSURANCES.map((item) => (
            <div key={item.title} data-assurance-item>
              <p className="font-sans-luxury text-[11px] font-medium tracking-[0.18em] uppercase text-brand">
                {item.title}
              </p>
              <p className="font-sans-luxury font-light text-[13px] leading-[1.65] text-[#6E656A] mt-2">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom Quiet Custom Sizing Prompt */}
        <div className="mt-12 pt-8 border-t border-[#F0ECEE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="font-sans-luxury font-light text-[13px] text-[#6E656A]">
            Looking for a half-size, custom carat weight, or engraving inside the band?
          </p>
          <button
            type="button"
            onClick={() => onOpenInquiry('custom')}
            className="group inline-flex items-center gap-2.5 font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Request a custom edition</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </button>
        </div>
      </div>

      {/* Product Quick-Inspect Slide-Over Drawer */}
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
                  aria-label="Close product details"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.26em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="w-full aspect-square max-w-[290px] mx-auto my-6 bg-[#F8F6F7] flex items-center justify-center p-6">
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

              <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#5C5357] mt-3.5">
                {inspectPiece.description}
              </p>

              <dl className="mt-6 border-t border-[#EFECEF] divide-y divide-[#EFECEF] text-[12px] font-sans-luxury">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Metal</dt>
                  <dd className="text-[#1A1417] text-right font-light">{inspectPiece.material}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Detail</dt>
                  <dd className="text-[#1A1417] text-right font-light">{inspectPiece.stone}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Weight</dt>
                  <dd className="text-[#1A1417] tabular-nums text-right font-light">{inspectPiece.weight}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Delivery</dt>
                  <dd className="text-[#1A1417] text-right font-light">{inspectPiece.leadTime}</dd>
                </div>
              </dl>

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
                  addToBag(inspectPiece, inspectSize);
                  setInspectPiece(null);
                  setBagOpen(true);
                }}
                className="w-full min-h-[48px] px-6 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Add to Bag · {inspectPiece.priceFormatted}
              </button>
              <p className="text-center font-sans-luxury font-light text-[11px] text-[#8A8185]">
                Complimentary insured FedEx Overnight US delivery · Free resizing
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Working U.S. Shopping Bag Slide-Over Drawer */}
      {bagOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
          className="fixed inset-0 z-50 flex justify-end bg-[#1F0C15]/50"
          onClick={() => setBagOpen(false)}
        >
          <div
            className="relative w-full max-w-[460px] h-full bg-white text-[#1A1417] border-l border-[#EAEAEA] flex flex-col justify-between overflow-y-auto px-7 md:px-9 py-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#EFECEF]">
                <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.26em] uppercase text-brand">
                  Shopping Bag ({totalBagCount})
                </span>
                <button
                  type="button"
                  onClick={() => setBagOpen(false)}
                  aria-label="Close shopping bag"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.26em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
                >
                  Close
                </button>
              </div>

              {orderConfirmedRef ? (
                <div className="py-12 border-b border-[#EFECEF]">
                  <p className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.24em] uppercase text-brand">
                    Order #{orderConfirmedRef} Confirmed
                  </p>
                  <h3 className="font-editorial text-[32px] text-[#1A1417] leading-tight mt-3">
                    Preparing insured shipment from SoHo.
                  </h3>
                  <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#5C5357] mt-4">
                    Your pieces are queued for final 10× loupe inspection and will ship complimentary via FedEx Priority Overnight with full transit insurance.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderConfirmedRef(null);
                      setBagOpen(false);
                    }}
                    className="mt-8 w-full min-h-[48px] bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                  >
                    Continue Exploring
                  </button>
                </div>
              ) : bagItems.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-editorial text-[26px] text-[#1A1417]">
                    Your atelier bag is empty.
                  </p>
                  <p className="font-sans-luxury font-light text-[13px] text-[#6E656A] mt-2">
                    Select any of our eight Grade-5 titanium pieces to begin.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBagOpen(false)}
                    className="mt-7 min-h-[44px] px-6 border border-brand text-brand font-sans-luxury text-[11px] tracking-[0.24em] uppercase hover:bg-brand hover:text-white transition-colors cursor-pointer"
                  >
                    Explore All 8 Pieces
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#EFECEF] mt-2">
                  {bagItems.map((item) => (
                    <li
                      key={`${item.piece.id}-${item.size}`}
                      className="py-5 flex items-center gap-4"
                    >
                      <div className="w-20 h-20 bg-[#F7F5F6] border border-[#EFECEF] p-2 shrink-0 flex items-center justify-center">
                        <img
                          src={item.piece.image}
                          alt={item.piece.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain mix-blend-multiply"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-editorial text-[20px] text-[#1A1417] truncate">
                            {item.piece.name}
                          </p>
                          <span className="font-sans-luxury tabular-nums text-[13px] text-[#1A1417] whitespace-nowrap">
                            ${(item.piece.price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                        <p className="font-sans-luxury font-light text-[11px] text-[#7A7175] mt-0.5">
                          Size: {item.size} · {item.piece.leadTime}
                        </p>
                        <div className="mt-3 inline-flex items-center border border-[#DDD6DA]">
                          <button
                            type="button"
                            onClick={() => updateBagQuantity(item.piece.id, item.size, -1)}
                            aria-label={`Decrease quantity of ${item.piece.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#1A1417] hover:bg-[#F5F2F3] cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-8 text-center font-sans-luxury tabular-nums text-[12px]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateBagQuantity(item.piece.id, item.size, 1)}
                            aria-label={`Increase quantity of ${item.piece.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#1A1417] hover:bg-[#F5F2F3] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {bagItems.length > 0 && !orderConfirmedRef && (
              <div className="pt-6 mt-6 border-t border-[#EFECEF] space-y-4">
                <div className="space-y-2 text-[13px] font-sans-luxury">
                  <div className="flex justify-between text-[#6E656A] font-light">
                    <span>Insured US Overnight Delivery</span>
                    <span className="text-brand">Complimentary</span>
                  </div>
                  <div className="flex justify-between items-baseline text-[#1A1417] pt-2 border-t border-[#F2EEF0]">
                    <span className="uppercase tracking-[0.2em] text-[11px] font-medium">
                      Subtotal (USD)
                    </span>
                    <span className="font-editorial tabular-nums text-[26px]">
                      ${bagSubtotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="w-full min-h-[48px] px-6 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                >
                  Place Atelier Order · ${bagSubtotal.toLocaleString()}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
