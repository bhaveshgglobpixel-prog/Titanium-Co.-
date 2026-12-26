import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ProductFilterGroup } from '../data/collection';
import { PRODUCT_MODEL_IMAGES } from '../data/productModelImages';
import { useStore } from '../context/StoreContext';

gsap.registerPlugin(ScrollTrigger);

interface CategoryItem {
  name: Exclude<ProductFilterGroup, 'All'>;
  image: string;
  modelImage: string;
}

const CATEGORY_SHOWCASE: CategoryItem[] = [
  {
    name: 'Rings',
    image: '/assets/rings/orbis_rose_gold.png',
    modelImage: PRODUCT_MODEL_IMAGES['orbis-signet'],
  },
  {
    name: 'Bracelets',
    image: '/assets/collection/vera_cuff_yellow_gold.png',
    modelImage: PRODUCT_MODEL_IMAGES['vera-cuff'],
  },
  {
    name: 'Earrings',
    image: '/assets/collection/lyra_hoops_rose_gold.png',
    modelImage: PRODUCT_MODEL_IMAGES['lyra-hoops'],
  },
  {
    name: 'Necklaces',
    image: '/assets/collection/solis_pendant_yellow_gold.png',
    modelImage: PRODUCT_MODEL_IMAGES['solis-pendant'],
  },
];

const US_CLIENT_SERVICES = [
  {
    id: 'shipping',
    eyebrow: 'FedEx Priority Overnight',
    title: 'Complimentary U.S. Shipping',
    detail: 'Insured overnight delivery across all 50 states.',
  },
  {
    id: 'returns',
    eyebrow: 'Prepaid Insured Label',
    title: '30-Day Returns & Exchanges',
    detail: 'Free exchanges or refunds with a prepaid label.',
  },
  {
    id: 'sizing',
    eyebrow: 'SoHo Bench Precision',
    title: 'Complimentary U.S. Resizing',
    detail: 'Free resizing by our New York jewellers for one year.',
  },
  {
    id: 'care',
    eyebrow: 'Lifetime Atelier Guarantee',
    title: 'Prong & Finish Care for Life',
    detail: 'Lifetime cleaning, prong checks, and refinishing.',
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

interface CategoryCardProps {
  category: CategoryItem;
  onSelect: (category: CategoryItem['name']) => void;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ category, onSelect }) => {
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

    img.style.transform = `perspective(800px) rotateX(${(-ny * 8).toFixed(2)}deg) rotateY(${(nx * 10).toFixed(2)}deg) translate3d(${(nx * 8).toFixed(1)}px, ${(ny * 6 - 4).toFixed(1)}px, 0) scale(1.06)`;

    if (sheen) {
      sheen.style.opacity = '1';
      sheen.style.transform = `translate3d(${(nx * 40).toFixed(1)}%, ${(ny * 40).toFixed(1)}%, 0)`;
    }
  };

  const handlePointerLeave = () => {
    const img = imgRef.current;
    const sheen = sheenRef.current;
    if (img) {
      img.style.transform =
        'perspective(800px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0) scale(1)';
    }
    if (sheen) {
      sheen.style.opacity = '0';
    }
  };

  return (
    <article data-product-card className="group flex flex-col">
      <button
        type="button"
        onClick={() => onSelect(category.name)}
        aria-label={`Browse ${category.name}`}
        className="w-full text-center cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
      >
        {/* Minimal Uniform 4:5 Studio Plinth Frame with Model Hover Preview */}
        <div
          ref={frameRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="relative w-full aspect-[4/5] bg-[var(--brand-surface-tint)]/15 border border-[var(--brand-surface-tint)]/50 overflow-hidden flex items-center justify-center p-8 transition-colors duration-300 group-hover:bg-[var(--brand-surface-tint)]/28 group-hover:border-[var(--brand-surface-tint)]"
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

          <img
            ref={imgRef}
            src={category.image}
            alt={category.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="relative z-10 w-[78%] h-[78%] object-contain select-none mix-blend-multiply transition-all duration-500 ease-out will-change-transform opacity-100 group-hover:opacity-0"
          />

          {/* Smooth Corresponding Model Lifestyle Image on Hover */}
          <img
            src={category.modelImage}
            alt={`Model wearing ${category.name}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="pointer-events-none absolute inset-0 z-10 w-full h-full object-cover object-center select-none opacity-0 scale-[1.04] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:scale-100"
          />
        </div>

        <h3 className="mt-5 font-editorial font-normal text-[23px] text-[#1A1417] tracking-[0.02em] leading-snug group-hover:text-brand transition-colors">
          {category.name}
        </h3>
      </button>
    </article>
  );
};

interface AllProductsSectionProps {
  onOpenInquiry?: (mode: 'custom' | 'visit') => void;
}

export const AllProductsSection: React.FC<AllProductsSectionProps> = () => {
  const { navigate } = useStore();

  const sectionRef = useRef<HTMLElement | null>(null);
  const topRuleRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const assuranceRuleRef = useRef<HTMLDivElement | null>(null);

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
        stagger: { amount: 0.42, from: 'start' },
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

  return (
    <section
      id="all-products"
      ref={sectionRef}
      data-header-theme="light"
      aria-label="Shop by Category"
      className="relative z-20 w-full bg-white text-[#1A1417] border-t border-[#EAEAEA]"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-14 sm:py-16 md:py-20">
        {/* Balanced Two-Column Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-12 pb-10">
          <h2
            data-shop-header
            className="font-editorial font-normal text-[40px] sm:text-[50px] md:text-[56px] leading-[1.04] tracking-[0.02em] text-[var(--brand-accent)] max-w-2xl"
            style={{ textWrap: 'balance' }}
          >
            All pieces, forged for daily permanence.
          </h2>

          <div
            data-shop-header
            className="lg:text-right max-w-[40ch] shrink-0 lg:pb-1"
          >
            <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#5C5357]">
              Explore four essential forms in aerospace Grade-5 titanium—engineered to resist wear, feel featherlight on the skin, and endure every day.
            </p>
            <p className="mt-3.5 font-sans-luxury text-[10px] font-normal tracking-[0.24em] uppercase text-[#8A8185]">
              Rings · Bracelets · Earrings · Necklaces
            </p>
          </div>
        </div>

        {/* Animated Sweeping Hairline Rule */}
        <div ref={topRuleRef} className="w-full h-px bg-[#EAEAEA]" aria-hidden="true" />

        {/* Minimal 4-Category Showcase Grid: Image + Category Name Only */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 xl:gap-x-7 gap-y-12 pt-10 md:pt-12"
        >
          {CATEGORY_SHOWCASE.map((category) => (
            <CategoryCard
              key={category.name}
              category={category}
              onSelect={(name) => navigate(`/shop?category=${encodeURIComponent(name)}`)}
            />
          ))}
        </div>

        {/* Authentic U.S. Flagship Client Services Section (New York / All 50 States Standard) */}
        <div ref={assuranceRuleRef} className="w-full h-px bg-[var(--brand-surface-tint)]/70 mt-16 md:mt-20" aria-hidden="true" />

        <div className="pt-14 md:pt-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <p className="font-sans-luxury text-[11px] font-normal tracking-[0.26em] uppercase text-[#7A7175] mb-3">
                Client Services · New York Flagship
              </p>
              <h3
                className="font-editorial font-normal text-[34px] sm:text-[42px] leading-[1.06] tracking-[0.02em] text-brand"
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
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[var(--brand-surface-tint)]/70"
          >
            {US_CLIENT_SERVICES.map((item) => (
              <div
                key={item.id}
                data-assurance-item
                className="py-8 md:py-10 sm:pr-7 lg:px-7 first:lg:pl-0 last:lg:pr-0 border-b lg:border-b-0 lg:border-r last:lg:border-r-0 border-[var(--brand-surface-tint)]/70 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 bg-[var(--brand-surface-tint)]/30 border border-[var(--brand-surface-tint)]/80 text-brand flex items-center justify-center mb-6">
                    <ServiceOutlineIcon id={item.id} />
                  </div>
                  <p className="font-sans-luxury text-[10px] font-normal tracking-[0.22em] uppercase text-[#8A8185]">
                    {item.eyebrow}
                  </p>
                  <h4 className="font-editorial font-normal text-[23px] leading-snug text-[#1A1417] mt-2">
                    {item.title}
                  </h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
