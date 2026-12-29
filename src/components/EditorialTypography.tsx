import React from 'react';
import { STORY_CHAPTERS } from '../data/chapters';
import { StoryChapter } from '../types/experience';
import { ViewportMode } from '../three/cameraChoreography';

interface EditorialTypographyProps {
  progress: number;
  introProgress: number;
  viewportMode: ViewportMode;
  onReplay: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * True vertical scroll-driven editorial typography motion:
 * - Step 01 starts settled dead-level with the Hero ring at p=0, then physically scrolls
 *   UPWARD toward the top of the screen (-42vh) as the visitor scrolls downward.
 * - Steps 02, 03, 04 genuinely enter from below (+36vh), glide smoothly through vertical
 *   center (0vh) during their focal reading window, and travel continuously UPWARD off the
 *   top (-42vh) so the entire experience feels like fluid, tactile vertical page scrolling.
 */
function getChapterMotion(
  chapter: StoryChapter,
  progress: number,
  introProgress: number
): { opacity: number; translateVh: number; blurPx: number } {
  const [start, end] = chapter.range;

  // Step 01: Enters gently on hero load, then scrolls physically UPWARD toward top as user scrolls down
  if (chapter.id === 'emergence') {
    const heroReveal = smoothstep(0.22, 0.92, introProgress);
    const scrollOut = smoothstep(0.01, end + 0.01, progress);
    const fadeOut = 1 - smoothstep(end - 0.055, end + 0.008, progress);
    const opacity = heroReveal * fadeOut;
    const translateVh = (1 - heroReveal) * 3.5 - scrollOut * 42;
    const blurPx = (1 - heroReveal) * 3.5 + (1 - fadeOut) * 2.5;
    return { opacity, translateVh, blurPx };
  }

  // Chapters 02, 03, 04: Continuous bottom -> center -> top upward travel synced to scroll!
  const enterSpan = 0.055;
  const exitSpan = 0.055;
  const localT = clamp01((progress - (start - 0.02)) / (end - start + 0.04));

  const fadeIn = smoothstep(start - 0.02, start + enterSpan, progress);
  const fadeOut = 1 - smoothstep(end - exitSpan, end + 0.015, progress);
  const opacity = fadeIn * fadeOut;

  // Nonlinear S-dwell curve: glides smoothly up from +36vh, lingers gently near center (0vh),
  // then accelerates smoothly UPWARD to -42vh off the top of the viewport!
  const centered = localT * 2 - 1; // -1 .. +1
  const dwell = 0.35 * centered + 0.65 * Math.pow(centered, 3);
  const translateVh = -dwell * 39 - 2;
  const blurPx = (1 - fadeIn) * 3.5 + (1 - fadeOut) * 3.0;

  return { opacity, translateVh, blurPx };
}

export const EditorialTypography: React.FC<EditorialTypographyProps> = ({
  progress,
  introProgress,
  viewportMode,
  onReplay,
}) => {
  const isMobile = viewportMode === 'mobile';

  return (
    <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
      <div className="relative w-full h-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16">
        {STORY_CHAPTERS.map((chapter) => {
          // Keep the left & center stage 100% pure once the vertical 3D sculpted hand rises in Steps 05 & 06
          if (chapter.id === 'worn' || chapter.id === 'redefined') {
            return null;
          }

          const { opacity, translateVh, blurPx } = getChapterMotion(
            chapter,
            progress,
            introProgress
          );
          if (opacity <= 0.005) return null;

          const isRightDesktop = !isMobile && chapter.alignment === 'right';
          const isFinal = Boolean(chapter.isFinalHero);

          const containerPosition = isMobile
            ? 'left-6 right-6 bottom-12 top-auto items-start text-left'
            : isRightDesktop
              ? 'right-12 lg:right-16 top-1/2 items-end text-right max-w-[330px] lg:max-w-[390px] pr-6 md:pr-8'
              : 'left-12 lg:left-16 top-1/2 items-start text-left max-w-[330px] lg:max-w-[400px]';

          return (
            <section
              key={chapter.id}
              aria-label={`${chapter.index} ${chapter.headline}`}
              className={`absolute flex flex-col pointer-events-auto select-text ${containerPosition} will-change-[transform,opacity,filter]`}
              style={{
                opacity,
                transform: isMobile
                  ? `translate3d(0, ${(translateVh * 0.55).toFixed(2)}vh, 0)`
                  : `translate3d(0, calc(-50% + ${translateVh.toFixed(2)}vh), 0)`,
                filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(2)}px)` : 'none',
              }}
            >
              {/* Editorial Chapter Index + Hairline Rule */}
              <div
                className={`flex items-center gap-3.5 mb-3.5 md:mb-5 ${
                  isRightDesktop ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <span className="font-sans-luxury tabular-nums text-[11px] md:text-xs font-normal tracking-[0.3em] text-[var(--brand-hero-ink)]">
                  {chapter.index}
                </span>
                <span className="block w-9 md:w-12 h-px bg-[var(--brand-hero-ink)]/45" aria-hidden="true" />
                <span className="font-sans-luxury text-[10px] md:text-[11px] font-light tracking-[0.26em] text-[var(--brand-hero-ink)] uppercase whitespace-nowrap">
                  {chapter.label}
                </span>
              </div>

              {/* Primary Editorial Display Headline */}
              <h1 className="font-editorial font-light text-[var(--brand-hero-ink)] tracking-[0.06em] leading-[1.04] [text-wrap:balance] text-[clamp(1.95rem,3.6vw,3.4rem)]">
                {chapter.headline}
              </h1>

              {/* Quiet Editorial Narrative */}
              <p className="font-sans-luxury font-light text-[var(--brand-hero-ink)] tracking-[0.02em] leading-[1.7] mt-3.5 md:mt-5 text-[13px] md:text-[14px] max-w-[34ch]">
                {chapter.subtitle}
              </p>

              {/* Unboxed Architectural Craft Metadata Line */}
              <div
                className={`mt-4 md:mt-6 pt-3.5 md:pt-4 border-t border-[var(--brand-hero-ink)]/25 w-full max-w-[260px] ${
                  isRightDesktop ? 'ml-auto' : ''
                }`}
              >
                <p className="font-sans-luxury text-[10px] md:text-[11px] font-light tracking-[0.22em] uppercase text-[var(--brand-hero-ink)]">
                  {chapter.detail}
                </p>
              </div>

              {isFinal && (
                <div className="mt-7 md:mt-8 flex items-center gap-6 pointer-events-auto">
                  <button
                    type="button"
                    onClick={onReplay}
                    className="group inline-flex items-center gap-3 py-2 text-[11px] font-sans-luxury font-normal tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] hover:opacity-75 transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-hero-ink)]/70 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="block w-6 h-px bg-[var(--brand-hero-ink)]/55 group-hover:w-11 group-hover:bg-[var(--brand-hero-ink)] transition-all duration-300" />
                    <span>Replay Emergence</span>
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
