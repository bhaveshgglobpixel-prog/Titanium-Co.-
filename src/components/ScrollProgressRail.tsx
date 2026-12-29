import React from 'react';
import { STORY_CHAPTERS } from '../data/chapters';

interface ScrollProgressRailProps {
  progress: number;
  introProgress: number;
  activeChapterId: string;
  onJumpToProgress: (progress: number) => void;
  galleryCoverRatio?: number;
}

export const ScrollProgressRail: React.FC<ScrollProgressRailProps> = ({
  progress,
  introProgress,
  activeChapterId,
  onJumpToProgress,
  galleryCoverRatio = 0,
}) => {
  const heroOverlayFade = Math.max(0, Math.min(1, 1 - galleryCoverRatio * 2.6));

  // Opening scroll invitation fades out smoothly as visitor begins scrolling
  const introCueOpacity =
    Math.max(0, Math.min(1, (introProgress - 0.55) / 0.45)) *
    Math.max(0, Math.min(1, 1 - progress / 0.09)) *
    heroOverlayFade;

  // Quiet final frame scroll cue invites visitor into the horizontal collection gallery below
  const finalCueOpacity =
    Math.max(0, Math.min(1, (progress - 0.9) / 0.08)) * heroOverlayFade;

  if (heroOverlayFade <= 0.01) return null;

  return (
    <>
      {/* Desktop Right-Edge Minimal Architectural Chapter Rail */}
      <aside
        aria-label="Sequence progress"
        className="hidden md:flex fixed right-6 lg:right-10 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-4 select-text"
        style={{ opacity: heroOverlayFade }}
      >
        <div className="flex flex-col items-end gap-2.5">
          {STORY_CHAPTERS.map((chapter) => {
            const isActive = chapter.id === activeChapterId;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onJumpToProgress(chapter.anchorProgress)}
                aria-label={`Jump to chapter ${chapter.index}: ${chapter.headline}`}
                className="group flex items-center gap-2.5 py-1.5 pl-3 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-hero-ink)]/70 cursor-pointer"
              >
                <span
                  className={`font-sans-luxury tabular-nums text-[10px] tracking-[0.22em] transition-opacity duration-200 ${
                    isActive
                      ? 'text-[var(--brand-hero-ink)] opacity-100'
                      : 'text-[var(--brand-hero-ink)]/75 opacity-65 group-hover:opacity-100'
                  }`}
                >
                  {chapter.index}
                </span>
                <span
                  className={`block h-px transition-all duration-300 ${
                    isActive
                      ? 'w-6 bg-[var(--brand-hero-ink)]'
                      : 'w-2.5 bg-[var(--brand-hero-ink)]/35 group-hover:w-4 group-hover:bg-[var(--brand-hero-ink)]/75'
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Continuous Vertical Hairline Track */}
        <div className="relative w-px h-16 bg-[var(--brand-hero-ink)]/20 mr-[1px] overflow-hidden" aria-hidden="true">
          <div
            className="w-full h-full bg-[var(--brand-hero-ink)]/85 origin-top will-change-transform"
            style={{ transform: `scaleY(${Math.max(0.04, progress).toFixed(4)})` }}
          />
        </div>
      </aside>

      {/* Mobile Ultra-Slim Bottom Hairline Progress */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 h-[2px] z-30 bg-[var(--brand-hero-ink)]/20 pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="h-full w-full bg-[var(--brand-hero-ink)] origin-left will-change-transform"
          style={{ transform: `scaleX(${Math.max(0.02, progress).toFixed(4)})` }}
        />
      </div>

      {/* Hero Opening Scroll Invitation (Zero Pill, Pure Editorial Hairline) */}
      {introCueOpacity > 0.01 && (
        <div
          className="fixed bottom-7 md:bottom-9 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-3 pointer-events-auto select-text will-change-opacity"
          style={{ opacity: introCueOpacity }}
          aria-hidden="true"
        >
          <span className="font-sans-luxury text-[10px] font-light tracking-[0.34em] uppercase text-[var(--brand-hero-ink)] whitespace-nowrap">
            Scroll to Reveal
          </span>
          <span className="relative block w-px h-9 bg-[var(--brand-hero-ink)]/25 overflow-hidden">
            <span className="animate-scroll-line absolute inset-x-0 top-0 h-5 bg-[var(--brand-hero-ink)]" />
          </span>
        </div>
      )}

      {/* Scene 06 Final Hero Frame Scroll Invitation into Horizontal Collection Gallery */}
      {finalCueOpacity > 0.01 && (
        <div
          className="hidden md:flex fixed bottom-9 left-1/2 -translate-x-1/2 z-20 flex-col items-center gap-2.5 pointer-events-auto select-text will-change-opacity"
          style={{ opacity: finalCueOpacity }}
          aria-hidden="true"
        >
          <span className="font-sans-luxury text-[10px] font-light tracking-[0.32em] uppercase text-[var(--brand-hero-ink)] whitespace-nowrap">
            Scroll to Collection
          </span>
          <span className="relative block w-px h-7 bg-[var(--brand-hero-ink)]/25 overflow-hidden">
            <span className="animate-scroll-line absolute inset-x-0 top-0 h-3.5 bg-[var(--brand-hero-ink)]" />
          </span>
        </div>
      )}
    </>
  );
};
