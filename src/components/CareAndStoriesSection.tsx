import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CARE_PROMISES, COLLECTOR_NOTES } from '../data/atelier';
import careHandsImg from '../assets/images/titanium_care_hands_1795583075088.jpg';
import bespokeSolitaireImg from '../assets/images/bespoke_solitaire_stone_1795583074389.jpg';
import modelOrbisSignetImg from '../assets/images/model_orbis_signet_1797920725429.jpg';
import modelLyraHoopsImg from '../assets/images/model_lyra_hoops_1797920722028.jpg';
import modelAsterStoneImg from '../assets/images/model_aster_stone_1797930696827.jpg';
import showcaseCenterModelImg from '../assets/images/titanium_showcase_center_model_1797937226158.jpg';
import modelSolisPendantImg from '../assets/images/model_solis_pendant_1797920730146.jpg';

gsap.registerPlugin(ScrollTrigger);

interface NoteVisual {
  featureImage: string;
  featureAlt: string;
  featureObjectClass: string;
  avatarImage: string;
  avatarObjectClass: string;
}

const NOTE_VISUALS: Record<string, NoteVisual> = {
  'note-1': {
    featureImage: bespokeSolitaireImg,
    featureAlt: 'Grade-5 titanium Cathedral Solitaire ring resting on travertine stone beside a drafting pencil',
    featureObjectClass: 'object-center',
    avatarImage: showcaseCenterModelImg,
    avatarObjectClass: 'object-[50%_24%] scale-[1.52] origin-[50%_24%]',
  },
  'note-2': {
    featureImage: modelOrbisSignetImg,
    featureAlt: 'Close-up editorial photograph of a hand wearing the Orbis Signet garnet ring against ivory silk',
    featureObjectClass: 'object-center',
    avatarImage: modelAsterStoneImg,
    avatarObjectClass: 'object-[50%_22%] scale-[1.18] origin-[50%_22%]',
  },
  'note-3': {
    featureImage: modelLyraHoopsImg,
    featureAlt: 'Editorial side-profile photograph showcasing the sculpted Lyra Hoops earring',
    featureObjectClass: 'object-[50%_38%]',
    avatarImage: modelSolisPendantImg,
    avatarObjectClass: 'object-[46%_18%] scale-[1.16] origin-[46%_18%]',
  },
};

const StarIcon: React.FC<{ className?: string }> = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 2.25l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.15l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z" />
  </svg>
);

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
  const careImageBoxRef = useRef<HTMLDivElement | null>(null);
  const reviewImageBoxRef = useRef<HTMLDivElement | null>(null);
  const reviewsRuleRef = useRef<HTMLDivElement | null>(null);
  const [featuredIndex, setFeaturedIndex] = useState(1);

  // Match testimonial image frame height exactly to the "Looked after for life." image box on desktop
  useEffect(() => {
    const careBox = careImageBoxRef.current;
    const reviewBox = reviewImageBoxRef.current;
    if (!careBox || !reviewBox) return;

    const syncHeight = () => {
      if (window.innerWidth >= 1024) {
        const h = Math.round(careBox.getBoundingClientRect().height);
        if (h > 0) {
          reviewBox.style.height = `${h}px`;
        }
      } else {
        reviewBox.style.height = '';
      }
    };

    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(careBox);
    window.addEventListener('resize', syncHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncHeight);
    };
  }, []);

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

      gsap.from('[data-review-stage]', {
        y: 28,
        opacity: 0,
        duration: 0.95,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-reviews-block]',
          start: 'top 80%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const selectFeaturedReview = useCallback((idx: number) => {
    setFeaturedIndex(idx);
  }, []);

  const goPrevReview = useCallback(() => {
    setFeaturedIndex((prev) => (prev - 1 + COLLECTOR_NOTES.length) % COLLECTOR_NOTES.length);
  }, []);

  const goNextReview = useCallback(() => {
    setFeaturedIndex((prev) => (prev + 1) % COLLECTOR_NOTES.length);
  }, []);

  const activeNote = COLLECTOR_NOTES[featuredIndex] ?? COLLECTOR_NOTES[0];
  const activeVisual = NOTE_VISUALS[activeNote.id] ?? NOTE_VISUALS['note-2'];

  return (
    <section
      id="care"
      ref={sectionRef}
      data-header-theme="light"
      aria-label="Lifetime Care and Collector Stories"
      className="relative z-20 w-full bg-white text-[#1A1417] border-t border-[#EAEAEA]"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-14 sm:py-16 md:py-20">
        {/* Part 1: Lifetime Care 2-Column Split (Balanced items-stretch) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left: Calm Macro Studio Care Photograph with Curtain & Parallax */}
          <div className="lg:col-span-6">
            <div
              ref={(el) => {
                photoCurtainRef.current = el;
                careImageBoxRef.current = el;
              }}
              className="relative w-full h-full min-h-[380px] lg:min-h-[520px] overflow-hidden bg-[var(--brand-surface-tint)]/18 border border-[#EAEAEA]"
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
                className="font-editorial font-normal text-[38px] sm:text-[46px] md:text-[52px] leading-[1.06] tracking-[0.02em] text-[#1A1417] border-[var(--brand-accent)]"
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
                className="group inline-flex items-center gap-3.5 min-h-[48px] px-7 py-3 bg-[var(--brand-accent)] text-[var(--brand-accent-text)] font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:opacity-90 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2"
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

        {/* Part 2: Verified Collector Notes ("In Their Words") — Split-Screen matching "Looked after for life." image box */}
        <div
          data-reviews-block
          className="mt-20 md:mt-24 pt-16 md:pt-20 border-t border-[var(--brand-line)] overflow-x-clip"
        >
          <div
            ref={reviewsRuleRef}
            className="sr-only"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
            {/* Left Side: Clean, Minimal Testimonial Content */}
            <div
              data-review-stage
              className="lg:col-span-6 flex flex-col justify-center bg-white"
            >
              <div className="w-full max-w-[540px] mx-auto px-4 sm:px-8 py-8 sm:py-10 lg:py-12 text-center flex flex-col items-center">
                {/* Kicker & Display Heading */}
                <p
                  data-reviews-header
                  className="font-sans-luxury text-[10.5px] sm:text-[11px] font-semibold tracking-[0.28em] uppercase text-[var(--brand-accent)] mb-3"
                >
                  Collector Reflections
                </p>

                <h3
                  data-reviews-header
                  className="font-editorial font-normal text-[40px] sm:text-[48px] lg:text-[52px] leading-[1.04] tracking-[0.03em] text-[#1A1417] mb-8"
                  style={{ textWrap: 'balance' }}
                >
                  In their words.
                </h3>

                {/* Circular Customer Profile Image Flanked by Left & Right Navigation Arrows */}
                <div className="flex items-center justify-center gap-7 sm:gap-12 mb-6 sm:mb-7">
                  <button
                    type="button"
                    onClick={goPrevReview}
                    aria-label="Previous testimonial"
                    className="group inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[#1A1417]/80 hover:text-[var(--brand-accent)] hover:bg-[var(--brand-accent)]/[0.06] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:-translate-x-0.5"
                    >
                      <path d="M19 12H5" />
                      <path d="M11 6l-6 6 6 6" />
                    </svg>
                  </button>

                  <div className="relative w-[78px] h-[78px] sm:w-[86px] sm:h-[86px] rounded-full p-[3px] border-[2.5px] border-[var(--brand-accent)] bg-white shadow-[0_10px_28px_rgba(var(--brand-primary-rgb),0.14)] shrink-0">
                    <div className="relative w-full h-full rounded-full overflow-hidden bg-[var(--brand-accent)] flex items-center justify-center">
                      <span
                        aria-hidden="true"
                        className="font-editorial text-[20px] tracking-[0.08em] text-[var(--brand-hero-ink)] select-none"
                      >
                        {activeNote.initials}
                      </span>
                      <img
                        key={activeNote.id}
                        src={activeVisual.avatarImage}
                        alt={activeNote.author}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover select-none transition-opacity duration-500 ${activeVisual.avatarObjectClass}`}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={goNextReview}
                    aria-label="Next testimonial"
                    className="group inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-[#1A1417]/80 hover:text-[var(--brand-accent)] hover:bg-[var(--brand-accent)]/[0.06] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    >
                      <path d="M5 12h14" />
                      <path d="M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>

                {/* Rating Display: 4.9 with 5 clearly visible star icons */}
                <div
                  className="flex items-center justify-center gap-2.5 mb-5"
                  aria-label="4.9 out of 5 stars"
                >
                  <span className="font-editorial font-normal tabular-nums text-[26px] leading-none text-[#1A1417]">
                    4.9
                  </span>
                  <div className="flex items-center gap-1 text-[#C89B3C]" aria-hidden="true">
                    <StarIcon className="w-[18px] h-[18px]" />
                    <StarIcon className="w-[18px] h-[18px]" />
                    <StarIcon className="w-[18px] h-[18px]" />
                    <StarIcon className="w-[18px] h-[18px]" />
                    <span className="relative inline-flex w-[18px] h-[18px]">
                      <StarIcon className="w-[18px] h-[18px] text-[#C89B3C]/25" />
                      <span className="absolute inset-y-0 left-0 w-[90%] overflow-hidden inline-flex">
                        <StarIcon className="w-[18px] h-[18px] shrink-0 text-[#C89B3C]" />
                      </span>
                    </span>
                  </div>
                </div>

                {/* Exact Review Quote (unchanged text) */}
                <blockquote
                  key={`quote-${activeNote.id}`}
                  className="min-h-[108px] flex items-center justify-center animate-[fadeIn_320ms_ease-out]"
                >
                  <p className="font-sans-luxury font-light text-[15px] sm:text-[16px] leading-[1.8] tracking-[0.015em] text-[#4C4347] max-w-[46ch]">
                    “{activeNote.quote}”
                  </p>
                </blockquote>

                {/* Author Signature Line */}
                <div className="mt-6 sm:mt-7 flex flex-col items-center gap-2">
                  <div className="flex items-center justify-center gap-3.5">
                    <span aria-hidden="true" className="w-6 h-px bg-[var(--brand-accent)]/60" />
                    <p className="font-sans-luxury text-[12px] sm:text-[12.5px] font-semibold tracking-[0.22em] uppercase text-[#1A1417]">
                      {activeNote.author}
                    </p>
                    <span aria-hidden="true" className="w-6 h-px bg-[var(--brand-accent)]/60" />
                  </div>

                  <p className="font-sans-luxury text-[10.5px] font-light tracking-[0.2em] uppercase text-[#6E656A] flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                    <span>{activeNote.piece}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeNote.city}</span>
                    <span aria-hidden="true">·</span>
                    <span>Verified</span>
                  </p>
                </div>

                {/* Direct Review Selector Tabs */}
                <div
                  className="mt-6 flex items-center justify-center gap-2.5"
                  role="tablist"
                  aria-label="Select featured collector review"
                >
                  {COLLECTOR_NOTES.map((note, idx) => {
                    const isSelected = idx === featuredIndex;
                    return (
                      <button
                        key={note.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-label={`Highlight review by ${note.author}`}
                        onClick={() => selectFeaturedReview(idx)}
                        className="py-2 px-1 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-accent)]"
                      >
                        <span
                          className={`block h-[2px] transition-all duration-300 ${
                            isSelected
                              ? 'w-11 bg-[var(--brand-accent)]'
                              : 'w-5 bg-[var(--brand-accent)]/25 hover:bg-[var(--brand-accent)]/55'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Side: Luxury Jewellery Photograph matching exact width & height of "Looked after for life." image */}
            <div className="lg:col-span-6">
              <div
                ref={reviewImageBoxRef}
                className="relative w-full h-full min-h-[380px] lg:min-h-[520px] overflow-hidden bg-[var(--brand-surface-tint)]/18 border border-[#EAEAEA]"
              >
                {COLLECTOR_NOTES.map((note, idx) => {
                  const visual = NOTE_VISUALS[note.id] ?? NOTE_VISUALS['note-2'];
                  const isActive = idx === featuredIndex;
                  return (
                    <img
                      key={note.id}
                      src={visual.featureImage}
                      alt={visual.featureAlt}
                      referrerPolicy="no-referrer"
                      aria-hidden={!isActive}
                      className={`absolute inset-0 w-full h-full object-cover select-none transition-opacity duration-700 ease-out ${
                        visual.featureObjectClass
                      } ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02] pointer-events-none'}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
