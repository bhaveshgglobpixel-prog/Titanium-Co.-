import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BESPOKE_STEPS, PROVENANCE_METRICS } from '../data/atelier';
import bespokeSolitaireImg from '../assets/images/bespoke_solitaire_stone_1795583074389.jpg';

gsap.registerPlugin(ScrollTrigger);

interface BespokeCommissionSectionProps {
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
}

/**
 * Act IV — "Custom Orders · From a Sketch to Your Hand" + "Materials & Provenance"
 *
 * Next-level GSAP ScrollTrigger luxury choreography:
 * - Masked editorial headline & staggered 4-step commission cascade
 * - Curtain-unmasked travertine solitaire frame with continuous scroll parallax
 * - Real-time architectural SVG drafting stroke-draw animation when toggling "Sketch 01"
 * - Sweeping provenance hairline rule + staggered count-up quantitative metrics
 */
export const BespokeCommissionSection: React.FC<BespokeCommissionSectionProps> = ({
  onOpenInquiry,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const photoCurtainRef = useRef<HTMLDivElement | null>(null);
  const photoParallaxRef = useRef<HTMLDivElement | null>(null);
  const blueprintSvgRef = useRef<SVGSVGElement | null>(null);
  const provenanceRuleRef = useRef<HTMLDivElement | null>(null);
  const metricsRef = useRef<HTMLDivElement | null>(null);

  const [visualMode, setVisualMode] = useState<'photo' | 'blueprint'>('photo');
  const [countersStarted, setCountersStarted] = useState(false);
  const [counts, setCounts] = useState<number[]>(() => PROVENANCE_METRICS.map(() => 0));

  // GSAP ScrollTrigger reveals, curtain unmask, hairline draw & continuous parallax
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-bespoke-header]', {
        y: 36,
        opacity: 0,
        duration: 0.95,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      });

      gsap.from('[data-bespoke-step]', {
        y: 28,
        opacity: 0,
        duration: 0.85,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-bespoke-steps-list]',
          start: 'top 82%',
          once: true,
        },
      });

      // Vertical shutter curtain reveal on solitaire studio photo
      if (photoCurtainRef.current) {
        gsap.fromTo(
          photoCurtainRef.current,
          { clipPath: 'inset(0% 0% 100% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.25,
            ease: 'power4.inOut',
            clearProps: 'clipPath',
            scrollTrigger: {
              trigger: photoCurtainRef.current,
              start: 'top 82%',
              once: true,
            },
          }
        );
      }

      // Smooth continuous scroll-scrubbed parallax inside solitaire photography frame
      if (photoParallaxRef.current) {
        gsap.fromTo(
          photoParallaxRef.current,
          { yPercent: -6, scale: 1.08 },
          {
            yPercent: 6,
            scale: 1.0,
            ease: 'none',
            scrollTrigger: {
              trigger: photoCurtainRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.9,
            },
          }
        );
      }

      // Provenance hairline draw & staggered quantitative column reveal
      if (provenanceRuleRef.current) {
        gsap.from(provenanceRuleRef.current, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 1.15,
          ease: 'power3.inOut',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: provenanceRuleRef.current,
            start: 'top 85%',
            once: true,
          },
        });
      }

      gsap.from('[data-provenance-header]', {
        y: 30,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: metricsRef.current,
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('[data-provenance-metric]', {
        y: 34,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-provenance-grid]',
          start: 'top 85%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  // Live architectural SVG stroke-drawing animation whenever user opens "Sketch 01"
  useEffect(() => {
    if (visualMode !== 'blueprint' || !blueprintSvgRef.current) return;
    const svg = blueprintSvgRef.current;
    const drawables = svg.querySelectorAll<SVGGeometryElement>('[data-draft-line]');
    const labels = svg.querySelectorAll<SVGElement>('[data-draft-label]');

    const ctx = gsap.context(() => {
      drawables.forEach((el, idx) => {
        const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 280;
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(el, {
          strokeDashoffset: 0,
          duration: 1.05,
          delay: 0.08 + idx * 0.065,
          ease: 'power2.inOut',
        });
      });

      gsap.fromTo(
        labels,
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          delay: 0.55,
          stagger: 0.12,
          ease: 'power2.out',
        }
      );
    }, svg);

    return () => ctx.revert();
  }, [visualMode]);

  // Animate quantitative provenance metrics once scrolled into view
  useEffect(() => {
    const el = metricsRef.current;
    if (!el || countersStarted) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setCountersStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [countersStarted]);

  useEffect(() => {
    if (!countersStarted) return;
    let rafId = 0;
    const duration = 1250;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCounts(PROVENANCE_METRICS.map((m) => Math.round(m.target * eased)));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [countersStarted]);

  return (
    <section
      id="bespoke"
      ref={sectionRef}
      data-header-theme="light"
      aria-label="Custom Orders and Titanium Provenance"
      className="relative z-20 w-full bg-[#FAF8F9] text-[#1A1417] border-t border-[#EAE4E7]"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-24 md:py-32">
        {/* Part 1: Bespoke Commission 2-Column Split (Balanced items-stretch) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left Column: Editorial Process & Primary CTA */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p
                data-bespoke-header
                className="font-sans-luxury text-[11px] font-normal tracking-[0.28em] uppercase text-[#7A7175] mb-4"
              >
                Custom orders · Bespoke commission
              </p>
              <h2
                data-bespoke-header
                className="font-editorial font-normal text-[38px] sm:text-[48px] md:text-[54px] leading-[1.06] tracking-[0.02em] text-[#1A1417]"
                style={{ textWrap: 'balance' }}
              >
                From a sketch to your hand.
              </h2>

              <ol
                data-bespoke-steps-list
                className="mt-10 md:mt-12 divide-y divide-[#E6E0E3] border-y border-[#E6E0E3]"
              >
                {BESPOKE_STEPS.map((step) => (
                  <li
                    key={step.index}
                    data-bespoke-step
                    className="group py-6 md:py-7 flex gap-5 md:gap-7 transition-colors duration-300"
                  >
                    <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.24em] text-brand pt-1.5 shrink-0">
                      {step.index}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-editorial font-normal text-[23px] md:text-[26px] text-[#1A1417] tracking-[0.02em] transition-transform duration-300 group-hover:translate-x-1">
                          {step.title}
                        </h3>
                        <span className="font-sans-luxury text-[11px] font-light tracking-[0.14em] text-[#7A7175] whitespace-nowrap">
                          {step.meta}
                        </span>
                      </div>
                      <p className="font-sans-luxury font-light text-[14px] md:text-[15px] leading-[1.7] text-[#5C5357] mt-2 max-w-[54ch]">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenInquiry('custom')}
                className="group inline-flex items-center gap-3.5 min-h-[48px] px-7 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <span>Start a custom piece</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-1.5"
                >
                  →
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenInquiry('visit')}
                className="inline-flex items-center gap-2.5 min-h-[48px] px-6 py-3 border border-[#D4CCD0] text-brand font-sans-luxury text-[11px] font-normal tracking-[0.24em] uppercase hover:border-brand transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
              >
                <span>Book a studio seat</span>
              </button>
            </div>
          </div>

          {/* Right Column: Interactive Solitaire Studio Photography & Animated Drafting Blueprint */}
          <div className="lg:col-span-6 flex flex-col">
            <div
              ref={photoCurtainRef}
              onMouseEnter={() => setVisualMode('blueprint')}
              onMouseLeave={() => setVisualMode('photo')}
              className="relative flex-1 min-h-[460px] lg:min-h-[580px] overflow-hidden bg-white border border-[#E6E0E3]"
            >
              {/* Studio Solitaire Photo Layer with Continuous Scroll Parallax */}
              <div
                ref={photoParallaxRef}
                className="absolute inset-x-0 -top-[7%] h-[114%] will-change-transform"
              >
                <img
                  src={bespokeSolitaireImg}
                  alt="Finished Titanium & Co. cathedral solitaire diamond ring on pale travertine stone beside drafting paper"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover select-none transition-all duration-700 ${
                    visualMode === 'blueprint' ? 'opacity-12 scale-[1.04]' : 'opacity-100 scale-100'
                  }`}
                />
              </div>

              {/* Architectural To-Scale Ring Elevation Blueprint Layer (Self-Drawing SVG Lines!) */}
              <div
                className={`absolute inset-0 flex flex-col justify-between p-7 md:p-10 transition-opacity duration-500 ${
                  visualMode === 'blueprint'
                    ? 'opacity-100 pointer-events-auto bg-[#FAF8F9]/92'
                    : 'opacity-0 pointer-events-none'
                }`}
                aria-hidden={visualMode !== 'blueprint'}
              >
                <div className="flex items-center justify-between text-[10px] font-sans-luxury tracking-[0.26em] uppercase text-[#7A7175]">
                  <span>Sketch 01 · To scale (2:1)</span>
                  <span className="tabular-nums">Ref. TC-SOL-108</span>
                </div>

                {/* Precision Orthographic Cathedral Ring Elevation SVG */}
                <div className="flex-1 flex items-center justify-center my-4">
                  <svg
                    ref={blueprintSvgRef}
                    viewBox="0 0 360 320"
                    className="w-full max-w-[330px] h-auto text-brand"
                    fill="none"
                    role="img"
                    aria-label="To-scale elevation blueprint of the 4-prong cathedral titanium solitaire ring"
                  >
                    {/* Faint drafting axis lines */}
                    <line
                      x1="180"
                      y1="18"
                      x2="180"
                      y2="296"
                      stroke="currentColor"
                      strokeOpacity="0.16"
                      strokeDasharray="3 4"
                    />
                    <line
                      x1="40"
                      y1="184"
                      x2="320"
                      y2="184"
                      stroke="currentColor"
                      strokeOpacity="0.16"
                      strokeDasharray="3 4"
                    />

                    {/* Outer Shank Circle */}
                    <circle
                      data-draft-line
                      cx="180"
                      cy="184"
                      r="88"
                      stroke="currentColor"
                      strokeWidth="1.25"
                    />
                    {/* Inner Comfort-Fit Bore Circle */}
                    <circle
                      data-draft-line
                      cx="180"
                      cy="184"
                      r="71"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeOpacity="0.65"
                    />

                    {/* Cathedral Sweeping Shoulders */}
                    <path
                      data-draft-line
                      d="M112 126 C128 104 148 92 158 84 L166 108"
                      stroke="currentColor"
                      strokeWidth="1.25"
                    />
                    <path
                      data-draft-line
                      d="M248 126 C232 104 212 92 202 84 L194 108"
                      stroke="currentColor"
                      strokeWidth="1.25"
                    />

                    {/* 4-Prong Crown Basket & Brilliant Solitaire Profile */}
                    <polygon
                      data-draft-line
                      points="154,68 206,68 214,76 180,104 146,76"
                      stroke="currentColor"
                      strokeWidth="1.35"
                      fill="currentColor"
                      fillOpacity="0.04"
                    />
                    <line
                      data-draft-line
                      x1="146"
                      y1="76"
                      x2="214"
                      y2="76"
                      stroke="currentColor"
                      strokeWidth="0.9"
                    />
                    <line
                      data-draft-line
                      x1="164"
                      y1="68"
                      x2="180"
                      y2="104"
                      stroke="currentColor"
                      strokeWidth="0.7"
                      strokeOpacity="0.55"
                    />
                    <line
                      data-draft-line
                      x1="196"
                      y1="68"
                      x2="180"
                      y2="104"
                      stroke="currentColor"
                      strokeWidth="0.7"
                      strokeOpacity="0.55"
                    />

                    {/* Prong Tips */}
                    <path data-draft-line d="M148 73 L156 106" stroke="currentColor" strokeWidth="1.4" />
                    <path data-draft-line d="M212 73 L204 106" stroke="currentColor" strokeWidth="1.4" />

                    {/* Dimension Callout — Crown Width 6.55 mm */}
                    <line data-draft-line x1="146" y1="46" x2="214" y2="46" stroke="currentColor" strokeWidth="0.8" />
                    <line x1="146" y1="41" x2="146" y2="51" stroke="currentColor" strokeWidth="0.8" />
                    <line x1="214" y1="41" x2="214" y2="51" stroke="currentColor" strokeWidth="0.8" />
                    <text
                      data-draft-label
                      x="180"
                      y="38"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="10"
                      letterSpacing="1.6"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                    >
                      6.55 MM · 1.08 CT
                    </text>

                    {/* Dimension Callout — Inner Bore Diameter 16.9 mm */}
                    <line data-draft-line x1="109" y1="286" x2="251" y2="286" stroke="currentColor" strokeWidth="0.8" />
                    <line x1="109" y1="281" x2="109" y2="291" stroke="currentColor" strokeWidth="0.8" />
                    <line x1="251" y1="281" x2="251" y2="291" stroke="currentColor" strokeWidth="0.8" />
                    <text
                      data-draft-label
                      x="180"
                      y="306"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="10"
                      letterSpacing="1.6"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                    >
                      Ø 16.9 MM · SIZE 6.5 US
                    </text>
                  </svg>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#E6E0E3] text-[11px] font-sans-luxury">
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.2em] text-[#8A8185]">Alloy</span>
                    <span className="text-[#1A1417] font-normal mt-0.5 block">Ti-6Al-4V</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.2em] text-[#8A8185]">Shank</span>
                    <span className="text-[#1A1417] tabular-nums font-normal mt-0.5 block">2.1 mm court</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-[0.2em] text-[#8A8185]">Finish</span>
                    <span className="text-[#1A1417] font-normal mt-0.5 block">Mirror Ra 0.02</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Caption Below Frame */}
            <div className="flex items-center justify-between gap-4 pt-4">
              <span className="font-sans-luxury text-[11px] font-light tracking-[0.18em] text-[#7A7175]">
                {visualMode === 'photo'
                  ? 'Finished cathedral solitaire on pale travertine'
                  : 'Orthographic hand drawing supplied before forging'}
              </span>
            </div>
          </div>
        </div>

        {/* Part 2: Materials & Provenance — Full-Width 4-Column Quantitative Strip */}
        <div ref={metricsRef} className="mt-24 md:mt-28">
          <div ref={provenanceRuleRef} className="w-full h-px bg-[#E6E0E3] mb-16 md:mb-20" aria-hidden="true" />

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 md:mb-14">
            <div className="max-w-xl">
              <p
                data-provenance-header
                className="font-sans-luxury text-[11px] font-normal tracking-[0.28em] uppercase text-[#7A7175] mb-3"
              >
                Materials and provenance
              </p>
              <h3
                data-provenance-header
                className="font-editorial font-normal text-[34px] md:text-[42px] leading-[1.08] tracking-[0.02em] text-[#1A1417]"
                style={{ textWrap: 'balance' }}
              >
                Better metal, not newly mined metal.
              </h3>
            </div>
            <p
              data-provenance-header
              className="font-sans-luxury font-light text-[14px] md:text-[15px] leading-[1.7] text-[#5C5357] max-w-[48ch]"
            >
              We reclaim certified aerospace titanium bar offcuts into heirloom jewellery, and document the origin of every diamond on its bench certificate.
            </p>
          </div>

          <div
            data-provenance-grid
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-[#E6E0E3]"
          >
            {PROVENANCE_METRICS.map((metric, idx) => {
              const value = counts[idx] ?? 0;
              const formatted = metric.formatComma ? value.toLocaleString() : String(value);
              return (
                <div
                  key={metric.id}
                  data-provenance-metric
                  className="py-8 md:py-10 sm:pr-8 lg:px-8 first:lg:pl-0 last:lg:pr-0 border-b lg:border-b-0 lg:border-r last:lg:border-r-0 border-[#E6E0E3]"
                >
                  <p className="font-editorial font-light tabular-nums text-[46px] md:text-[54px] leading-none text-brand">
                    {formatted}
                    <span className="text-[32px] md:text-[36px] text-brand/75">
                      {metric.suffix}
                    </span>
                  </p>
                  <p className="font-sans-luxury text-[12px] font-medium tracking-[0.18em] uppercase text-[#1A1417] mt-4">
                    {metric.label}
                  </p>
                  <p className="font-sans-luxury font-light text-[13px] leading-[1.68] text-[#6E656A] mt-2.5">
                    {metric.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
