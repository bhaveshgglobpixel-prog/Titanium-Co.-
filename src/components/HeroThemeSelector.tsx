import React from 'react';
import { BRAND_THEMES, BrandThemeId } from '../data/themes';

interface HeroThemeSelectorProps {
  activeTheme: BrandThemeId;
  onSelectTheme: (id: BrandThemeId) => void;
  galleryCoverRatio?: number;
}

/**
 * Compact 6-colour editorial theme selector anchored cleanly inside the Hero section.
 * Updates the website's palette instantly across all 6 curated themes.
 */
export const HeroThemeSelector: React.FC<HeroThemeSelectorProps> = ({
  activeTheme,
  onSelectTheme,
  galleryCoverRatio = 0,
}) => {
  const fadeOpacity = Math.max(0, Math.min(1, 1 - galleryCoverRatio * 2.8));
  if (fadeOpacity <= 0.01) return null;

  return (
    <div
      data-surface-tone="dark"
      className="fixed inset-x-0 top-[76px] md:top-auto md:bottom-8 lg:bottom-9 z-30 pointer-events-none select-none will-change-[opacity]"
      style={{ opacity: fadeOpacity }}
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 flex justify-start">
        <div
          role="radiogroup"
          aria-label="Website primary theme colour"
          className="pointer-events-auto inline-flex items-center gap-2 sm:gap-2.5"
        >
          <span className="font-sans-luxury text-[10px] font-light tracking-[0.26em] uppercase text-[var(--brand-hero-ink)] whitespace-nowrap">
            Theme
          </span>
          <span className="block w-4 sm:w-5 h-px bg-[var(--brand-hero-ink)]/45" aria-hidden="true" />
          <div className="flex items-center gap-1 sm:gap-1.5">
            {BRAND_THEMES.map((theme) => {
              const isSelected = theme.id === activeTheme;
              const isLightSwatch = theme.tone === 'light';
              const swatchBg = theme.showSplitSwatch
                ? `linear-gradient(135deg, ${theme.hex} 0%, ${theme.hex} 50%, ${theme.secondaryHex} 50%, ${theme.secondaryHex} 100%)`
                : theme.hex;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`${theme.name} theme (${theme.hex}${theme.showSplitSwatch ? ` & ${theme.secondaryHex}` : ''})`}
                  title={
                    theme.showSplitSwatch
                      ? `${theme.name} (${theme.hex} / ${theme.secondaryHex})`
                      : `${theme.name} (${theme.hex})`
                  }
                  onClick={() => onSelectTheme(theme.id)}
                  className="group relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-hero-ink)]/85"
                >
                  <span
                    className={`absolute inset-0 rounded-full border transition-all duration-200 ${
                      isSelected
                        ? 'border-[var(--brand-hero-ink)] scale-100 opacity-100'
                        : 'border-[var(--brand-hero-ink)]/35 scale-90 opacity-65 group-hover:opacity-100 group-hover:border-[var(--brand-hero-ink)]/75'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`block w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border transition-transform duration-200 ${
                      isLightSwatch ? 'border-black/20' : 'border-white/25'
                    } ${isSelected ? 'scale-100' : 'scale-90 group-hover:scale-100'}`}
                    style={{ background: swatchBg }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
