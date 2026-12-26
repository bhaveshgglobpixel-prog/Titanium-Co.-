import React, { useState } from 'react';
import { STORY_CHAPTERS } from '../data/chapters';
import { BrandThemeId } from '../data/themes';
import { HeroThemeSelector } from './HeroThemeSelector';

interface StaticFallbackExperienceProps {
  reason: 'reduced-motion' | 'no-webgl';
  onEnableMotion?: () => void;
  activeTheme: BrandThemeId;
  onSelectTheme: (id: BrandThemeId) => void;
}

const CENTERED_MODEL_PNG = '/assets/aistudio/Glossy_French-Manicured_Hand_Cutout_67dc5d41.png';

/**
 * Editorial static fallback for visitors with `prefers-reduced-motion: reduce`
 * or environments where WebGL is unavailable. Preserves the full Titanium & Co.
 * luxury campaign aesthetic, typography, and chapter narrative with zero jarring motion.
 */
export const StaticFallbackExperience: React.FC<StaticFallbackExperienceProps> = ({
  reason,
  onEnableMotion,
  activeTheme,
  onSelectTheme,
}) => {
  const [activeIndex, setActiveIndex] = useState(STORY_CHAPTERS.length - 1);
  const [imgError, setImgError] = useState(false);

  const chapter = STORY_CHAPTERS[activeIndex];

  return (
    <main
      data-brand-surface="primary"
      className="relative min-h-screen w-full bg-brand text-white overflow-hidden flex items-center transition-colors duration-300"
    >
      {/* Centered Transparent French-Manicured Hand Cutout Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none select-none flex items-end justify-center"
        style={{
          background:
            'radial-gradient(ellipse 68% 68% at 50% 50%, var(--brand-primary-light) 0%, var(--brand-primary) 54%, var(--brand-primary-dark) 100%)',
        }}
      >
        {!imgError ? (
          <img
            src={CENTERED_MODEL_PNG}
            alt="Centered real model hand poised for the Titanium & Co. cathedral solitaire ring"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-[88dvh] max-w-full w-auto object-contain select-none"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-brand via-brand-light to-brand-dark" />
        )}
      </div>

      <HeroThemeSelector activeTheme={activeTheme} onSelectTheme={onSelectTheme} />

      {/* Editorial Content Column aligned on right opposite left-anchored model */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 pt-24 pb-16 flex justify-end">
        <div className="max-w-[460px]">
          <div className="flex items-center gap-3.5 mb-5">
            <span className="font-sans-luxury tabular-nums text-xs tracking-[0.28em] text-white/75">
              {chapter.index}
            </span>
            <span className="block w-10 h-px bg-white/35" aria-hidden="true" />
            <span className="font-sans-luxury text-[11px] font-light tracking-[0.24em] uppercase text-white/55">
              {chapter.label}
            </span>
          </div>

          <h1 className="font-editorial font-light text-[clamp(2.4rem,4.5vw,4.1rem)] tracking-[0.06em] leading-[1.06] [text-wrap:balance]">
            {chapter.headline}
          </h1>

          <p className="font-sans-luxury font-light text-[14px] md:text-[15px] text-white/75 leading-[1.68] mt-5 max-w-[36ch]">
            {chapter.subtitle}
          </p>

          {/* Accessible Chapter Stepper */}
          <div className="mt-10 flex flex-wrap items-center gap-5 border-t border-white/15 pt-6">
            {STORY_CHAPTERS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`font-sans-luxury tabular-nums text-xs tracking-[0.24em] pb-1 border-b transition-colors cursor-pointer ${
                  idx === activeIndex
                    ? 'text-white border-white'
                    : 'text-white/45 border-transparent hover:text-white/80'
                }`}
              >
                {item.index}
              </button>
            ))}
          </div>

          {reason === 'reduced-motion' && onEnableMotion && (
            <button
              type="button"
              onClick={onEnableMotion}
              className="mt-8 inline-flex items-center gap-3 py-2 text-[11px] font-sans-luxury tracking-[0.26em] uppercase text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              <span className="block w-6 h-px bg-white/40" />
              <span>Experience Interactive 3D</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
};
