import React, { useMemo, useState } from 'react';
import { BLOG_ARTICLES, BLOG_CATEGORIES, BlogCategory } from '../data/blog';
import { useStore } from '../context/StoreContext';

export const BlogPage: React.FC = () => {
  const { navigate } = useStore();
  const [activeCategory, setActiveCategory] = useState<'All' | BlogCategory>('All');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  const featuredHero = BLOG_ARTICLES[0];
  const featuredStories = useMemo(
    () => BLOG_ARTICLES.filter((a) => a.featured),
    []
  );

  const filteredArticles = useMemo(() => {
    if (activeCategory === 'All') return BLOG_ARTICLES;
    return BLOG_ARTICLES.filter((a) => a.category === activeCategory);
  }, [activeCategory]);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) return;
    setNewsletterSaved(true);
    setNewsletterEmail('');
  };

  return (
    <main className="w-full bg-white text-[#1A1417] pt-24 md:pt-28 pb-24">
      {/* Masthead */}
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 pb-12 border-b border-[var(--brand-surface-tint)]/65">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[11px] font-sans-luxury tracking-[0.2em] uppercase text-[#8A8185] mb-5"
        >
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-brand transition-colors cursor-pointer"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#1A1417]">Journal</span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-sans-luxury text-[11px] tracking-[0.26em] uppercase text-[#7A7175] mb-3">
              Titanium & Co. · The Editorial Journal
            </p>
            <h1 className="font-editorial font-normal text-[44px] sm:text-[56px] md:text-[64px] leading-[1.02] tracking-[0.02em] text-[#1A1417]">
              Notes on Metallurgy & Permanence.
            </h1>
          </div>
          <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#6E656A] max-w-[40ch]">
            Essays from our SoHo bench exploring Grade-5 aerospace titanium, diamond setting, architectural ring proportions, and lifetime care.
          </p>
        </div>
      </section>

      {/* Featured Article Hero */}
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-14 border-b border-[var(--brand-surface-tint)]/65">
        <div
          onClick={() => navigate(`/blog/${featuredHero.slug}`)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate(`/blog/${featuredHero.slug}`);
            }
          }}
          className="group grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center cursor-pointer"
        >
          <div className="lg:col-span-7 overflow-hidden bg-[var(--brand-surface-tint)]/18 aspect-[16/10]">
            <img
              src={featuredHero.coverImage}
              alt={featuredHero.coverAlt}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-103"
            />
          </div>

          <div className="lg:col-span-5">
            <p className="font-sans-luxury text-[11px] tracking-[0.22em] uppercase text-brand">
              Featured Essay · {featuredHero.category}
            </p>
            <h2 className="font-editorial font-normal text-[34px] md:text-[42px] leading-[1.1] text-[#1A1417] group-hover:text-brand transition-colors mt-3.5">
              {featuredHero.title}
            </h2>
            <p className="font-sans-luxury font-light text-[14px] leading-[1.75] text-[#5C5357] mt-4">
              {featuredHero.subtitle}
            </p>
            <p className="font-sans-luxury text-[11px] tracking-[0.16em] uppercase text-[#8A8185] mt-6">
              {featuredHero.publishedDate} · {featuredHero.readTime} · By {featuredHero.author}
            </p>
            <span className="inline-flex items-center gap-2.5 mt-7 font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase text-brand group-hover:text-[#1A1417] transition-colors">
              <span>Read Essay</span>
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Category Browsing & Latest Articles Grid */}
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-14">
        <div className="flex flex-col gap-5 pb-2">
          <h2 className="font-editorial text-[32px] text-[#1A1417]">Latest Articles</h2>

          <div
            role="tablist"
            aria-label="Filter journal by topic"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(['All', ...BLOG_CATEGORIES] as const).map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[38px] px-3.5 text-[10px] font-sans-luxury tracking-[0.2em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-brand text-white'
                      : 'text-[#5C5357] hover:text-[#1A1417] hover:bg-[var(--brand-surface-tint)]/18'
                  }`}
                >
                  {cat === 'All' ? 'All Stories' : cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14 pt-10">
          {filteredArticles.map((article) => (
            <article
              key={article.slug}
              onClick={() => navigate(`/blog/${article.slug}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/blog/${article.slug}`);
                }
              }}
              className="group flex flex-col cursor-pointer"
            >
              <div className="w-full aspect-[16/10] bg-[var(--brand-surface-tint)]/18 overflow-hidden">
                <img
                  src={article.coverImage}
                  alt={article.coverAlt}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>

              <p className="font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#8A8185] mt-5">
                {article.category} · {article.readTime}
              </p>

              <h3 className="font-editorial font-normal text-[26px] leading-[1.18] text-[#1A1417] group-hover:text-brand transition-colors mt-2">
                {article.title}
              </h3>

              <p className="font-sans-luxury font-light text-[13px] leading-[1.7] text-[#5C5357] mt-3 line-clamp-3">
                {article.subtitle}
              </p>

              <div className="mt-4 pt-1 flex items-center justify-between text-[11px] font-sans-luxury">
                <span className="text-[#8A8185] font-light">{article.publishedDate}</span>
                <span className="text-brand font-medium tracking-[0.2em] uppercase group-hover:translate-x-0.5 transition-transform">
                  Read →
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Featured Stories Strip & Bench Newsletter */}
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-12 border-t border-[var(--brand-surface-tint)]/65">
          {/* Featured Stories Index */}
          <div className="lg:col-span-7">
            <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-[#8A8185] mb-5">
              Essential Bench Guides
            </p>
            <div className="divide-y divide-[var(--brand-surface-tint)]/65 border-t border-b border-[var(--brand-surface-tint)]/65">
              {featuredStories.map((story, idx) => (
                <button
                  key={story.slug}
                  type="button"
                  onClick={() => navigate(`/blog/${story.slug}`)}
                  className="group w-full py-5 flex items-baseline justify-between gap-6 text-left cursor-pointer"
                >
                  <div className="flex items-baseline gap-5 min-w-0">
                    <span className="font-sans-luxury tabular-nums text-[11px] tracking-[0.22em] text-[#9A9095]">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-editorial text-[24px] text-[#1A1417] group-hover:text-brand transition-colors leading-snug">
                        {story.title}
                      </p>
                      <p className="font-sans-luxury text-[11px] tracking-[0.16em] uppercase text-[#8A8185] mt-1">
                        {story.category} · {story.readTime}
                      </p>
                    </div>
                  </div>
                  <span className="text-brand shrink-0 transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Monthly Bench Letter Signup */}
          <div className="lg:col-span-5 bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-surface-tint)]/70 p-8 md:p-10 flex flex-col justify-between">
            <div>
              <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
                The Bench Letter
              </p>
              <h3 className="font-editorial text-[32px] leading-tight text-[#1A1417] mt-3">
                Metallurgy essays & quiet studio releases.
              </h3>
              <p className="font-sans-luxury font-light text-[13px] leading-[1.7] text-[#6E656A] mt-3">
                Sent once a month from 48 Mercer Street—never automated promotions, only craft notes and new Grade-5 editions.
              </p>
            </div>

            {newsletterSaved ? (
              <p className="mt-8 py-4 border-t border-[var(--brand-surface-tint)]/65 font-sans-luxury text-[12px] text-brand">
                Thank you. You are on the list for the next SoHo Bench Letter.
              </p>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-8 space-y-3">
                <label htmlFor="journal-newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="journal-newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full min-h-[46px] px-4 bg-white border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  className="w-full min-h-[46px] bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                >
                  Subscribe to the Journal
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};
