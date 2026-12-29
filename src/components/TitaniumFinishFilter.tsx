import React from 'react';
import { TITANIUM_FINISHES, TitaniumFinishId, getTitaniumFinish } from '../data/titaniumFinishes';
import { ViewportMode } from '../three/cameraChoreography';

interface TitaniumFinishFilterProps {
  progress: number;
  viewportMode: ViewportMode;
  selectedFinish: TitaniumFinishId;
  onSelectFinish: (id: TitaniumFinishId) => void;
  onReplay: () => void;
  galleryCoverRatio?: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Minimal Luxury Titanium Finish Selector (10 Authentic Metallic Finishes).
 * Reveals smoothly on the right margin once the solitaire ring glides onto the
 * model's finger (progress >= 0.80), while preserving the hand, skin, lighting,
 * and background completely untouched.
 */
export const TitaniumFinishFilter: React.FC<TitaniumFinishFilterProps> = ({
  progress,
  viewportMode,
  selectedFinish,
  onSelectFinish,
  onReplay,
  galleryCoverRatio = 0,
}) => {
  const galleryFade = Math.max(0, Math.min(1, 1 - galleryCoverRatio * 2.8));
  const revealOpacity = smoothstep(0.64, 0.76, progress) * galleryFade;
  if (revealOpacity <= 0.01) return null;

  const active = getTitaniumFinish(selectedFinish);
  const isMobile = viewportMode === 'mobile';
  const translateY = (1 - revealOpacity) * 18;

  return (
    <div
      className="fixed inset-x-0 bottom-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2 z-30 pointer-events-none will-change-[opacity]"
      style={{ opacity: revealOpacity }}
    >
      <div
        className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 md:pr-20 lg:pr-24 flex justify-start md:justify-end will-change-transform"
        style={{ transform: `translate3d(0, ${translateY.toFixed(1)}px, 0)` }}
      >
        <div
          role="radiogroup"
          aria-label="Ring Finish & Colour Selection"
          className={`pointer-events-auto select-text flex flex-col max-w-[270px] sm:max-w-[300px] ${
            isMobile ? 'items-start' : 'items-end'
          }`}
        >
          {/* Editorial Eyebrow + Active Finish Name */}
          <div
            className={`flex items-center gap-3 mb-2.5 ${
              isMobile ? 'flex-row' : 'flex-row-reverse'
            }`}
          >
            <span className="font-sans-luxury text-[10px] font-light tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] whitespace-nowrap">
              Ring Finish
            </span>
            <span className="block w-6 h-px bg-[var(--brand-hero-ink)]/45" aria-hidden="true" />
            <span className="font-editorial text-[21px] md:text-[25px] font-light tracking-[0.03em] text-[var(--brand-hero-ink)] whitespace-nowrap transition-opacity duration-200">
              {active.name}
            </span>
          </div>

          {/* 10 Authentic Circular Metallic Swatches (Clean 5x2 Grid on Desktop & Mobile) */}
          <div
            className={`grid grid-cols-5 gap-2.5 sm:gap-3 py-2 ${
              isMobile ? 'justify-items-start' : 'justify-items-end'
            }`}
          >
            {TITANIUM_FINISHES.map((finish) => {
              const isSelected = finish.id === selectedFinish;
              return (
                <button
                  key={finish.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`${finish.name} — ${finish.spec}`}
                  title={finish.name}
                  onClick={() => onSelectFinish(finish.id)}
                  className="group relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-hero-ink)]/85 rounded-full"
                >
                  {/* Crisp selection halo */}
                  <span
                    className={`absolute inset-0 rounded-full border transition-all duration-300 ${
                      isSelected
                        ? 'border-[var(--brand-hero-ink)] scale-100 opacity-100 shadow-[0_0_12px_rgba(255,255,255,0.22)]'
                        : 'border-[var(--brand-hero-ink)]/28 scale-90 opacity-60 group-hover:opacity-100 group-hover:border-[var(--brand-hero-ink)]/70 group-hover:scale-100'
                    }`}
                    aria-hidden="true"
                  />

                  {/* Realistic metallic finish orb */}
                  <span
                    className={`block w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full transition-transform duration-300 ${
                      isSelected ? 'scale-100' : 'scale-[0.88] group-hover:scale-100'
                    }`}
                    style={{
                      background: finish.swatchGradient,
                      boxShadow:
                        'inset 0 1px 2px rgba(255,255,255,0.55), inset 0 -1px 2px rgba(0,0,0,0.4), 0 2px 6px rgba(0,0,0,0.45)',
                    }}
                    aria-hidden="true"
                  />

                  {/* Subtle floating finish tooltip on desktop hover */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none hidden md:block absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[var(--brand-primary-deep)]/95 border border-[var(--brand-hero-ink)]/35 text-[9px] font-sans-luxury tracking-[0.16em] uppercase text-[var(--brand-hero-ink)] whitespace-nowrap opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-40"
                  >
                    {finish.shortName}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quiet Metallurgy Spec Line */}
          <p className="font-sans-luxury text-[10px] md:text-[11px] font-light tracking-[0.2em] uppercase text-[var(--brand-hero-ink)] mt-1.5 whitespace-nowrap">
            {active.spec}
          </p>

          {/* Discreet Replay Control aligned cleanly on right margin */}
          <button
            type="button"
            onClick={onReplay}
            className={`mt-5 md:mt-7 group inline-flex items-center gap-3 py-1.5 text-[10px] md:text-[11px] font-sans-luxury font-normal tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] hover:opacity-75 transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-hero-ink)]/70 whitespace-nowrap shrink-0 cursor-pointer ${
              isMobile ? 'flex-row' : 'flex-row-reverse'
            }`}
          >
            <span className="block w-6 h-px bg-[var(--brand-hero-ink)]/55 group-hover:w-10 group-hover:bg-[var(--brand-hero-ink)] transition-all duration-300" />
            <span>Replay Emergence</span>
          </button>
        </div>
      </div>
    </div>
  );
};
