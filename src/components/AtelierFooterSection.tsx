import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import sohoAtelierImg from '../assets/images/soho_atelier_studio_1795583075884.jpg';
import { SOCIAL_PROFILES, SocialProfileConfig } from '../data/siteConfig';
import { useStore } from '../context/StoreContext';

gsap.registerPlugin(ScrollTrigger);

interface AtelierFooterSectionProps {
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
  onScrollToSection: (sectionId: string) => void;
  onBackToTop: () => void;
  showDispatch?: boolean;
}

const OFFICIAL_LOGO_SRC = '/assets/aistudio/Titanium___Co.___original_brand_mark_21dbdf04.svg';

const SocialOutlineIcon: React.FC<{ id: SocialProfileConfig['id'] }> = ({ id }) => {
  if (id === 'instagram') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === 'linkedin') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2.5" />
        <path d="M8 11v5M8 8v.01M12 16v-5M12 13a2.5 2.5 0 0 1 5 0v3" />
      </svg>
    );
  }
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5h3l.5-3.5h-3.5V7a1 1 0 0 1 1-1H15V3z" />
    </svg>
  );
};

/**
 * Hand-drawn dotted border SVG inside the perforated postage stamp card.
 * Uses ResizeObserver so dots remain true, crisp organic circles (never oval-stretched)
 * at both desktop and mobile sizes.
 */
const StampDotBorder: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 960, h: 480 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isCompact = size.w < 540;
  const inset = isCompact ? 20 : 28;
  const spacing = isCompact ? 21 : 28;
  const innerW = Math.max(size.w - inset * 2, 40);
  const innerH = Math.max(size.h - inset * 2, 40);

  const countX = Math.max(4, Math.round(innerW / spacing));
  const countY = Math.max(4, Math.round(innerH / spacing));

  const jitter = (seed: number) => {
    const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s) - 0.5;
  };

  const dots: { cx: number; cy: number; rx: number; ry: number; rot: number; key: string }[] = [];

  for (let i = 0; i <= countX; i++) {
    const x = inset + (innerW * i) / countX;
    // Top edge
    dots.push({
      key: `t-${i}`,
      cx: x + jitter(i * 3 + 1) * 1.8,
      cy: inset + jitter(i * 3 + 2) * 1.8,
      rx: (isCompact ? 2.2 : 2.9) + jitter(i * 5 + 3) * 0.65,
      ry: (isCompact ? 2.0 : 2.6) + jitter(i * 5 + 4) * 0.65,
      rot: jitter(i * 7 + 1) * 35,
    });
    // Bottom edge
    dots.push({
      key: `b-${i}`,
      cx: x + jitter(i * 3 + 101) * 1.8,
      cy: size.h - inset + jitter(i * 3 + 102) * 1.8,
      rx: (isCompact ? 2.2 : 2.9) + jitter(i * 5 + 103) * 0.65,
      ry: (isCompact ? 2.0 : 2.6) + jitter(i * 5 + 104) * 0.65,
      rot: jitter(i * 7 + 101) * 35,
    });
  }

  for (let j = 1; j < countY; j++) {
    const y = inset + (innerH * j) / countY;
    // Left edge
    dots.push({
      key: `l-${j}`,
      cx: inset + jitter(j * 3 + 201) * 1.8,
      cy: y + jitter(j * 3 + 202) * 1.8,
      rx: (isCompact ? 2.1 : 2.75) + jitter(j * 5 + 203) * 0.65,
      ry: (isCompact ? 2.1 : 2.7) + jitter(j * 5 + 204) * 0.65,
      rot: jitter(j * 7 + 201) * 35,
    });
    // Right edge
    dots.push({
      key: `r-${j}`,
      cx: size.w - inset + jitter(j * 3 + 301) * 1.8,
      cy: y + jitter(j * 3 + 302) * 1.8,
      rx: (isCompact ? 2.1 : 2.75) + jitter(j * 5 + 303) * 0.65,
      ry: (isCompact ? 2.1 : 2.7) + jitter(j * 5 + 304) * 0.65,
      rot: jitter(j * 7 + 301) * 35,
    });
  }

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${size.w} ${size.h}`}
        className="block w-full h-full"
      >
        {dots.map((d) => (
          <ellipse
            key={d.key}
            cx={d.cx.toFixed(1)}
            cy={d.cy.toFixed(1)}
            rx={Math.max(1.5, d.rx).toFixed(2)}
            ry={Math.max(1.5, d.ry).toFixed(2)}
            transform={`rotate(${d.rot.toFixed(1)} ${d.cx.toFixed(1)} ${d.cy.toFixed(1)})`}
            fill="var(--dispatch-accent)"
            opacity="0.92"
          />
        ))}
      </svg>
    </div>
  );
};

export const AtelierFooterSection: React.FC<AtelierFooterSectionProps> = ({
  onOpenInquiry,
  onScrollToSection,
  onBackToTop,
  showDispatch = true,
}) => {
  const { navigate } = useStore();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const studioCurtainRef = useRef<HTMLDivElement | null>(null);
  const studioParallaxRef = useRef<HTMLDivElement | null>(null);
  const footerRuleRef = useRef<HTMLDivElement | null>(null);

  const [email, setEmail] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const ctx = gsap.context(() => {
      if (showDispatch) {
        // Upper dispatch copy stagger
        gsap.from('[data-dispatch-reveal]', {
          y: 32,
          opacity: 0,
          duration: 0.9,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#dispatch',
            start: 'top 80%',
            once: true,
          },
        });

        // Horizontal museum curtain unveil for SoHo studio interior photo
        if (studioCurtainRef.current) {
          gsap.fromTo(
            studioCurtainRef.current,
            { clipPath: 'inset(0% 0% 0% 100%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 1.3,
              ease: 'power4.inOut',
              clearProps: 'clipPath',
              scrollTrigger: {
                trigger: studioCurtainRef.current,
                start: 'top 82%',
                once: true,
              },
            }
          );
        }

        // Smooth continuous scroll-scrubbed parallax on SoHo interior photo
        if (studioParallaxRef.current) {
          gsap.fromTo(
            studioParallaxRef.current,
            { yPercent: -6, scale: 1.09 },
            {
              yPercent: 6,
              scale: 1.0,
              ease: 'none',
              scrollTrigger: {
                trigger: studioCurtainRef.current,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.9,
              },
            }
          );
        }
      }

      // Burgundy Sanctuary Footer grand invitation reveal
      gsap.from('[data-footer-hero]', {
        y: 42,
        opacity: 0,
        duration: 1.0,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#visit',
          start: 'top 82%',
          once: true,
        },
      });

      // Sweeping footer hairline rule
      if (footerRuleRef.current) {
        gsap.from(footerRuleRef.current, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 1.15,
          ease: 'power3.inOut',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: footerRuleRef.current,
            start: 'top 88%',
            once: true,
          },
        });
      }

      // Staggered 4-column footer links reveal
      gsap.from('[data-footer-col]', {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-footer-columns]',
          start: 'top 88%',
          once: true,
        },
      });
    }, wrapper);

    return () => ctx.revert();
  }, [showDispatch]);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError(null);
    setSubmittedEmail(trimmed);
    setEmail('');
  };

  return (
    <div ref={wrapperRef} className="relative z-20 w-full">
      {/* Upper Dispatch Postage Stamp Section: Solid Sky Blue (#B8CBE1) + Paper Grain + Centered Stamp Card */}
      {showDispatch && (
      <section
        id="dispatch"
        data-header-theme="light"
        aria-label="Letter from the bench monthly dispatch"
        className="relative w-full overflow-x-clip bg-[var(--dispatch-bg)] text-[#1A1417] transition-colors duration-300"
      >
        {/* Very light organic paper grain (solid background, no vertical stripes) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 dispatch-paper-grain opacity-[0.048] mix-blend-multiply"
        />

        <div className="relative z-10 w-full max-w-[1160px] mx-auto px-5 sm:px-8 md:px-12 py-[72px] md:py-[120px]">
          <div className="relative max-w-[960px] mx-auto">
            {/* Centered Postage Stamp Card (max-width 960px, #F5F2EA, perforated scalloped edges on all 4 sides, no heavy shadow) */}
            <div className="stamp-card-y w-full">
              <div id="dispatch-stamp-card" className="stamp-card-x relative w-full bg-[#F5F2EA]">
                {/* Hand-drawn brown dot border inside the scalloped edge */}
                <StampDotBorder />

                {/* Card Interior: Desktop Image Left / Text & Form Right · Mobile Stacked */}
                <div className="relative z-20 px-9 py-10 sm:px-12 sm:py-12 md:px-16 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-11 lg:gap-12 items-center">
                  {/* Image (Left on Desktop, Top on Mobile) */}
                  <div className="lg:col-span-5">
                    <div
                      ref={studioCurtainRef}
                      className="relative w-full aspect-[4/3] lg:aspect-[4/4.3] overflow-hidden bg-[#EAE5D8] border border-[var(--dispatch-accent)]/20"
                    >
                      <div
                        ref={studioParallaxRef}
                        className="w-full h-[114%] -mt-[7%] will-change-transform"
                      >
                        <img
                          src={sohoAtelierImg}
                          alt="Titanium & Co. SoHo New York atelier interior with travertine pedestals, walnut jeweller bench, and deep burgundy accent wall"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Text & Working Form (Right on Desktop, Bottom on Mobile) */}
                  <div className="lg:col-span-7 flex flex-col justify-center">
                    <p
                      data-dispatch-reveal
                      className="font-sans-luxury text-[11px] font-normal tracking-[0.28em] uppercase text-[var(--dispatch-accent)]/85 mb-3.5 transition-colors duration-300"
                    >
                      Letter from the bench · monthly
                    </p>
                    <h2
                      data-dispatch-reveal
                      className="font-editorial font-normal text-[34px] sm:text-[42px] md:text-[46px] leading-[1.06] tracking-[0.02em] text-[var(--dispatch-accent)] transition-colors duration-300"
                      style={{ textWrap: 'balance' }}
                    >
                      First look at new pieces.
                    </h2>
                    <p
                      data-dispatch-reveal
                      className="font-sans-luxury font-light text-[14px] sm:text-[15px] leading-[1.72] text-[#1A1417] mt-4 max-w-[46ch]"
                    >
                      One letter a month: new editions a week before general release, metallurgical notes from our bench, and private studio previews. Never shouted in capitals.
                    </p>

                    {submittedEmail ? (
                      <div className="mt-7 p-5 bg-white/85 border border-[var(--dispatch-accent)]/35">
                        <p className="font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase text-[var(--dispatch-accent)]">
                          Subscribed to the monthly letter
                        </p>
                        <p className="font-sans-luxury font-light text-[13px] text-[#1A1417] mt-1.5">
                          We have added <span className="font-normal">{submittedEmail}</span> to our next SoHo studio dispatch.
                        </p>
                      </div>
                    ) : (
                      <form
                        data-dispatch-reveal
                        onSubmit={handleSubscribe}
                        noValidate
                        className="mt-7"
                      >
                        <label htmlFor="bench-letter-email" className="sr-only">
                          Email address
                        </label>
                        <div className="flex flex-col sm:flex-row gap-3">
                          <input
                            id="bench-letter-email"
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (emailError) setEmailError(null);
                            }}
                            placeholder="your@email.com"
                            autoComplete="email"
                            className="flex-1 min-h-[48px] px-4 bg-white border border-[var(--dispatch-accent)]/35 text-[14px] font-sans-luxury text-[#1A1417] placeholder:text-[#7D7571] focus:outline-none focus:border-[var(--dispatch-accent)] transition-colors"
                          />
                          <button
                            type="submit"
                            className="min-h-[48px] px-7 py-3 bg-[var(--dispatch-accent)] text-[var(--dispatch-btn-text)] font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-[var(--dispatch-accent-hover)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dispatch-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F2EA]"
                          >
                            Join the letter
                          </button>
                        </div>
                        {emailError && (
                          <p role="alert" className="font-sans-luxury text-[12px] text-[var(--dispatch-accent)] mt-2">
                            {emailError}
                          </p>
                        )}
                        <p className="font-sans-luxury font-light text-[12px] text-[#5C5357] mt-3">
                          We never share your address. Unsubscribe in one click.
                        </p>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Main Signature Theme-Linked Sanctuary Footer */}
      <footer
        id="visit"
        data-header-theme="dark"
        data-brand-surface="primary"
        aria-label="Titanium & Co. Studio Visit and Footer Navigation"
        className="w-full bg-brand text-[var(--brand-hero-ink)] border-t border-[var(--brand-hero-ink)]/25 transition-colors duration-300"
      >
        <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 pt-14 sm:pt-16 md:pt-20 pb-12">
          {/* Top Studio Invitation Row */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 pb-16 md:pb-20">
            <div className="max-w-2xl">
              <p
                data-footer-hero
                className="font-sans-luxury text-[11px] font-light tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] mb-4"
              >
                SoHo Studio · Open Thursday to Saturday
              </p>
              <h2
                data-footer-hero
                className="font-editorial font-light text-[40px] sm:text-[50px] md:text-[58px] leading-[1.04] tracking-[0.02em] text-[var(--brand-hero-ink)]"
                style={{ textWrap: 'balance' }}
              >
                Come and see the bench.
              </h2>
              <p
                data-footer-hero
                className="font-sans-luxury font-light text-[15px] leading-[1.72] text-[var(--brand-hero-ink)] mt-5 max-w-[54ch]"
              >
                Try pieces on in natural light, bring a stone to reset, or talk through a custom titanium commission over espresso. Walk-ins are welcome; appointments get the window table.
              </p>
            </div>

            <div data-footer-hero className="flex flex-wrap items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onOpenInquiry('visit')}
                className="group inline-flex items-center gap-3.5 min-h-[48px] px-7 py-3 bg-[var(--brand-hero-ink)] text-brand font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:opacity-90 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-hero-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-brand"
              >
                <span className="leading-none">Book a visit</span>
                <span
                  aria-hidden="true"
                  className="leading-none transition-transform duration-300 group-hover:translate-x-1.5"
                >
                  →
                </span>
              </button>
            </div>
          </div>

          <div ref={footerRuleRef} className="w-full h-px bg-[var(--brand-hero-ink)]/35" aria-hidden="true" />

          {/* 4-Column Architectural Site Navigation */}
          <div
            data-footer-columns
            className="grid grid-cols-2 md:grid-cols-4 gap-10 py-14 md:py-16 border-b border-[var(--brand-hero-ink)]/30"
          >
            {/* Column 1: Collection */}
            <div data-footer-col>
              <h3 className="font-sans-luxury text-[10px] font-normal tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] mb-5">
                Collection
              </h3>
              <ul className="space-y-3 font-sans-luxury text-[13px] font-light text-[var(--brand-hero-ink)]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/shop')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Shop All Pieces
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('collection')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Horizontal Gallery
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onBackToTop}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Cathedral Solitaire
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/blog')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Editorial Journal (Blog)
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 2: Company */}
            <div data-footer-col>
              <h3 className="font-sans-luxury text-[10px] font-normal tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] mb-5">
                Company
              </h3>
              <ul className="space-y-3 font-sans-luxury text-[13px] font-light text-[var(--brand-hero-ink)]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/our-company')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Our Company
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/vision-mission')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Vision & Mission
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/careers')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Careers
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('atelier-bench')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    The Bench Process
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('bespoke')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Materials & Provenance
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Client Care */}
            <div data-footer-col>
              <h3 className="font-sans-luxury text-[10px] font-normal tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] mb-5">
                Client Care
              </h3>
              <ul className="space-y-3 font-sans-luxury text-[13px] font-light text-[var(--brand-hero-ink)]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/track-order')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Track Your Order
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/faq')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    FAQ
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/privacy-policy')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('care')}
                    className="hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    Lifetime Care & Sizing
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Visit */}
            <div data-footer-col>
              <h3 className="font-sans-luxury text-[10px] font-normal tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] mb-5">
                Visit
              </h3>
              <address className="not-italic space-y-2.5 font-sans-luxury text-[13px] font-light text-[var(--brand-hero-ink)]">
                <p>48 Mercer Street, Floor 3</p>
                <p>SoHo, New York, NY 10013</p>
                <p className="tabular-nums text-[var(--brand-hero-ink)]">Thu–Sat · 10:00–18:00</p>
                <p className="pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="text-[var(--brand-hero-ink)] hover:opacity-75 underline underline-offset-4 decoration-[var(--brand-hero-ink)]/60 transition-opacity cursor-pointer"
                  >
                    atelier@titaniumandco.com
                  </button>
                </p>
              </address>
            </div>
          </div>

          {/* Bottom Brand Mark & Quiet Fine Print */}
          <div className="pt-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <button
                type="button"
                onClick={onBackToTop}
                aria-label="Titanium & Co. — Return to top"
                className="inline-flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--brand-hero-ink)]/70"
              >
                <img
                  src={OFFICIAL_LOGO_SRC}
                  alt="Titanium & Co."
                  width={185}
                  height={29}
                  referrerPolicy="no-referrer"
                  className="h-[20px] w-auto object-contain select-none opacity-90 hover:opacity-100 transition-opacity brand-logo-invert"
                />
              </button>
              <span className="font-sans-luxury text-[11px] font-light tracking-[0.12em] text-[var(--brand-hero-ink)]">
                © 2026 Titanium & Co. Forged in Grade-5 Titanium.
              </span>
            </div>

            {/* Right: Social Media Icons + Quiet Assurances */}
            <div className="flex flex-col md:items-end gap-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <div className="flex items-center gap-2.5" aria-label="Titanium & Co. Social Media">
                  {SOCIAL_PROFILES.map((profile) =>
                    profile.url ? (
                      <a
                        key={profile.id}
                        href={profile.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Titanium & Co. on ${profile.label}`}
                        className="w-9 h-9 inline-flex items-center justify-center border border-[var(--brand-hero-ink)]/55 text-[var(--brand-hero-ink)] hover:border-[var(--brand-hero-ink)] transition-colors"
                      >
                        <SocialOutlineIcon id={profile.id} />
                      </a>
                    ) : (
                      <button
                        key={profile.id}
                        type="button"
                        onClick={() =>
                          setSocialNotice(
                            `${profile.label} link not configured yet. Set ${profile.envKey} in your environment to connect your official ${profile.label} profile.`
                          )
                        }
                        aria-label={`${profile.label} (configure profile URL)`}
                        title={`Connect ${profile.label}`}
                        className="w-9 h-9 inline-flex items-center justify-center border border-[var(--brand-hero-ink)]/55 text-[var(--brand-hero-ink)] hover:border-[var(--brand-hero-ink)] transition-colors cursor-pointer"
                      >
                        <SocialOutlineIcon id={profile.id} />
                      </button>
                    )
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-sans-luxury font-light tracking-[0.12em] text-[var(--brand-hero-ink)]">
                  <span>Free insured delivery</span>
                  <span aria-hidden="true">·</span>
                  <span>Free sizing for a year</span>
                  <span aria-hidden="true">·</span>
                  <span>Prong checks for life</span>
                </div>
              </div>

              {socialNotice && (
                <p className="font-sans-luxury font-light text-[11px] text-[var(--brand-hero-ink)] max-w-[46ch] md:text-right">
                  {socialNotice}
                </p>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
