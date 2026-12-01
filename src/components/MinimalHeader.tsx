import React, { useEffect } from 'react';
import { STORY_CHAPTERS } from '../data/chapters';

interface MinimalHeaderProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onJumpToProgress: (progress: number) => void;
  onJumpToCollection?: () => void;
  onJumpToSection?: (sectionId: string) => void;
  onOpenInquiry?: (mode: 'custom' | 'visit') => void;
  activeChapterId: string;
  activeSectionId?: string;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  surfaceTheme?: 'dark' | 'light';
}

const OFFICIAL_LOGO_SRC = '/assets/aistudio/Titanium___Co.___original_brand_mark_21dbdf04.svg';

const PRIMARY_NAV_ITEMS = [
  { id: 'collection', label: 'Collection' },
  { id: 'all-products', label: 'Shop All' },
  { id: 'atelier-bench', label: 'The Bench' },
  { id: 'bespoke', label: 'Bespoke' },
  { id: 'care', label: 'Care' },
] as const;

/**
 * Adaptive High-Contrast Luxury Top Navigation Bar (3-Zone Top Bar Contract):
 *
 * - Against primary deep burgundy `#311521` sections (`surfaceTheme === 'dark'`):
 *     Header renders in pure `#FFFFFF` white with the official Titanium & Co. logo in
 *     exact primary `#311521` burgundy, crisp burgundy menu links, and a solid `#311521` CTA.
 * - Against crisp white / ivory sections (`surfaceTheme === 'light'`):
 *     Header inverts cleanly to `#311521` primary burgundy with the native white brand mark,
 *     crisp white menu links, and a pure white CTA button.
 */
export const MinimalHeader: React.FC<MinimalHeaderProps> = ({
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onJumpToProgress,
  onJumpToCollection,
  onJumpToSection,
  onOpenInquiry,
  activeChapterId,
  activeSectionId = 'hero',
  reducedMotion,
  onToggleReducedMotion,
  surfaceTheme = 'dark',
}) => {
  // Primary burgundy background behind header -> crisp WHITE header with PRIMARY #311521 logo
  // White/light background behind header -> PRIMARY #311521 header with crisp WHITE logo
  const isWhiteBar = surfaceTheme === 'dark' && !menuOpen;

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMenu();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, onCloseMenu]);

  const handleNavClick = (sectionId: string) => {
    onCloseMenu();
    if (sectionId === 'collection' && onJumpToCollection) {
      onJumpToCollection();
    } else if (onJumpToSection) {
      onJumpToSection(sectionId);
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 h-16 md:h-[74px] transition-colors duration-300 ${
          menuOpen
            ? 'bg-brand-dark border-b border-white/12 text-white'
            : isWhiteBar
              ? 'bg-white border-b border-[#EAE4E7] text-brand'
              : 'bg-brand border-b border-white/12 text-white'
        }`}
      >
        <div className="w-full h-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark (exact 185:29 aspect ratio, switches between primary & pure white) */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onCloseMenu();
              onJumpToProgress(0);
            }}
            aria-label="Titanium & Co. — Return to opening"
            className={`inline-flex items-center shrink-0 py-1 focus-visible:outline-none focus-visible:ring-1 ${
              isWhiteBar ? 'focus-visible:ring-brand' : 'focus-visible:ring-white/75'
            }`}
          >
            {isWhiteBar ? (
              <span
                role="img"
                aria-label="Titanium & Co."
                className="block h-[21px] md:h-[24px] aspect-[185/29] bg-brand select-none transition-colors duration-300"
                style={{
                  WebkitMaskImage: `url(${OFFICIAL_LOGO_SRC})`,
                  maskImage: `url(${OFFICIAL_LOGO_SRC})`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'left center',
                  maskPosition: 'left center',
                }}
              />
            ) : (
              <img
                src={OFFICIAL_LOGO_SRC}
                alt="Titanium & Co."
                width={185}
                height={29}
                referrerPolicy="no-referrer"
                className="h-[21px] md:h-[24px] w-auto object-contain select-none"
              />
            )}
          </a>

          {/* Zone 2: Clean Single-Line Editorial Navigation Menu Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 xl:gap-9"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isActive = activeSectionId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`group relative py-2 font-sans-luxury text-[11px] font-normal tracking-[0.22em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 ${
                    isWhiteBar
                      ? isActive
                        ? 'text-brand font-medium focus-visible:ring-brand'
                        : 'text-[#5A464F] hover:text-brand focus-visible:ring-brand'
                      : isActive
                        ? 'text-white font-medium focus-visible:ring-white/75'
                        : 'text-white/72 hover:text-white focus-visible:ring-white/75'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 bottom-0.5 h-px origin-left transition-transform duration-300 ease-out ${
                      isWhiteBar ? 'bg-brand' : 'bg-white'
                    } ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action CTA (Desktop) + Clean Mobile Menu Trigger (< lg) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                onCloseMenu();
                onOpenInquiry?.('visit');
              }}
              className={`hidden lg:inline-flex group items-center gap-2.5 min-h-[40px] px-5 py-2 font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                isWhiteBar
                  ? 'bg-brand text-white hover:bg-brand-hover focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-white'
                  : 'bg-white text-brand hover:bg-[#F3ECEF] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand'
              }`}
            >
              <span>Book a Visit</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </button>

            {/* Mobile & Tablet Drawer Trigger */}
            <button
              type="button"
              onClick={onToggleMenu}
              aria-expanded={menuOpen}
              aria-controls="editorial-chapter-menu"
              className={`lg:hidden group inline-flex items-center gap-3 min-h-[44px] pl-2 text-[11px] font-sans-luxury font-medium tracking-[0.26em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isWhiteBar
                  ? 'text-brand hover:text-[#1A1417] focus-visible:ring-brand'
                  : 'text-white/95 hover:text-white focus-visible:ring-white/75'
              }`}
            >
              <span>{menuOpen ? 'CLOSE' : 'MENU'}</span>
              <span className="flex flex-col items-end justify-center gap-[5px] w-5" aria-hidden="true">
                <span
                  className={`block h-px transition-all duration-300 ${
                    isWhiteBar ? 'bg-brand' : 'bg-white'
                  } ${menuOpen ? 'w-5 translate-y-[3px] rotate-45' : 'w-5'}`}
                />
                <span
                  className={`block h-px transition-all duration-300 ${
                    isWhiteBar ? 'bg-brand' : 'bg-white'
                  } ${menuOpen ? 'w-5 -translate-y-[3px] -rotate-45' : 'w-3.5 group-hover:w-5'}`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Full-Screen Navigation & Chapter Overlay */}
      <div
        id="editorial-chapter-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site Navigation and Story Chapters"
        className={`fixed inset-0 z-30 bg-brand-dark text-white overflow-y-auto transition-opacity duration-300 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="min-h-full w-full max-w-[1200px] mx-auto px-6 md:px-12 pt-24 pb-10 flex flex-col justify-between">
          <div>
            <p className="font-sans-luxury text-[11px] font-light tracking-[0.3em] uppercase text-white/50 mb-6">
              Titanium & Co. · Navigation
            </p>

            {/* Primary Sections */}
            <nav aria-label="Mobile Primary Navigation" className="flex flex-col border-t border-white/12">
              {PRIMARY_NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className="group flex items-baseline justify-between gap-6 py-4.5 border-b border-white/12 text-left transition-colors hover:border-white/35 cursor-pointer"
                >
                  <div className="flex items-baseline gap-5">
                    <span className="font-sans-luxury tabular-nums text-[11px] tracking-[0.24em] text-white/45">
                      0{idx + 1}
                    </span>
                    <span className="font-editorial font-light text-3xl tracking-[0.04em] text-white/90 group-hover:text-white">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-white/45 group-hover:text-white transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </button>
              ))}
            </nav>

            {/* Mobile Primary CTA */}
            <div className="pt-8">
              <button
                type="button"
                onClick={() => {
                  onCloseMenu();
                  onOpenInquiry?.('visit');
                }}
                className="w-full min-h-[48px] px-6 py-3 bg-white text-brand font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-[#F3ECEF] transition-colors cursor-pointer"
              >
                Book a SoHo Visit →
              </button>
            </div>

            {/* Hero Chapters Index */}
            <div className="mt-10">
              <p className="font-sans-luxury text-[10px] font-light tracking-[0.28em] uppercase text-white/45 mb-4">
                The Art of Emergence — Opening Sequence
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-white/10">
                {STORY_CHAPTERS.map((chapter) => {
                  const isActive = activeChapterId === chapter.id;
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onJumpToProgress(chapter.anchorProgress);
                      }}
                      className="flex items-baseline gap-4 py-3.5 border-b border-white/10 text-left cursor-pointer"
                    >
                      <span
                        className={`font-sans-luxury tabular-nums text-[10px] tracking-[0.22em] ${
                          isActive ? 'text-white' : 'text-white/45'
                        }`}
                      >
                        {chapter.index}
                      </span>
                      <span
                        className={`font-editorial text-xl ${
                          isActive ? 'text-white' : 'text-white/75'
                        }`}
                      >
                        {chapter.headline}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-8 text-[11px] font-sans-luxury font-light tracking-[0.18em] text-white/55">
            <span>48 Mercer Street, SoHo, New York</span>
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className="py-2 text-left text-white/75 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Motion Mode: {reducedMotion ? 'Static Editorial' : 'Cinematic 3D'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
