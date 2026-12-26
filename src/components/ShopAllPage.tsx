import React, { useEffect, useMemo, useState } from 'react';
import {
  COLLECTION_PIECES,
  CollectionLine,
  CollectionPiece,
  ProductFilterGroup,
  RingStyle,
  SelectionFor,
} from '../data/collection';
import { getTitaniumFinish, TitaniumFinishId } from '../data/titaniumFinishes';
import { getModelFinishOverlay } from '../data/finishFilters';
import { FinishAwareProductImage } from './FinishAwareProductImage';
import { getProductModelImage } from '../data/productModelImages';
import { useStore } from '../context/StoreContext';

type ShopSortMode = 'featured' | 'newest' | 'price-asc' | 'price-desc';
type PriceBand = 'under-350' | '350-450' | 'over-450';

interface ActiveFilters {
  availableOnline: boolean;
  madeToOrder: boolean;
  mustHave: boolean;
  categories: Exclude<ProductFilterGroup, 'All'>[];
  selectionFor: SelectionFor[];
  collections: CollectionLine[];
  ringStyles: Exclude<RingStyle, 'None'>[];
  finishes: TitaniumFinishId[];
  colours: string[];
  priceBands: PriceBand[];
  sizes: string[];
}

const EMPTY_FILTERS: ActiveFilters = {
  availableOnline: false,
  madeToOrder: false,
  mustHave: false,
  categories: [],
  selectionFor: [],
  collections: [],
  ringStyles: [],
  finishes: [],
  colours: [],
  priceBands: [],
  sizes: [],
};

const CATEGORY_OPTIONS: Exclude<ProductFilterGroup, 'All'>[] = [
  'Rings',
  'Bracelets',
  'Earrings',
  'Necklaces',
];

const SELECTION_FOR_OPTIONS: SelectionFor[] = [
  "Women's Collection",
  "Men's Collection",
  'Unisex',
];

const COLLECTION_OPTIONS: CollectionLine[] = [
  'Signature Collection',
  'Fine Stones',
  'Sculpted Metal',
  'Diamond Line',
];

const RING_STYLE_OPTIONS: Exclude<RingStyle, 'None'>[] = [
  'Signet',
  'Sculpted Band',
  'Gemstone Solitaire',
];

const FINISH_OPTIONS: { id: TitaniumFinishId; label: string }[] = [
  { id: 'natural', label: 'Natural Titanium' },
  { id: 'brushed', label: 'Brushed Titanium' },
  { id: 'silver', label: 'Silver Titanium' },
  { id: 'obsidian', label: 'Black Titanium' },
  { id: 'graphite', label: 'Graphite Titanium' },
  { id: 'rose-gold', label: 'Rose Gold Finish' },
  { id: 'yellow-gold', label: 'Yellow Gold Finish' },
  { id: 'white-gold', label: 'White Gold Finish' },
  { id: 'bronze', label: 'Bronze Titanium' },
];

const COLOUR_OPTIONS = [
  { label: 'Rose Gold', hex: '#D8A088' },
  { label: 'Yellow Gold', hex: '#DFB65D' },
  { label: 'White Gold', hex: '#ECEAE3' },
  { label: 'Silver Titanium', hex: '#D5DCE6' },
];

const PRICE_BAND_OPTIONS: { id: PriceBand; label: string }[] = [
  { id: 'under-350', label: 'Under $350' },
  { id: '350-450', label: '$350 – $450' },
  { id: 'over-450', label: '$450 & Above' },
];

const SIZE_OPTIONS = ['US 5', 'US 6', 'US 7', 'US 8', 'US 9', 'S (6.0")', 'M (6.5")', 'L (7.0")', '18"'];

const AccordionSection: React.FC<{
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-[var(--brand-surface-tint)]/65 py-5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-left cursor-pointer group"
      >
        <span className="font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-[#1A1417] group-hover:text-brand transition-colors">
          {title}
        </span>
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          aria-hidden="true"
          className={`text-[#5C5357] transition-transform duration-200 ${open ? 'rotate-0' : 'rotate-180'}`}
        >
          <path d="M3.5 10L8 5.5L12.5 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && <div className="mt-4 space-y-2.5">{children}</div>}
    </div>
  );
};

const FilterCheckbox: React.FC<{
  checked: boolean;
  label: string;
  onChange: () => void;
  swatchHex?: string;
}> = ({ checked, label, onChange, swatchHex }) => (
  <label className="flex items-center gap-3 cursor-pointer group select-none py-0.5">
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="sr-only"
    />
    <span
      aria-hidden="true"
      className={`w-[15px] h-[15px] shrink-0 border flex items-center justify-center transition-colors ${
        checked
          ? 'bg-brand border-brand text-white'
          : 'bg-white border-[#8E8589] group-hover:border-brand'
      }`}
    >
      {checked && (
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M2.2 6.2L4.8 8.8L9.8 3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
    {swatchHex && (
      <span
        aria-hidden="true"
        className="w-3 h-3 rounded-full border border-black/20 shrink-0"
        style={{ backgroundColor: swatchHex }}
      />
    )}
    <span
      className={`font-sans-luxury text-[11px] tracking-[0.16em] uppercase transition-colors ${
        checked ? 'text-[#1A1417] font-medium' : 'text-[#4C4448] group-hover:text-[#1A1417]'
      }`}
    >
      {label}
    </span>
  </label>
);

interface ShopAllPageProps {
  query: string;
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
}

export const ShopAllPage: React.FC<ShopAllPageProps> = ({ query, onOpenInquiry }) => {
  const {
    navigate,
    addToCart,
    lastAddedPieceId,
    wishlistIds,
    toggleWishlist,
  } = useStore();

  const [sortMode, setSortMode] = useState<ShopSortMode>('featured');
  const [filters, setFilters] = useState<ActiveFilters>(EMPTY_FILTERS);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectedCardFinishes, setSelectedCardFinishes] = useState<
    Record<string, TitaniumFinishId>
  >({});

  // Sync URL query params from Header Mega Menu (?category=...&collection=...&for=...)
  useEffect(() => {
    const params = new URLSearchParams(query);
    const cat = params.get('category') as Exclude<ProductFilterGroup, 'All'> | null;
    const col = params.get('collection') as CollectionLine | null;
    const selFor = params.get('for') as SelectionFor | null;

    if (cat || col || selFor) {
      setFilters({
        ...EMPTY_FILTERS,
        categories: cat && CATEGORY_OPTIONS.includes(cat) ? [cat] : [],
        collections: col && COLLECTION_OPTIONS.includes(col) ? [col] : [],
        selectionFor: selFor && SELECTION_FOR_OPTIONS.includes(selFor) ? [selFor] : [],
      });
    } else {
      setFilters(EMPTY_FILTERS);
    }
  }, [query]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileDrawerOpen]);

  const toggleArrayFilter = <K extends keyof ActiveFilters>(
    key: K,
    value: ActiveFilters[K] extends Array<infer U> ? U : never
  ) => {
    setFilters((prev) => {
      const current = prev[key] as unknown[];
      const exists = current.includes(value);
      return {
        ...prev,
        [key]: exists ? current.filter((v) => v !== value) : [...current, value],
      };
    });
  };

  const filteredAndSortedPieces = useMemo(() => {
    const list = COLLECTION_PIECES.filter((piece) => {
      if (filters.availableOnline && piece.availability !== 'Ready to ship') return false;
      if (filters.madeToOrder && piece.availability !== 'Made to order') return false;
      if (filters.mustHave && !piece.mustHave) return false;

      if (filters.categories.length > 0 && !filters.categories.includes(piece.filterGroup)) {
        return false;
      }
      if (
        filters.selectionFor.length > 0 &&
        !filters.selectionFor.some((s) => piece.selectionFor.includes(s))
      ) {
        return false;
      }
      if (filters.collections.length > 0 && !filters.collections.includes(piece.collection)) {
        return false;
      }
      if (
        filters.ringStyles.length > 0 &&
        (piece.ringStyle === 'None' || !filters.ringStyles.includes(piece.ringStyle))
      ) {
        return false;
      }
      if (
        filters.finishes.length > 0 &&
        !filters.finishes.some((f) => piece.availableFinishes.includes(f))
      ) {
        return false;
      }
      if (filters.colours.length > 0 && !filters.colours.includes(piece.colourLabel)) {
        return false;
      }
      if (filters.priceBands.length > 0) {
        const matchesBand = filters.priceBands.some((band) => {
          if (band === 'under-350') return piece.price < 350;
          if (band === '350-450') return piece.price >= 350 && piece.price <= 450;
          return piece.price > 450;
        });
        if (!matchesBand) return false;
      }
      if (
        filters.sizes.length > 0 &&
        !filters.sizes.some((sz) => piece.sizes.includes(sz))
      ) {
        return false;
      }

      return true;
    });

    if (sortMode === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortMode === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortMode === 'newest') {
      return [...list].sort((a, b) => b.releaseOrder - a.releaseOrder);
    }
    return list;
  }, [filters, sortMode]);

  // Build active removable chips
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.availableOnline) {
      chips.push({
        key: 'availableOnline',
        label: 'Available Online',
        onRemove: () => setFilters((p) => ({ ...p, availableOnline: false })),
      });
    }
    if (filters.madeToOrder) {
      chips.push({
        key: 'madeToOrder',
        label: 'Made to Order',
        onRemove: () => setFilters((p) => ({ ...p, madeToOrder: false })),
      });
    }
    if (filters.mustHave) {
      chips.push({
        key: 'mustHave',
        label: 'Must Have',
        onRemove: () => setFilters((p) => ({ ...p, mustHave: false })),
      });
    }
    filters.categories.forEach((v) =>
      chips.push({
        key: `cat-${v}`,
        label: v,
        onRemove: () => toggleArrayFilter('categories', v),
      })
    );
    filters.selectionFor.forEach((v) =>
      chips.push({
        key: `for-${v}`,
        label: v,
        onRemove: () => toggleArrayFilter('selectionFor', v),
      })
    );
    filters.collections.forEach((v) =>
      chips.push({
        key: `col-${v}`,
        label: v,
        onRemove: () => toggleArrayFilter('collections', v),
      })
    );
    filters.ringStyles.forEach((v) =>
      chips.push({
        key: `style-${v}`,
        label: v,
        onRemove: () => toggleArrayFilter('ringStyles', v),
      })
    );
    filters.finishes.forEach((v) =>
      chips.push({
        key: `fin-${v}`,
        label: getTitaniumFinish(v).name,
        onRemove: () => toggleArrayFilter('finishes', v),
      })
    );
    filters.colours.forEach((v) =>
      chips.push({
        key: `clr-${v}`,
        label: v,
        onRemove: () => toggleArrayFilter('colours', v),
      })
    );
    filters.priceBands.forEach((v) => {
      const label = PRICE_BAND_OPTIONS.find((b) => b.id === v)?.label ?? v;
      chips.push({
        key: `price-${v}`,
        label,
        onRemove: () => toggleArrayFilter('priceBands', v),
      });
    });
    filters.sizes.forEach((v) =>
      chips.push({
        key: `sz-${v}`,
        label: `Size ${v}`,
        onRemove: () => toggleArrayFilter('sizes', v),
      })
    );
    return chips;
  }, [filters]);

  const clearAllFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSortMode('featured');
    if (query) navigate('/shop');
  };

  const getActiveFinishForCard = (piece: CollectionPiece): TitaniumFinishId => {
    return selectedCardFinishes[piece.id] || piece.availableFinishes[0] || 'natural';
  };

  const renderSidebarContent = () => (
    <div>
      {/* SORT BY — Crisp Radio Circles matching Luxury Reference */}
      <div className="pb-6">
        <p className="font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-[#1A1417] mb-4">
          Sort By
        </p>
        <div role="radiogroup" aria-label="Sort products" className="space-y-3">
          {(
            [
              { id: 'featured', label: 'Recommended' },
              { id: 'newest', label: 'Newest' },
              { id: 'price-asc', label: 'Price Low to High' },
              { id: 'price-desc', label: 'Price High to Low' },
            ] as { id: ShopSortMode; label: string }[]
          ).map((opt) => {
            const active = sortMode === opt.id;
            return (
              <label
                key={opt.id}
                className="flex items-center gap-3 cursor-pointer group select-none"
              >
                <input
                  type="radio"
                  name="shop-sort"
                  checked={active}
                  onChange={() => setSortMode(opt.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`w-[16px] h-[16px] rounded-full border flex items-center justify-center transition-colors ${
                    active
                      ? 'border-brand'
                      : 'border-[#7E767A] group-hover:border-brand'
                  }`}
                >
                  {active && <span className="w-[8px] h-[8px] rounded-full bg-brand" />}
                </span>
                <span
                  className={`font-sans-luxury text-[11px] tracking-[0.16em] uppercase transition-colors ${
                    active ? 'text-[#1A1417] font-medium' : 'text-[#4C4448] group-hover:text-[#1A1417]'
                  }`}
                >
                  {opt.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* FILTER BY — Primary Availability Checkboxes */}
      <div className="border-t border-[var(--brand-surface-tint)]/65 py-5">
        <p className="font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-[#1A1417] mb-4">
          Filter By
        </p>
        <div className="space-y-2.5">
          <FilterCheckbox
            checked={filters.availableOnline}
            label="Available Online"
            onChange={() =>
              setFilters((p) => ({ ...p, availableOnline: !p.availableOnline }))
            }
          />
          <FilterCheckbox
            checked={filters.madeToOrder}
            label="Made to Order"
            onChange={() =>
              setFilters((p) => ({ ...p, madeToOrder: !p.madeToOrder }))
            }
          />
          <FilterCheckbox
            checked={filters.mustHave}
            label="Must Have"
            onChange={() => setFilters((p) => ({ ...p, mustHave: !p.mustHave }))}
          />
        </div>
      </div>

      {/* Collapsible Filter Accordions */}
      <AccordionSection title="Category" defaultOpen>
        {CATEGORY_OPTIONS.map((cat) => (
          <FilterCheckbox
            key={cat}
            checked={filters.categories.includes(cat)}
            label={cat}
            onChange={() => toggleArrayFilter('categories', cat)}
          />
        ))}
      </AccordionSection>

      <AccordionSection title="Selection For" defaultOpen>
        {SELECTION_FOR_OPTIONS.map((sel) => (
          <FilterCheckbox
            key={sel}
            checked={filters.selectionFor.includes(sel)}
            label={sel}
            onChange={() => toggleArrayFilter('selectionFor', sel)}
          />
        ))}
      </AccordionSection>

      <AccordionSection title="Collection" defaultOpen>
        {COLLECTION_OPTIONS.map((col) => (
          <FilterCheckbox
            key={col}
            checked={filters.collections.includes(col)}
            label={col}
            onChange={() => toggleArrayFilter('collections', col)}
          />
        ))}
      </AccordionSection>

      <AccordionSection title="Ring Style" defaultOpen={false}>
        {RING_STYLE_OPTIONS.map((style) => (
          <FilterCheckbox
            key={style}
            checked={filters.ringStyles.includes(style)}
            label={style}
            onChange={() => toggleArrayFilter('ringStyles', style)}
          />
        ))}
      </AccordionSection>

      <AccordionSection title="Material / Finish" defaultOpen={false}>
        {FINISH_OPTIONS.map((fin) => (
          <FilterCheckbox
            key={fin.id}
            checked={filters.finishes.includes(fin.id)}
            label={fin.label}
            onChange={() => toggleArrayFilter('finishes', fin.id)}
          />
        ))}
      </AccordionSection>

      <AccordionSection title="Colour" defaultOpen={false}>
        {COLOUR_OPTIONS.map((clr) => (
          <FilterCheckbox
            key={clr.label}
            checked={filters.colours.includes(clr.label)}
            label={clr.label}
            swatchHex={clr.hex}
            onChange={() => toggleArrayFilter('colours', clr.label)}
          />
        ))}
      </AccordionSection>

      <AccordionSection title="Price Range" defaultOpen={false}>
        {PRICE_BAND_OPTIONS.map((band) => (
          <FilterCheckbox
            key={band.id}
            checked={filters.priceBands.includes(band.id)}
            label={band.label}
            onChange={() => toggleArrayFilter('priceBands', band.id)}
          />
        ))}
      </AccordionSection>

      <AccordionSection title="Size" defaultOpen={false}>
        <div className="flex flex-wrap gap-2 pt-1">
          {SIZE_OPTIONS.map((sz) => {
            const active = filters.sizes.includes(sz);
            return (
              <button
                key={sz}
                type="button"
                onClick={() => toggleArrayFilter('sizes', sz)}
                className={`min-h-[34px] px-2.5 text-[10px] font-sans-luxury tabular-nums tracking-[0.14em] border transition-colors cursor-pointer ${
                  active
                    ? 'bg-brand text-white border-brand'
                    : 'bg-white text-[#4C4448] border-[var(--brand-surface-tint)] hover:border-brand'
                }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </AccordionSection>
    </div>
  );

  return (
    <main className="w-full bg-white text-[#1A1417] pt-24 md:pt-28 pb-24">
      {/* Editorial Breadcrumb & Title Header */}
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 pb-10 border-b border-[var(--brand-surface-tint)]/65">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[11px] font-sans-luxury tracking-[0.2em] uppercase text-[#8A8185] mb-5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-brand transition-colors cursor-pointer"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#1A1417]">Shop All</span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="font-editorial font-normal text-[44px] sm:text-[54px] md:text-[62px] leading-[1.02] tracking-[0.02em] text-[#1A1417]">
              The Complete Collection.
            </h1>
            <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#6E656A] mt-3 max-w-[56ch]">
              Architectural rings, sculpted cuffs, hollow-form hoops, and solitaire pendants milled from aerospace Grade-5 titanium in our SoHo studio.
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onOpenInquiry('custom')}
              className="font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer"
            >
              Commission a Custom Piece →
            </button>
          </div>
        </div>
      </section>

      {/* Main Split Layout: Sticky Luxury Left Sidebar + Product Grid */}
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 pt-10">
        {/* Mobile Filter & Sort Trigger Bar */}
        <div className="flex lg:hidden items-center justify-between gap-4 pb-6 mb-6 border-b border-[var(--brand-surface-tint)]/65">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex items-center gap-2.5 min-h-[42px] px-4 border border-[#1A1417] text-[11px] font-sans-luxury font-medium tracking-[0.22em] uppercase text-[#1A1417] cursor-pointer"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
            </svg>
            <span>Filter & Sort{activeChips.length > 0 ? ` (${activeChips.length})` : ''}</span>
          </button>

          <span className="font-sans-luxury tabular-nums text-[11px] tracking-[0.18em] uppercase text-[#7A7175]">
            {filteredAndSortedPieces.length} {filteredAndSortedPieces.length === 1 ? 'Piece' : 'Pieces'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-start">
          {/* Desktop Sticky Left Filter Sidebar */}
          <aside
            aria-label="Product Filters and Sorting"
            className="hidden lg:block lg:col-span-3 lg:sticky lg:top-[98px] lg:max-h-[calc(100vh-118px)] lg:overflow-y-auto pr-4"
          >
            {renderSidebarContent()}
          </aside>

          {/* Right Product Grid & Active Filter Chips */}
          <div className="lg:col-span-9">
            {/* Live Count & Removable Active Filter Chips */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-7 border-b border-[var(--brand-surface-tint)]/65">
              <p className="font-sans-luxury tabular-nums text-[11px] tracking-[0.2em] uppercase text-[#6E656A]">
                Showing {filteredAndSortedPieces.length} of {COLLECTION_PIECES.length} pieces
              </p>

              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="font-sans-luxury text-[10px] font-medium tracking-[0.22em] uppercase text-brand hover:underline cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>

            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-7">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--brand-surface-tint)]/18 border border-[var(--brand-surface-tint)]/65 text-[10px] font-sans-luxury tracking-[0.16em] uppercase text-[#1A1417] hover:border-brand transition-colors cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <span aria-hidden="true" className="text-[#8A8185]">
                      ×
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Empty State */}
            {filteredAndSortedPieces.length === 0 ? (
              <div className="py-20 text-center border border-[var(--brand-surface-tint)]/60 bg-[var(--brand-surface-tint)]/20 px-6">
                <p className="font-editorial text-[32px] text-[#1A1417]">
                  No pieces match your current selection.
                </p>
                <p className="font-sans-luxury font-light text-[13px] text-[#6E656A] mt-2 max-w-[42ch] mx-auto">
                  Adjust or clear one of your filters, or commission a bespoke edition directly with our SoHo jewellers.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="min-h-[44px] px-7 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInquiry('custom')}
                    className="min-h-[44px] px-6 border border-[#1A1417] text-[#1A1417] font-sans-luxury text-[11px] tracking-[0.22em] uppercase hover:border-brand hover:text-brand transition-colors cursor-pointer"
                  >
                    Bespoke Request
                  </button>
                </div>
              </div>
            ) : (
              /* Luxury 3-Column Product Grid */
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-12">
                {filteredAndSortedPieces.map((piece) => {
                  const activeFinishId = getActiveFinishForCard(piece);
                  const activeFinish = getTitaniumFinish(activeFinishId);
                  const modelFinishOverlay = getModelFinishOverlay(piece.id, activeFinishId);
                  const modelImage = getProductModelImage(piece.id);
                  const isAdded = lastAddedPieceId === piece.id;
                  const isSaved = wishlistIds.includes(piece.id);

                  return (
                    <article key={piece.id} className="group flex flex-col h-full">
                      {/* Studio Image Frame with Interactive Finish Preview & Model Hover */}
                      <div
                        onClick={() => navigate(`/product/${piece.id}`)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/product/${piece.id}`);
                          }
                        }}
                        aria-label={`View ${piece.name}, ${piece.priceFormatted}`}
                        className="relative w-full aspect-[4/5] bg-[var(--brand-surface-tint)]/16 border border-[var(--brand-surface-tint)]/50 overflow-hidden cursor-pointer flex items-center justify-center p-8 transition-colors duration-300 group-hover:bg-[var(--brand-surface-tint)]/28 group-hover:border-[var(--brand-surface-tint)]"
                      >
                        {/* Wishlist Heart Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(piece.id);
                          }}
                          aria-label={isSaved ? `Remove ${piece.name} from saved` : `Save ${piece.name}`}
                          className="absolute top-3.5 right-3.5 z-20 w-9 h-9 inline-flex items-center justify-center text-[#7A7175] hover:text-brand bg-white/75 backdrop-blur-[2px] transition-colors cursor-pointer"
                        >
                          <svg
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill={isSaved ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="1.5"
                            className={isSaved ? 'text-brand' : ''}
                          >
                            <path
                              d="M12 20.5s-7.5-4.7-9.5-9.2C1.2 8.2 3.2 5 6.5 5c1.9 0 3.5 1 4.5 2.4C12 6 13.6 5 15.5 5c3.3 0 5.3 3.2 4 6.3-2 4.5-7.5 9.2-7.5 9.2z"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>

                        {/* Studio Product Cutout (Updates ONLY metal finish; stones & diamonds remain natural) */}
                        <FinishAwareProductImage
                          pieceId={piece.id}
                          src={piece.image}
                          alt={`${piece.name} — ${activeFinish.name}`}
                          finishId={activeFinishId}
                          loading="lazy"
                          className={`relative z-10 w-[78%] max-h-[78%] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            modelImage ? 'opacity-100 group-hover:opacity-0' : 'group-hover:scale-106'
                          }`}
                        />

                        {/* Corresponding Model Lifestyle Image on Hover */}
                        {modelImage && (
                          <div className="pointer-events-none absolute inset-0 z-10 opacity-0 scale-[1.04] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:scale-100">
                            <img
                              src={modelImage}
                              alt={`Model wearing ${piece.name}`}
                              referrerPolicy="no-referrer"
                              loading="lazy"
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

                        {/* Hover Tray: View Piece + Outline Cart Icon Button (consistent with Homepage) */}
                        <div className="absolute inset-x-4 bottom-4 z-20 flex items-center gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 transition-all duration-300 ease-out">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/product/${piece.id}`);
                            }}
                            className="flex-1 min-h-[42px] px-3 bg-white/95 text-[#1A1417] border border-[var(--brand-surface-tint)] text-[10px] font-sans-luxury font-medium tracking-[0.2em] uppercase hover:border-brand hover:text-brand transition-colors cursor-pointer whitespace-nowrap"
                          >
                            View Piece
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              addToCart(piece, { finishId: activeFinishId });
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
                            <span
                              role="tooltip"
                              className="pointer-events-none absolute -top-9 right-0 px-2.5 py-1 bg-[#1A1417] text-white font-sans-luxury text-[9px] tracking-[0.18em] uppercase whitespace-nowrap opacity-0 translate-y-1 group-hover/cart:opacity-100 group-hover/cart:translate-y-0 transition-all duration-200"
                            >
                              {isAdded ? 'Added' : 'Add to Cart'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Product Typography + Interactive Finish Swatches */}
                      <div className="pt-4 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-baseline justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => navigate(`/product/${piece.id}`)}
                              className="font-editorial text-[22px] text-[#1A1417] leading-snug text-left truncate hover:text-brand transition-colors cursor-pointer"
                            >
                              {piece.name}
                            </button>
                            <span className="font-sans-luxury tabular-nums text-[14px] text-[#1A1417] whitespace-nowrap">
                              {piece.priceFormatted}
                            </span>
                          </div>
                          <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-0.5 truncate">
                            {piece.collection} · {activeFinish.shortName}
                          </p>
                        </div>

                        {/* Interactive Finish Swatch Dots */}
                        <div className="flex items-center justify-between pt-1.5">
                          <div className="flex items-center gap-1.5">
                            {piece.availableFinishes.map((fid) => {
                              const fin = getTitaniumFinish(fid);
                              const selected = fid === activeFinishId;
                              return (
                                <button
                                  key={fid}
                                  type="button"
                                  onClick={() =>
                                    setSelectedCardFinishes((prev) => ({
                                      ...prev,
                                      [piece.id]: fid,
                                    }))
                                  }
                                  title={fin.name}
                                  aria-label={`Select ${fin.name} for ${piece.name}`}
                                  aria-pressed={selected}
                                  className={`w-5 h-5 rounded-full p-[2px] border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-1 ${
                                    selected
                                      ? 'border-[var(--brand-accent)] ring-1 ring-[var(--brand-accent)] ring-offset-1 scale-110'
                                      : 'border-transparent hover:border-[var(--brand-surface-tint)] hover:scale-105'
                                  }`}
                                >
                                  <span
                                    className="block w-full h-full rounded-full border border-black/20"
                                    style={{ background: fin.swatchGradient }}
                                  />
                                </button>
                              );
                            })}
                          </div>

                          <span className="font-sans-luxury text-[10px] tracking-[0.16em] uppercase text-[#8A8185]">
                            {piece.availability}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter and Sort Collection"
          className="fixed inset-0 z-50 flex justify-start bg-brand/55 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full max-w-[360px] h-full bg-white text-[#1A1417] flex flex-col justify-between overflow-y-auto px-6 py-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-5 mb-5 border-b border-[var(--brand-surface-tint)]/65">
                <span className="font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase text-brand">
                  Filter & Sort
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="min-w-[40px] min-h-[40px] text-[11px] font-sans-luxury tracking-[0.2em] uppercase text-[#5C5357] cursor-pointer"
                >
                  Close
                </button>
              </div>
              {renderSidebarContent()}
            </div>

            <div className="pt-5 mt-6 border-t border-[var(--brand-surface-tint)]/65 flex gap-3">
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex-1 min-h-[44px] border border-[var(--brand-surface-tint)] font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#5C5357] cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex-1 min-h-[44px] bg-brand text-white font-sans-luxury text-[10px] font-medium tracking-[0.2em] uppercase cursor-pointer"
              >
                Show ({filteredAndSortedPieces.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
