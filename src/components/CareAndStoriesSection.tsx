import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CARE_PROMISES, COLLECTOR_NOTES } from '../data/atelier';
import careHandsImg from '../assets/images/titanium_care_hands_1795583075088.jpg';

gsap.registerPlugin(ScrollTrigger);

interface CareAndStoriesSectionProps {
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
}

/**
 * Act V — "Care & Repairs · Looked After for Life" + "In Their Words"
 *
 * Next-level GSAP ScrollTrigger luxury choreography:
 * - Shutter-curtain reveal + smooth scroll-scrubbed depth parallax on studio care photography
 * - Staggered lifetime care promise rows with kinetic arrow & hover refinement
 * - Sweeping hairline divider + staggered rising collector quote cards
 */
export const CareAndStoriesSection: React.FC<CareAndStoriesSectionProps> = ({
  onOpenInquiry,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const photoCurtainRef = useRef<HTMLDivElement | null>(null);
  const photoParallaxRef = useRef<HTMLDivElement | null>(null);
  const reviewsRuleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      // Care photograph curtain reveal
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

      // Continuous scroll-scrubbed vertical parallax on care photograph
      if (photoParallaxRef.current) {
        gsap.fromTo(
          photoParallaxRef.current,
          { yPercent: -6, scale: 1.09 },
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

      // Staggered care editorial header
      gsap.from('[data-care-header]', {
        y: 34,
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

      // Staggered lifetime promise rows
      gsap.from('[data-care-row]', {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-care-list]',
          start: 'top 82%',
          once: true,
        },
      });

      // Hairline divider sweep before Reviews
      if (reviewsRuleRef.current) {
        gsap.from(reviewsRuleRef.current, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 1.15,
          ease: 'power3.inOut',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: reviewsRuleRef.current,
            start: 'top 86%',
            once: true,
          },
        });
      }

      // Reviews header & staggered collector quotes
      gsap.from('[data-reviews-header]', {
        y: 30,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-reviews-block]',
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('[data-review-card]', {
        y: 38,
        opacity: 0,
        duration: 0.95,
        stagger: 0.14,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-reviews-grid]',
          start: 'top 85%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="care"
      ref={sectionRef}
      data-header-theme="light"
      aria-label="Lifetime Care and Collector Stories"
      className="relative z-20 w-full bg-white text-[#1A1417] border-t border-[#EAEAEA]"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-24 md:py-32">
        {/* Part 1: Lifetime Care 2-Column Split (Balanced items-stretch) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left: Calm Macro Studio Care Photograph with Curtain & Parallax */}
          <div className="lg:col-span-6">
            <div
              ref={photoCurtainRef}
              className="relative w-full h-full min-h-[380px] lg:min-h-[520px] overflow-hidden bg-[#F7F4F5] border border-[#EAEAEA]"
            >
              <div
                ref={photoParallaxRef}
                className="w-full h-[114%] -mt-[7%] will-change-transform"
              >
                <img
                  src={careHandsImg}
                  alt="Polished titanium band and sculpted cuff resting on travertine beside an ivory linen polishing cloth and matte silver loupe"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover select-none"
                />
              </div>
            </div>
          </div>

          {/* Right: Lifetime Care Promises */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p
                data-care-header
                className="font-sans-luxury text-[11px] font-normal tracking-[0.28em] uppercase text-[#7A7175] mb-4"
              >
                Care and repairs
              </p>
              <h2
                data-care-header
                className="font-editorial font-normal text-[38px] sm:text-[46px] md:text-[52px] leading-[1.06] tracking-[0.02em] text-[#1A1417]"
                style={{ textWrap: 'balance' }}
              >
                Looked after for life.
              </h2>
              <p
                data-care-header
                className="font-sans-luxury font-light text-[15px] leading-[1.72] text-[#5C5357] mt-5 max-w-[54ch]"
              >
                A ring is worn thousands of times. We inspect it, tighten every prong, and restore its finish for as long as you own it—no matter how far it travels.
              </p>

              <div
                data-care-list
                className="mt-9 divide-y divide-[#EAEAEA] border-y border-[#EAEAEA]"
              >
                {CARE_PROMISES.map((item) => (
                  <div
                    key={item.index}
                    data-care-row
                    className="group py-6 flex gap-5 md:gap-7"
                  >
                    <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.24em] text-brand pt-1 shrink-0">
                      {item.index}
                    </span>
                    <div>
                      <h3 className="font-editorial font-normal text-[22px] md:text-[24px] text-[#1A1417] tracking-[0.02em] transition-transform duration-300 group-hover:translate-x-1">
                        {item.title}
                      </h3>
                      <p className="font-sans-luxury font-light text-[14px] leading-[1.68] text-[#5C5357] mt-1.5 max-w-[52ch]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8">
              <button
                type="button"
                onClick={() => onOpenInquiry('visit')}
                className="group inline-flex items-center gap-3.5 min-h-[48px] px-7 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <span>Schedule a complimentary check</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-1.5"
                >
                  →
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Part 2: Verified Collector Notes ("In Their Words") */}
        <div data-reviews-block className="mt-24 md:mt-32">
          <div ref={reviewsRuleRef} className="w-full h-px bg-[#EAEAEA] mb-16 md:mb-20" aria-hidden="true" />

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 md:mb-14">
            <div>
              <p
                data-reviews-header
                className="font-sans-luxury tabular-nums text-[11px] font-normal tracking-[0.26em] uppercase text-[#7A7175] mb-3"
              >
                Reviews · 4.9 from 612 orders
              </p>
              <h3
                data-reviews-header
                className="font-editorial font-normal text-[36px] md:text-[44px] leading-[1.08] tracking-[0.02em] text-[#1A1417]"
              >
                In their words.
              </h3>
            </div>
            <p
              data-reviews-header
              className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#6E656A] max-w-[46ch]"
            >
              Unedited notes from collectors who live in our titanium pieces. We write to everyone a month after delivery—never the day the box arrives.
            </p>
          </div>

          <div
            data-reviews-grid
            className="grid grid-cols-1 md:grid-cols-3 border-t border-[#EAEAEA]"
          >
            {COLLECTOR_NOTES.map((note) => (
              <blockquote
                key={note.id}
                data-review-card
                className="group flex flex-col justify-between py-9 md:py-10 md:px-8 first:md:pl-0 last:md:pr-0 border-b md:border-b-0 md:border-r last:md:border-r-0 border-[#EAEAEA] transition-transform duration-300 hover:-translate-y-1"
              >
                <p className="font-editorial font-normal text-[21px] md:text-[23px] leading-[1.48] text-[#1A1417]">
                  “{note.quote}”
                </p>

                <footer className="mt-8 pt-5 border-t border-[#F0ECEE] flex items-baseline justify-between gap-3">
                  <span className="font-sans-luxury text-[12px] font-medium tracking-[0.1em] text-[#1A1417]">
                    {note.author}
                  </span>
                  <span className="font-sans-luxury text-[11px] font-light tracking-[0.12em] text-[#7A7175] text-right">
                    {note.city} · {note.piece}
                  </span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
