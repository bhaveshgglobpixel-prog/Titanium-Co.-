import React, { useEffect, useState } from 'react';
import { COLLECTION_PIECES, getPieceById } from '../data/collection';
import { getTitaniumFinish, TitaniumFinishId } from '../data/titaniumFinishes';
import { getModelFinishOverlay } from '../data/finishFilters';
import { FinishAwareProductImage } from './FinishAwareProductImage';
import { getProductModelImage } from '../data/productModelImages';
import { useStore } from '../context/StoreContext';

interface ProductDetailPageProps {
  productId: string;
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onOpenInquiry,
}) => {
  const { navigate, addToCart, wishlistIds, toggleWishlist } = useStore();
  const piece = getPieceById(productId) ?? COLLECTION_PIECES[0];

  const [selectedSize, setSelectedSize] = useState<string>(piece.sizes[0] ?? 'One Size');
  const [selectedFinish, setSelectedFinish] = useState<TitaniumFinishId>(
    piece.availableFinishes[0] ?? 'natural'
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedSize(piece.sizes[0] ?? 'One Size');
    setSelectedFinish(piece.availableFinishes[0] ?? 'natural');
    setAddedFeedback(false);
  }, [piece.id, piece.sizes, piece.availableFinishes]);

  const activeFinish = getTitaniumFinish(selectedFinish);
  const modelFinishOverlay = getModelFinishOverlay(piece.id, selectedFinish);
  const mainModelImage = getProductModelImage(piece.id);
  const isSaved = wishlistIds.includes(piece.id);
  const relatedPieces = COLLECTION_PIECES.filter((p) => p.id !== piece.id).slice(0, 4);

  const handleAdd = () => {
    addToCart(piece, {
      size: selectedSize,
      finishId: selectedFinish,
      openDrawer: true,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <main className="w-full bg-white text-[#1A1417] pt-24 md:pt-28 pb-24">
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[11px] font-sans-luxury tracking-[0.2em] uppercase text-[#8A8185] pb-8"
        >
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-brand transition-colors cursor-pointer"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="hover:text-brand transition-colors cursor-pointer"
          >
            Shop All
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => navigate(`/shop?category=${encodeURIComponent(piece.filterGroup)}`)}
            className="hover:text-brand transition-colors cursor-pointer"
          >
            {piece.filterGroup}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#1A1417]">{piece.name}</span>
        </nav>

        {/* Main 2-Column Luxury Product Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-start">
          {/* Left Studio Plinth Image */}
          <div className="lg:col-span-7 lg:sticky lg:top-[100px]">
            <div className="group relative w-full aspect-[4/4.3] bg-[var(--brand-surface-tint)]/16 border border-[var(--brand-surface-tint)]/50 overflow-hidden flex items-center justify-center p-10 md:p-16">
              <FinishAwareProductImage
                pieceId={piece.id}
                src={piece.image}
                alt={`${piece.name} — ${activeFinish.name}`}
                finishId={selectedFinish}
                className={`relative z-10 w-[76%] max-h-[76%] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  mainModelImage ? 'opacity-100 group-hover:opacity-0' : ''
                }`}
              />
              {mainModelImage && (
                <div className="pointer-events-none absolute inset-0 z-10 opacity-0 scale-[1.03] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:scale-100">
                  <img
                    src={mainModelImage}
                    alt={`Model wearing ${piece.name}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center select-none"
                  />
                  {modelFinishOverlay && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 transition-colors duration-300"
                      style={{
                        backgroundColor: modelFinishOverlay,
                        mixBlendMode: 'color',
                      }}
                    />
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 mt-4 text-[11px] font-sans-luxury font-light text-[#6E656A]">
              <div className="border border-[var(--brand-surface-tint)]/65 px-4 py-3.5">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8A8185]">Alloy</p>
                <p className="text-[#1A1417] mt-1">Ti-6Al-4V Grade 5</p>
              </div>
              <div className="border border-[var(--brand-surface-tint)]/65 px-4 py-3.5">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8A8185]">Weight</p>
                <p className="text-[#1A1417] tabular-nums mt-1">{piece.weight}</p>
              </div>
              <div className="border border-[var(--brand-surface-tint)]/65 px-4 py-3.5">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8A8185]">Dispatch</p>
                <p className="text-[#1A1417] mt-1">{piece.leadTime}</p>
              </div>
            </div>
          </div>

          {/* Right Product Buying Column */}
          <div className="lg:col-span-5">
            <p className="font-sans-luxury text-[11px] tracking-[0.24em] uppercase text-[#8A8185]">
              {piece.collection} · {piece.sku} · {piece.availability}
            </p>

            <div className="flex items-baseline justify-between gap-4 mt-3">
              <h1 className="font-editorial font-normal text-[40px] md:text-[48px] leading-[1.05] text-[#1A1417]">
                {piece.name}
              </h1>
              <span className="font-sans-luxury tabular-nums text-[22px] text-brand whitespace-nowrap">
                {piece.priceFormatted}
              </span>
            </div>

            <p className="font-sans-luxury font-light text-[14px] leading-[1.75] text-[#5C5357] mt-5">
              {piece.description}
            </p>

            {/* Metallic Finish Selector */}
            <div className="mt-8 pt-6 border-t border-[var(--brand-surface-tint)]/65">
              <div className="flex items-baseline justify-between mb-3.5">
                <span className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185]">
                  Titanium Finish
                </span>
                <span className="font-sans-luxury text-[12px] text-[#1A1417]">
                  {activeFinish.name}
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {piece.availableFinishes.map((fid) => {
                  const fin = getTitaniumFinish(fid);
                  const active = fid === selectedFinish;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => setSelectedFinish(fid)}
                      title={fin.name}
                      aria-label={fin.name}
                      aria-pressed={active}
                      className={`w-9 h-9 rounded-full p-0.5 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-1 ${
                        active
                          ? 'border-[var(--brand-accent)] ring-1 ring-[var(--brand-accent)] ring-offset-1 scale-110'
                          : 'border-transparent hover:border-[var(--brand-surface-tint)]'
                      }`}
                    >
                      <span
                        className="block w-full h-full rounded-full border border-black/15"
                        style={{ background: fin.swatchGradient }}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="font-sans-luxury font-light text-[11px] text-[#7A7175] mt-2.5">
                {activeFinish.spec}
              </p>
            </div>

            {/* US Size Selector */}
            <div className="mt-7">
              <div className="flex items-baseline justify-between mb-3">
                <span className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185]">
                  Select Size
                </span>
                <button
                  type="button"
                  onClick={() => onOpenInquiry('custom')}
                  className="font-sans-luxury text-[10px] tracking-[0.18em] uppercase text-brand hover:underline cursor-pointer"
                >
                  Need a half-size?
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {piece.sizes.map((size) => {
                  const active = size === selectedSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-h-[42px] px-4 text-[12px] font-sans-luxury tabular-nums border transition-colors cursor-pointer ${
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

            {/* Primary Actions */}
            <div className="mt-8 flex items-center gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 min-h-[52px] px-6 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                {addedFeedback
                  ? 'Added to Shopping Cart'
                  : `Add to Cart · ${piece.priceFormatted}`}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(piece.id)}
                aria-label={isSaved ? 'Remove from saved pieces' : 'Save piece'}
                className={`min-w-[52px] min-h-[52px] border inline-flex items-center justify-center transition-colors cursor-pointer ${
                  isSaved
                    ? 'border-brand text-brand bg-[var(--brand-surface-tint)]/18'
                    : 'border-[var(--brand-surface-tint)] text-[#5C5357] hover:border-brand hover:text-brand'
                }`}
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill={isSaved ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.5"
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
              onClick={() => onOpenInquiry('visit')}
              className="mt-3 w-full min-h-[44px] border border-[var(--brand-surface-tint)] text-[#1A1417] font-sans-luxury text-[10px] tracking-[0.22em] uppercase hover:border-brand hover:text-brand transition-colors cursor-pointer"
            >
              View in Person at Our SoHo Studio →
            </button>

            {/* Full Metallurgy Specifications */}
            <dl className="mt-9 border-t border-[var(--brand-surface-tint)]/65 divide-y divide-[var(--brand-surface-tint)]/65 text-[12px] font-sans-luxury">
              <div className="py-3.5 flex justify-between gap-4">
                <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Material</dt>
                <dd className="text-[#1A1417] text-right font-light">{piece.material}</dd>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Stone / Detail</dt>
                <dd className="text-[#1A1417] text-right font-light">{piece.stone}</dd>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Atelier Finish</dt>
                <dd className="text-[#1A1417] text-right font-light">{piece.finish}</dd>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <dt className="text-[#8A8185] uppercase tracking-[0.2em] text-[10px]">Assurances</dt>
                <dd className="text-[#1A1417] text-right font-light">
                  Free US overnight shipping · 30-day returns · 1-year free resizing
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Related Pieces */}
        <section className="mt-24 pt-14 border-t border-[var(--brand-surface-tint)]/65">
          <div className="flex items-baseline justify-between gap-4 mb-9">
            <h2 className="font-editorial text-[34px] text-[#1A1417]">
              Continue Exploring
            </h2>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] cursor-pointer"
            >
              Shop All 08 Pieces →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedPieces.map((rel) => {
              const relModelImage = getProductModelImage(rel.id);
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => navigate(`/product/${rel.id}`)}
                  className="group text-left cursor-pointer"
                >
                  <div className="relative w-full aspect-[4/5] bg-[var(--brand-surface-tint)]/16 border border-[var(--brand-surface-tint)]/50 overflow-hidden flex items-center justify-center p-8 transition-colors group-hover:bg-[var(--brand-surface-tint)]/28">
                    <img
                      src={rel.image}
                      alt={rel.name}
                      referrerPolicy="no-referrer"
                      className={`relative z-10 w-[76%] h-[76%] object-contain mix-blend-multiply transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        relModelImage ? 'opacity-100 group-hover:opacity-0' : 'group-hover:scale-106'
                      }`}
                    />
                    {relModelImage && (
                      <img
                        src={relModelImage}
                        alt={`Model wearing ${rel.name}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="pointer-events-none absolute inset-0 z-10 w-full h-full object-cover object-center opacity-0 scale-[1.04] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:scale-100"
                      />
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 mt-3.5">
                    <span className="font-editorial text-[20px] text-[#1A1417] group-hover:text-brand transition-colors">
                      {rel.name}
                    </span>
                    <span className="font-sans-luxury tabular-nums text-[13px] text-[#1A1417]">
                      {rel.priceFormatted}
                    </span>
                  </div>
                  <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-0.5 truncate">
                    {rel.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
