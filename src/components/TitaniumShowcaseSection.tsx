import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useStore } from '../context/StoreContext';
import { BrandThemeId, DEFAULT_BRAND_THEME } from '../data/themes';
import { PRODUCT_MODEL_IMAGES } from '../data/productModelImages';
import centerModelImg from '../assets/images/titanium_showcase_center_model_1797937226158.jpg';
import orbisSignetImg from '../assets/images/titanium_prod_orbis_signet_1797937221744.jpg';
import veraCuffImg from '../assets/images/titanium_prod_vera_cuff_1797937230321.jpg';
import miraLineImg from '../assets/images/titanium_prod_mira_line_1797937232220.jpg';
import asterStoneImg from '../assets/images/titanium_prod_aster_stone_1797937222619.jpg';

gsap.registerPlugin(ScrollTrigger);

interface ShowcaseItem {
  id: string;
  name: string;
  image: string;
  alt: string;
}

const LEFT_SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'orbis-signet',
    name: 'Orbis Signet',
    image: orbisSignetImg,
    alt: 'Orbis Signet — mirror-polished Grade-5 titanium ring with oval deep crimson garnet on alabaster stone',
  },
  {
    id: 'vera-cuff',
    name: 'Vera Cuff',
    image: veraCuffImg,
    alt: 'Vera Cuff — sculpted Grade-5 titanium open cuff bracelet with saltwater Akoya pearl on alabaster stone',
  },
];

const RIGHT_SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'mira-line',
    name: 'Mira Line',
    image: miraLineImg,
    alt: 'Mira Line — articulated silver Grade-5 titanium diamond tennis bracelet on alabaster stone',
  },
  {
    id: 'aster-stone',
    name: 'Aster Stone',
    image: asterStoneImg,
    alt: 'Aster Stone — cool rhodium-mirror Grade-5 titanium split-shank ring with oval Ceylon sapphire on alabaster stone',
  },
];

interface ShowcaseProductCardProps {
  item: ShowcaseItem;
  onSelect: (id: string) => void;
}

const ShowcaseProductCard: React.FC<ShowcaseProductCardProps> = ({ item, onSelect }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const modelImage = PRODUCT_MODEL_IMAGES[item.id];

  return (
    <button
      type="button"
      data-showcase-item
      onClick={() => onSelect(item.id)}
      aria-label={`View ${item.name}`}
      className="group relative flex flex-col w-full text-left cursor-pointer border border-[var(--brand-accent)]/20 bg-[var(--card-bg)] p-0 overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[var(--brand-accent)]/55 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-accent)]/75 focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--brand-surface-tint)]"
    >
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-[var(--card-bg)] transition-colors duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
        {imgFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-brand group-hover:opacity-0 transition-opacity duration-500">
            <span className="font-editorial text-[24px] text-[var(--brand-hero-ink)]">{item.name}</span>
            <span className="font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-white/65 mt-2">
              Grade-5 Titanium
            </span>
          </div>
        ) : (
          <img
            src={item.image}
            alt={item.alt}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 group-hover:opacity-0 group-hover:scale-[1.03]"
          />
        )}

        {/* Model lifestyle image crossfade on hover */}
        {modelImage && (
          <img
            src={modelImage}
            alt={`Model wearing ${item.name}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-0 scale-[1.04] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:scale-100"
          />
        )}

        {/* Hover-Only Bottom Overlay Inside Card Image */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5 pb-4 pt-16 flex items-end justify-between gap-4 opacity-0 translate-y-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0"
          style={{
            background:
              'linear-gradient(to top, rgba(var(--brand-primary-rgb), 0.96) 0%, rgba(var(--brand-primary-rgb), 0.72) 52%, rgba(var(--brand-primary-rgb), 0) 100%)',
          }}
        >
          <span className="font-editorial font-normal text-[22px] sm:text-[24px] leading-tight tracking-[0.02em] text-[var(--brand-hero-ink)]">
            {item.name}
          </span>
          <span className="inline-flex items-center gap-2 font-sans-luxury text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--brand-hero-ink)] shrink-0 pb-1">
            <span>View Piece</span>
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </span>
        </div>
      </div>
    </button>
  );
};

interface TitaniumShowcaseSectionProps {
  brandTheme?: BrandThemeId;
}

/**
 * Editorial Genuine Titanium Jewellery Showcase — placed directly after
 * "The Titanium & Co. U.S. Standard." featuring four studio product photographs
 * framing a full-height centerpiece model portrait. Dynamically linked to the
 * active website theme color via bg-brand and data-brand-surface="primary".
 */
export const TitaniumShowcaseSection: React.FC<TitaniumShowcaseSectionProps> = ({
  brandTheme = DEFAULT_BRAND_THEME,
}) => {
  const { navigate } = useStore();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [centerImgFailed, setCenterImgFailed] = useState(false);
  void brandTheme;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-showcase-header]', {
        y: 24,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: section,
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('[data-showcase-center]', {
        scale: 0.985,
        opacity: 0,
        duration: 0.95,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-showcase-grid]',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('[data-showcase-item]', {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-showcase-grid]',
          start: 'top 84%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const handleSelectProduct = (id: string) => {
    navigate(`/product/${id}`);
  };

  return (
    <section
      id="titanium-showcase"
      ref={sectionRef}
      data-header-theme="light"
      aria-label="Genuine Titanium Jewellery Showcase"
      className="relative z-20 w-full bg-[var(--brand-surface-tint)] text-[var(--brand-accent)] border-t border-[var(--brand-accent)]/15 transition-colors duration-300"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-14 sm:py-16 md:py-20">
        {/* Balanced Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-12 pb-10 border-b border-[var(--brand-accent)]/20">
          <div data-showcase-header>
            <p className="font-sans-luxury text-[11px] font-normal tracking-[0.26em] uppercase text-[var(--brand-accent)]/80 mb-3">
              Genuine Grade-5 Titanium
            </p>
            <h2
              className="font-editorial font-normal text-[36px] sm:text-[44px] md:text-[50px] leading-[1.06] tracking-[0.02em] text-[var(--brand-accent)] max-w-2xl"
              style={{ textWrap: 'balance' }}
            >
              Sculpted for the hand. Forged to endure.
            </h2>
          </div>

          <p
            data-showcase-header
            className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#1A1417]/85 max-w-[38ch] lg:text-right shrink-0"
          >
            Signature titanium pieces photographed on honed alabaster stone, balanced around our studio lookbook portrait.
          </p>
        </div>

        {/* Symmetric 3-Column Editorial Triptych: 2 Products · Center Model Portrait · 2 Products */}
        <div
          data-showcase-grid
          className="mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-[1fr_1.16fr_1fr] gap-8 lg:gap-10 items-stretch"
        >
          {/* Left Pair of Genuine Titanium Pieces */}
          <div className="order-2 lg:order-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-8 lg:gap-10 justify-between">
            {LEFT_SHOWCASE_ITEMS.map((item) => (
              <ShowcaseProductCard
                key={item.id}
                item={item}
                onSelect={handleSelectProduct}
              />
            ))}
          </div>

          {/* Centerpiece Full-Height Editorial Model Portrait */}
          <figure
            data-showcase-center
            className="order-1 lg:order-2 flex flex-col w-full max-w-[520px] mx-auto lg:max-w-none"
          >
            <div className="relative flex-1 w-full aspect-[3/4] lg:aspect-auto lg:min-h-full overflow-hidden bg-white/30 border border-[var(--brand-accent)]/20">
              {centerImgFailed ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[var(--brand-surface-tint)]/20 to-[var(--brand-surface-tint)]/45">
                  <span className="font-editorial text-[28px] text-[#1A1417]">
                    Titanium &amp; Co.
                  </span>
                  <span className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#6E656A] mt-2">
                    Grade-5 Titanium Lookbook
                  </span>
                </div>
              ) : (
                <img
                  src={centerModelImg}
                  alt="Model wearing genuine Grade-5 titanium ring, architectural cuff bracelet, and diamond bezel pendant"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setCenterImgFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              )}
            </div>
          </figure>

          {/* Right Pair of Genuine Titanium Pieces */}
          <div className="order-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-8 lg:gap-10 justify-between">
            {RIGHT_SHOWCASE_ITEMS.map((item) => (
              <ShowcaseProductCard
                key={item.id}
                item={item}
                onSelect={handleSelectProduct}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
