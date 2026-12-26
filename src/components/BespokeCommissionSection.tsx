import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROVENANCE_METRICS } from '../data/atelier';

gsap.registerPlugin(ScrollTrigger);

/**
 * Materials & Provenance — Quantitative Titanium Metrics Strip
 */
export const BespokeCommissionSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const metricsRef = useRef<HTMLDivElement | null>(null);

  const [countersStarted, setCountersStarted] = useState(false);
  const [counts, setCounts] = useState<number[]>(() => PROVENANCE_METRICS.map(() => 0));

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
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
      id="provenance"
      ref={sectionRef}
      data-brand-surface="primary"
      aria-label="Materials and Titanium Provenance"
      className="relative z-20 w-full bg-brand text-[var(--brand-hero-ink)] border-t border-[var(--brand-hero-ink)]/30 transition-colors duration-300"
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-14 sm:py-16 md:py-20">
        {/* Materials & Provenance — Full-Width 4-Column Quantitative Strip */}
        <div ref={metricsRef}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 md:mb-14">
            <div className="max-w-xl">
              <p
                data-provenance-header
                className="font-sans-luxury text-[11px] font-normal tracking-[0.28em] uppercase text-[var(--brand-hero-ink)] mb-3"
              >
                Materials and provenance
              </p>
              <h3
                data-provenance-header
                className="font-editorial font-normal text-[34px] md:text-[42px] leading-[1.08] tracking-[0.02em] text-[var(--brand-hero-ink)]"
                style={{ textWrap: 'balance' }}
              >
                Better metal, not newly mined metal.
              </h3>
            </div>
            <p
              data-provenance-header
              className="font-sans-luxury font-light text-[14px] md:text-[15px] leading-[1.7] text-[var(--brand-hero-ink)] max-w-[48ch]"
            >
              We reclaim certified aerospace titanium bar offcuts into heirloom jewellery, and document the origin of every diamond on its bench certificate.
            </p>
          </div>

          <div
            data-provenance-grid
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--brand-hero-ink)]/30"
          >
            {PROVENANCE_METRICS.map((metric, idx) => {
              const value = counts[idx] ?? 0;
              const formatted = metric.formatComma ? value.toLocaleString() : String(value);
              return (
                <div
                  key={metric.id}
                  data-provenance-metric
                  className="py-8 md:py-10 sm:pr-8 lg:px-8 first:lg:pl-0 last:lg:pr-0 border-b lg:border-b-0 lg:border-r last:lg:border-r-0 border-[var(--brand-hero-ink)]/30"
                >
                  <p className="font-editorial font-light tabular-nums text-[46px] md:text-[54px] leading-none text-[var(--brand-hero-ink)]">
                    {formatted}
                    <span className="text-[32px] md:text-[36px] text-[var(--brand-hero-ink)]">
                      {metric.suffix}
                    </span>
                  </p>
                  <p className="font-sans-luxury text-[12px] font-medium tracking-[0.18em] uppercase text-[var(--brand-hero-ink)] mt-4">
                    {metric.label}
                  </p>
                  <p className="font-sans-luxury font-light text-[13px] leading-[1.68] text-[var(--brand-hero-ink)] mt-2.5">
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
