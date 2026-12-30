import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TITANIUM_ICON_VIEWBOX } from '../data/titaniumIconSketch';

interface TitaniumSketchLoaderProps {
  onComplete: () => void;
}

const ICON_SRC = '/assets/aistudio/Titanium_Icon_8b40bc13.png';
const WORDMARK_SRC = '/assets/titanium-wordmark-only.png';

/**
 * Next-level 5.6-second cinematic opening logo sequence:
 *
 *  0.00–1.15s  Luminous studio cyclorama blooms; precision hairline calibration
 *              arcs & cardinal ticks trace into alignment.
 *  0.10–1.40s  Left & right emblem halves enter inside real 3D perspective,
 *              decelerating smoothly to lock together seamlessly at center.
 *  1.32–1.72s  Subtle vertical seam ignition glint, tactile lock pulse, and
 *              expanding hairline shockwave ring; single unclipped PNG emblem
 *              takes over seamlessly with zero seam.
 *  1.55–2.55s  Masked anisotropic silver light sheen sweeps strictly across
 *              the eagle emblem silhouette.
 *  2.08–2.60s  Natural living eagle eye blink followed by a subtle cornea
 *              catchlight glint.
 *  2.55–5.15s  Crest lifts subtly with poise as the hairline divider and exact
 *              navbar logo wordmark (icon removed, name only) unfold directly
 *              beneath it with a soft masked light sweep.
 *  5.15–5.90s  Smooth optical dissolve into the live 3D hero experience.
 */
export const TitaniumSketchLoader: React.FC<TitaniumSketchLoaderProps> = ({
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const triggerExit = useCallback(
    (fast = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];

      setExiting(true);
      const exitDuration = fast ? 340 : 750;
      const doneTimer = window.setTimeout(() => {
        onComplete();
      }, exitDuration);
      timersRef.current.push(doneTimer);
    },
    [onComplete]
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitDelay = prefersReducedMotion ? 560 : 5150;
    const exitTimer = window.setTimeout(() => triggerExit(false), exitDelay);
    timersRef.current.push(exitTimer);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerExit(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      document.body.style.overflow = prevOverflow;
    };
  }, [triggerExit]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Titanium & Co."
      className={`intro-stage fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden select-none ${
        exiting ? 'intro-stage-exit pointer-events-none' : ''
      }`}
    >
      {/* Subtle architectural studio vignette + delicate grain */}
      <div className="intro-studio-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="dispatch-paper-grain pointer-events-none absolute inset-0 opacity-[0.022]"
        aria-hidden="true"
      />

      {/* Fine top/bottom architectural framing hairlines */}
      <div className="intro-frame-line intro-frame-line-top pointer-events-none" aria-hidden="true" />
      <div className="intro-frame-line intro-frame-line-bottom pointer-events-none" aria-hidden="true" />

      {/* Center Stage Composition */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full px-5 sm:px-8">
        {/* Act I–III: Centered Eagle Crest, Calibration Rings & Organic Eye Blink */}
        <div className="intro-crest-lift relative flex items-center justify-center">
          {/* Precision Calibration Compass Rings behind the Emblem */}
          <svg
            viewBox="0 0 420 420"
            className="intro-compass pointer-events-none absolute w-[268px] h-[268px] sm:w-[324px] sm:h-[324px] md:w-[368px] md:h-[368px]"
            aria-hidden="true"
          >
            {/* Outer delicate ring */}
            <circle
              cx="210"
              cy="210"
              r="198"
              fill="none"
              stroke="#2E131D"
              strokeWidth="0.7"
              strokeOpacity="0.16"
              pathLength={100}
              className="intro-ring-outer"
            />
            {/* Inner broken hairline arc */}
            <circle
              cx="210"
              cy="210"
              r="182"
              fill="none"
              stroke="#2E131D"
              strokeWidth="0.6"
              strokeOpacity="0.22"
              strokeDasharray="18 14 6 14 26 22"
              pathLength={100}
              className="intro-ring-inner"
            />
            {/* Cardinal precision ticks */}
            <g stroke="#2E131D" strokeWidth="0.9" strokeOpacity="0.32" className="intro-ticks">
              <line x1="210" y1="2" x2="210" y2="16" />
              <line x1="210" y1="404" x2="210" y2="418" />
              <line x1="2" y1="210" x2="16" y2="210" />
              <line x1="404" y1="210" x2="418" y2="210" />
            </g>
          </svg>

          {/* Expanding tactile ripple ring right when the two halves lock */}
          <span className="intro-lock-ripple pointer-events-none absolute rounded-full" aria-hidden="true" />

          {/* Vertical forged-seam glint flash along the center merge axis */}
          <span className="intro-seam-flash pointer-events-none absolute" aria-hidden="true" />

          {/* Soft grounded studio reflection shadow */}
          <span className="intro-floor-shadow pointer-events-none absolute" aria-hidden="true" />

          {/* Real 3D Perspective Stage housing the authentic Titanium & Co. Eagle Crest */}
          <div className="intro-perspective-stage relative w-[186px] h-[178px] sm:w-[228px] sm:h-[218px] md:w-[258px] md:h-[246px] flex items-center justify-center overflow-visible">
            {/* Tactile lock pulse container preserving 3D perspective */}
            <div className="intro-lock-pulse relative w-full h-full flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
              {/* Left feather-ray half sweeping in through genuine 3D perspective */}
              <div className="eagle-half-layer eagle-half-left pointer-events-none absolute inset-0" aria-hidden="true">
                <img
                  src={ICON_SRC}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain select-none"
                  style={{ clipPath: 'inset(0 49.4% 0 0)' }}
                />
              </div>

              {/* Right eagle-head half sweeping in through genuine 3D perspective */}
              <div className="eagle-half-layer eagle-half-right pointer-events-none absolute inset-0" aria-hidden="true">
                <img
                  src={ICON_SRC}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain select-none"
                  style={{ clipPath: 'inset(0 0 0 49.4%)' }}
                />
              </div>

              <svg
                viewBox={TITANIUM_ICON_VIEWBOX}
                role="img"
                aria-label="Titanium & Co."
                className="relative w-full h-full overflow-visible"
              >
                <defs>
                  {/* Pixel-verified organic crescent eye contour inside Titanium_Icon_8b40bc13.png (0 white face pixels hit) */}
                  <clipPath id="eagle-eye-aperture" clipPathUnits="userSpaceOnUse">
                    <path d="M 465.5 293.0 C 479.0 294.5 496.5 303.5 510.5 313.0 C 509.5 321.5 501.5 327.6 490.0 327.8 C 475.0 328.0 465.5 316.5 465.5 301.5 Z" />
                  </clipPath>
                  {/* Subtle sculpted eyelid sheen gradient matching the dark plum socket pigment (#311521) */}
                  <linearGradient id="eagle-lid-upper-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#311521" />
                    <stop offset="82%" stopColor="#311521" />
                    <stop offset="100%" stopColor="#462030" />
                  </linearGradient>
                  {/* Soft corneal catchlight radial glow */}
                  <radialGradient id="eagle-catchlight-grad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                    <stop offset="45%" stopColor="#FFF6F9" stopOpacity="0.52" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Single unclipped official eagle crest seamlessly takes over once merged */}
                <image
                  href={ICON_SRC}
                  x="0"
                  y="0"
                  width="656"
                  height="627"
                  preserveAspectRatio="xMidYMid meet"
                  className="eagle-assembled-logo"
                />

                {/* Organic brow-aligned curved raptor blink strictly clipped inside the eye crescent */}
                <g clipPath="url(#eagle-eye-aperture)" aria-hidden="true">
                  <g transform="rotate(24.5 488 309)">
                    {/* Curved upper almond eyelid sweeping down naturally along the brow ridge */}
                    <g className="eagle-eyelid-upper">
                      <path
                        d="M 450 264 H 524 V 315 Q 486 327 450 315 Z"
                        fill="url(#eagle-lid-upper-grad)"
                      />
                      {/* Delicate curved specular lid-edge highlight */}
                      <path
                        d="M 454 314.8 Q 486 326 520 314.8"
                        fill="none"
                        stroke="rgba(255, 240, 246, 0.28)"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Gentle curved lower lid rising to meet the upper lid seamlessly */}
                    <g className="eagle-eyelid-lower">
                      <path
                        d="M 450 364 H 524 V 321.5 Q 486 312.5 450 321.5 Z"
                        fill="#311521"
                      />
                    </g>
                  </g>

                  {/* Delicate jewel-like corneal catchlight glint inside the reopened eye */}
                  <g className="intro-eye-glint">
                    <circle cx="486.5" cy="306" r="6" fill="url(#eagle-catchlight-grad)" />
                    <path
                      d="M486.5 299.5 L487.3 305.1 L493 306 L487.3 306.9 L486.5 312.5 L485.7 306.9 L480 306 L485.7 305.1 Z"
                      fill="#FFFFFF"
                      opacity="0.92"
                    />
                  </g>
                </g>
              </svg>

              {/* Anisotropic metallic light sheen masked strictly to the opaque eagle emblem pixels */}
              <div
                className="intro-metallic-mask pointer-events-none absolute inset-0"
                style={{
                  WebkitMaskImage: `url(${ICON_SRC})`,
                  maskImage: `url(${ICON_SRC})`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                }}
                aria-hidden="true"
              >
                <div className="intro-sheen-beam intro-sheen-beam-1" />
              </div>
            </div>
          </div>
        </div>

        {/* Act III: Exact Official Navbar Wordmark Only (icon removed) directly beneath the Eagle Crest */}
        <div className="intro-navbar-logo-wrap mt-14 sm:mt-16 md:mt-[72px] flex flex-col items-center justify-center w-full">
          <div
            className="intro-divider mb-5 sm:mb-6 h-px w-20 sm:w-28 bg-gradient-to-r from-transparent via-[#311521]/45 to-transparent"
            aria-hidden="true"
          />
          <div className="relative inline-flex items-center justify-center w-full max-w-[270px] sm:max-w-[380px] md:max-w-[460px] lg:max-w-[500px]">
            <img
              src={WORDMARK_SRC}
              alt="Titanium & Co. — Strength in Elegance."
              width={2620}
              height={405}
              draggable={false}
              referrerPolicy="no-referrer"
              className="brand-logo-foil w-full h-auto object-contain select-none"
            />
            {/* Anisotropic metallic sheen masked strictly to the official wordmark PNG pixels */}
            <div
              className="intro-metallic-mask pointer-events-none absolute inset-0"
              style={{
                WebkitMaskImage: `url(${WORDMARK_SRC})`,
                maskImage: `url(${WORDMARK_SRC})`,
                WebkitMaskSize: 'contain',
                maskSize: 'contain',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
              }}
              aria-hidden="true"
            >
              <div className="intro-sheen-beam intro-navbar-sheen" />
            </div>
          </div>
        </div>
      </div>

      {/* Discreet minimal skip control for repeat visitors */}
      <button
        type="button"
        onClick={() => triggerExit(true)}
        className="intro-skip fixed bottom-6 right-6 sm:bottom-8 sm:right-10 z-20 inline-flex items-center gap-2.5 py-2 px-1 font-sans-luxury text-[10px] font-normal tracking-[0.26em] uppercase text-[#2E131D]/55 hover:text-[#2E131D] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2E131D]/50"
      >
        <span className="block w-5 h-px bg-[#2E131D]/35" aria-hidden="true" />
        <span>Skip</span>
      </button>
    </div>
  );
};
