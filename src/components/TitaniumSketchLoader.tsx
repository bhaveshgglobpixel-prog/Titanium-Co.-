import React, { useEffect, useState } from 'react';
import { TITANIUM_ICON_VIEWBOX } from '../data/titaniumIconSketch';

interface TitaniumSketchLoaderProps {
  onComplete: () => void;
}

const ICON_SRC = '/assets/aistudio/Titanium_Icon_8b40bc13.png';

/**
 * 7.5-second homepage refresh logo animation:
 *
 *  0.00–1.80s  Left half glides smoothly from outside left; right half glides
 *              smoothly from outside right on a clean #FFFFFF white background,
 *              merging seamlessly at center to form the exact original eagle logo.
 *  1.80–2.50s  Complete assembled eagle logo rests centered and still.
 *  2.50–3.02s  Natural single eye blink (upper lid lowers & meets subtle lower lid).
 *  3.02–6.95s  Complete original eagle logo remains centered and completely still.
 *  6.95–7.50s  Smooth fade-out finishing at exactly 7.5 seconds total duration.
 */
export const TitaniumSketchLoader: React.FC<TitaniumSketchLoaderProps> = ({
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Total sequence duration is 7,500ms (6,950ms sequence + 550ms smooth exit fade)
    const exitDelay = prefersReducedMotion ? 520 : 6950;
    const finishDelay = prefersReducedMotion ? 900 : 7500;

    const exitTimer = window.setTimeout(() => setExiting(true), exitDelay);
    const doneTimer = window.setTimeout(() => {
      document.body.style.overflow = prevOverflow;
      onComplete();
    }, finishDelay);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Titanium & Co."
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#FFFFFF] overflow-hidden select-none ${
        exiting ? 'pointer-events-none' : ''
      }`}
      style={{
        animation: exiting
          ? 'sketchOverlayExit 550ms cubic-bezier(0.22, 1, 0.36, 1) forwards'
          : undefined,
      }}
    >
      {/* Clean White Background (#FFFFFF) — Exact Original Eagle Logo Centered */}
      <div className="relative w-[220px] h-[210px] sm:w-[272px] sm:h-[260px] md:w-[308px] md:h-[294px] flex items-center justify-center overflow-visible">
        <svg
          viewBox={TITANIUM_ICON_VIEWBOX}
          role="img"
          aria-label="Titanium & Co."
          className="w-full h-full overflow-visible"
        >
          <defs>
            {/* Slight 1.2-unit center overlap prevents any sub-pixel seam as halves merge */}
            <clipPath id="eagle-split-left" clipPathUnits="userSpaceOnUse">
              <rect x="-4" y="-4" width="333.2" height="635" />
            </clipPath>
            <clipPath id="eagle-split-right" clipPathUnits="userSpaceOnUse">
              <rect x="326.8" y="-4" width="333.2" height="635" />
            </clipPath>
            {/* Exact eye aperture bounds inside the solid #311521 socket of Titanium_Icon_8b40bc13.png */}
            <clipPath id="eagle-eye-aperture" clipPathUnits="userSpaceOnUse">
              <rect x="464" y="293" width="48" height="35" rx="4" />
            </clipPath>
          </defs>

          {/* Left half entering smoothly from outside left edge of the screen */}
          <g className="eagle-half-left" aria-hidden="true">
            <image
              href={ICON_SRC}
              x="0"
              y="0"
              width="656"
              height="627"
              preserveAspectRatio="xMidYMid meet"
              clipPath="url(#eagle-split-left)"
            />
          </g>

          {/* Right half entering smoothly from outside right edge of the screen */}
          <g className="eagle-half-right" aria-hidden="true">
            <image
              href={ICON_SRC}
              x="0"
              y="0"
              width="656"
              height="627"
              preserveAspectRatio="xMidYMid meet"
              clipPath="url(#eagle-split-right)"
            />
          </g>

          {/* Single unclipped original eagle logo seamlessly takes over once merged (zero seam) */}
          <image
            href={ICON_SRC}
            x="0"
            y="0"
            width="656"
            height="627"
            preserveAspectRatio="xMidYMid meet"
            className="eagle-assembled-logo"
          />

          {/* Natural single eagle eye blink — exact #311521 socket pigment closing over transparent sclera */}
          <g clipPath="url(#eagle-eye-aperture)" aria-hidden="true">
            <rect
              x="462"
              y="291"
              width="52"
              height="30"
              fill="#311521"
              className="eagle-eyelid-upper"
            />
            <rect
              x="462"
              y="317"
              width="52"
              height="14"
              fill="#311521"
              className="eagle-eyelid-lower"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
