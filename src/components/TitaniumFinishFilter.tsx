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
 * Minimal Luxury Titanium Color & Finish Filter Selector.
 * Reveals smoothly on the right margin once the solitaire ring glides onto the
 * model's finger (progress >= 0.82), and fades out cleanly as the bottom collection rises.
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
  const revealOpacity = smoothstep(0.82, 0.93, progress) * galleryFade;
  if (revealOpacity <= 0.01) return null;

  const active = getTitaniumFinish(selectedFinish);
  const isMobile = viewportMode === 'mobile';
  const translateY = (1 - revealOpacity) * 18;

  return (
    <div
      className="fixed inset-x-0 bottom-8 md:bottom-auto md:top-1/2 md:-translate-y-1/2 z-30 pointer-events-none select-none will-change-[opacity]"
      style={{ opacity: revealOpacity }}
    >
      <div
        className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 md:pr-20 lg:pr-24 flex justify-start md:justify-end will-change-transform"
        style={{ transform: `translate3d(0, ${translateY.toFixed(1)}px, 0)` }}
      >
        <div
          role="radiogroup"
          aria-label="Titanium Color Filter"
          className={`pointer-events-auto flex flex-col ${
            isMobile ? 'items-start' : 'items-end'
          }`}
        >
          {/* Editorial Filter Eyebrow */}
          <div
            className={`flex items-center gap-3 mb-3 ${
              isMobile ? 'flex-row' : 'flex-row-reverse'
            }`}
          >
            <span className="font-sans-luxury text-[10px] font-light tracking-[0.28em] uppercase text-white/55 whitespace-nowrap">
              Titanium Filter
            </span>
            <span className="block w-8 h-px bg-white/30" aria-hidden="true" />
            <span className="font-editorial text-[20px] md:text-[26px] font-light tracking-[0.04em] text-white whitespace-nowrap">
              {active.name}
            </span>
          </div>

          {/* 5 Authentic Metallic Titanium Swatches (hairline selection ring, zero bulky pills) */}
          <div className="flex items-center gap-3.5 py-2">
            {TITANIUM_FINISHES.map((finish) => {
              const isSelected = finish.id === selectedFinish;
              return (
                <button
                  key={finish.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`${finish.name} — ${finish.spec}`}
                  title={`${finish.name} (${finish.spec})`}
                  onClick={() => onSelectFinish(finish.id)}
                  className="group relative flex items-center justify-center w-9 h-9 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80 rounded-full"
                >
                  {/* Crisp hairline selection halo */}
                  <span
                    className={`absolute inset-0 rounded-full border transition-all duration-300 ${
                      isSelected
                        ? 'border-white scale-100 opacity-100'
                        : 'border-white/25 scale-90 opacity-60 group-hover:opacity-100 group-hover:border-white/60'
                    }`}
                    aria-hidden="true"
                  />
                  {/* Metallic titanium orb */}
                  <span
                    className={`block w-5.5 h-5.5 rounded-full transition-transform duration-300 ${
                      isSelected ? 'scale-100' : 'scale-90 group-hover:scale-100'
                    }`}
                    style={{
                      background: finish.swatchGradient,
                      boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.45), 0 2px 6px rgba(0,0,0,0.45)',
                    }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Quiet Metallurgy Subtitle */}
          <p className="font-sans-luxury text-[10px] md:text-[11px] font-light tracking-[0.22em] uppercase text-white/50 mt-2 whitespace-nowrap">
            {active.spec}
          </p>

          {/* Discreet Replay Control aligned cleanly on right margin */}
          <button
            type="button"
            onClick={onReplay}
            className={`mt-6 md:mt-8 group inline-flex items-center gap-3 py-1.5 text-[10px] md:text-[11px] font-sans-luxury font-normal tracking-[0.28em] uppercase text-white/75 hover:text-white transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/70 whitespace-nowrap shrink-0 cursor-pointer ${
              isMobile ? 'flex-row' : 'flex-row-reverse'
            }`}
          >
            <span className="block w-6 h-px bg-white/40 group-hover:w-10 group-hover:bg-white transition-all duration-300" />
            <span>Replay Emergence</span>
          </button>
        </div>
      </div>
    </div>
  );
};
