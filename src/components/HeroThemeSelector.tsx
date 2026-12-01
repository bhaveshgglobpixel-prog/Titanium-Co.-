import React from 'react';
import { BRAND_THEMES, BrandThemeId } from '../data/themes';

interface HeroThemeSelectorProps {
  activeTheme: BrandThemeId;
  onSelectTheme: (id: BrandThemeId) => void;
  galleryCoverRatio?: number;
}

/**
 * Compact 3-colour editorial theme selector anchored cleanly inside the Hero section.
 * Updates the website's primary colour instantly (#311521, #3E2205, #212121) while
 * keeping crisp white (#FFFFFF) as the secondary colour.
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
      className="fixed inset-x-0 top-[76px] md:top-auto md:bottom-8 lg:bottom-9 z-30 pointer-events-none select-none will-change-[opacity]"
      style={{ opacity: fadeOpacity }}
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 flex justify-start">
        <div
          role="radiogroup"
          aria-label="Website primary theme colour"
          className="pointer-events-auto inline-flex items-center gap-2.5"
        >
          <span className="font-sans-luxury text-[10px] font-light tracking-[0.26em] uppercase text-white/55 whitespace-nowrap">
            Theme
          </span>
          <span className="block w-5 h-px bg-white/30" aria-hidden="true" />
          <div className="flex items-center gap-2">
            {BRAND_THEMES.map((theme) => {
              const isSelected = theme.id === activeTheme;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`${theme.name} theme (${theme.hex})`}
                  title={`${theme.name} (${theme.hex})`}
                  onClick={() => onSelectTheme(theme.id)}
                  className="group relative flex items-center justify-center w-7 h-7 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/85"
                >
                  <span
                    className={`absolute inset-0 rounded-full border transition-all duration-200 ${
                      isSelected
                        ? 'border-white scale-100 opacity-100'
                        : 'border-white/35 scale-90 opacity-65 group-hover:opacity-100 group-hover:border-white/75'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`block w-4 h-4 rounded-full border border-white/25 transition-transform duration-200 ${
                      isSelected ? 'scale-100' : 'scale-90 group-hover:scale-100'
                    }`}
                    style={{ backgroundColor: theme.hex }}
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
