import React from 'react';
import { BLOG_ARTICLES, getArticleBySlug } from '../data/blog';
import { useStore } from '../context/StoreContext';

interface BlogArticlePageProps {
  slug: string;
}

export const BlogArticlePage: React.FC<BlogArticlePageProps> = ({ slug }) => {
  const { navigate } = useStore();
  const article = getArticleBySlug(slug) ?? BLOG_ARTICLES[0];

  const curatedRelated = article.relatedSlugs
    .map((s) => getArticleBySlug(s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .filter((a) => a.slug !== article.slug);

  const suggestedArticles =
    curatedRelated.length > 0
      ? curatedRelated
      : BLOG_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <main className="w-full bg-white text-[#1A1417] pt-24 md:pt-28 pb-24">
      <div className="w-full max-w-[1380px] mx-auto px-6 md:px-12">
        {/* Back to Blog + Breadcrumb */}
        <div className="flex items-center justify-between gap-4 pb-7 border-b border-[var(--brand-surface-tint)]/65">
          <button
            type="button"
            onClick={() => navigate('/blog')}
            className="inline-flex items-center gap-2 font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Journal</span>
          </button>

          <span className="font-sans-luxury text-[11px] tracking-[0.18em] uppercase text-[#8A8185]">
            {article.category} · {article.readTime}
          </span>
        </div>

        {/* Two-Column Magazine Spread: Left Suggested Blogs Sidebar + Right Full Article */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 pt-10 md:pt-12 items-start">
          {/* Left Sticky Sidebar — Suggested Reading */}
          {suggestedArticles.length > 0 && (
            <aside
              aria-label="Suggested Journal Articles"
              className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-28 lg:pr-6 lg:border-r lg:border-[var(--brand-surface-tint)]/65 order-2 lg:order-1"
            >
              <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-[var(--brand-surface-tint)]/65">
                <h2 className="font-editorial text-[24px] leading-none text-[#1A1417]">
                  Suggested Stories
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/blog')}
                  className="font-sans-luxury text-[10px] font-medium tracking-[0.2em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer whitespace-nowrap"
                >
                  All →
                </button>
              </div>

              <div className="divide-y divide-[var(--brand-surface-tint)]/65">
                {suggestedArticles.map((rel) => (
                  <button
                    key={rel.slug}
                    type="button"
                    onClick={() => navigate(`/blog/${rel.slug}`)}
                    className="group w-full py-5 first:pt-5 last:pb-2 text-left cursor-pointer block"
                  >
                    <div className="w-full aspect-[16/10] bg-[var(--brand-surface-tint)]/18 overflow-hidden">
                      <img
                        src={rel.coverImage}
                        alt={rel.coverAlt}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    </div>
                    <p className="font-sans-luxury text-[9.5px] tracking-[0.2em] uppercase text-[#8A8185] mt-3">
                      {rel.category} · {rel.readTime}
                    </p>
                    <h3 className="font-editorial text-[20px] leading-snug text-[#1A1417] group-hover:text-brand transition-colors mt-1">
                      {rel.title}
                    </h3>
                    <p className="font-sans-luxury font-light text-[12px] leading-[1.6] text-[#6E656A] mt-1.5 line-clamp-2">
                      {rel.subtitle}
                    </p>
                  </button>
                ))}
              </div>
            </aside>
          )}

          {/* Right Primary Column — Full Article Preview */}
          <article className="lg:col-span-8 xl:col-span-9 order-1 lg:order-2 min-w-0">
            {/* Article Header */}
            <header className="max-w-[74ch] pb-9">
              <p className="font-sans-luxury text-[11px] tracking-[0.24em] uppercase text-brand">
                {article.category}
              </p>
              <h1
                className="font-editorial font-normal text-[36px] sm:text-[46px] md:text-[54px] leading-[1.06] text-[#1A1417] mt-3.5"
                style={{ textWrap: 'balance' }}
              >
                {article.title}
              </h1>
              <p className="font-sans-luxury font-light text-[16px] leading-[1.7] text-[#5C5357] mt-4 max-w-[62ch]">
                {article.subtitle}
              </p>
              <p className="font-sans-luxury text-[11px] tracking-[0.18em] uppercase text-[#8A8185] mt-6">
                By {article.author}, {article.authorRole} · {article.publishedDate}
              </p>
            </header>

            {/* Full-Width Editorial Cover Image */}
            <figure className="w-full aspect-[16/9] max-h-[540px] bg-[var(--brand-surface-tint)]/18 overflow-hidden mb-12">
              <img
                src={article.coverImage}
                alt={article.coverAlt}
                className="w-full h-full object-cover"
              />
            </figure>

            {/* Structured Long-Form Editorial Body */}
            <div className="max-w-[68ch] space-y-10">
              {article.sections.map((section, idx) => (
                <section key={idx} className="space-y-5">
                  {section.heading && (
                    <h2 className="font-editorial font-normal text-[30px] md:text-[34px] leading-[1.18] text-[#1A1417] pt-3">
                      {section.heading}
                    </h2>
                  )}

                  {section.paragraphs.map((p, pIdx) => (
                    <p
                      key={pIdx}
                      className="font-sans-luxury font-light text-[15.5px] leading-[1.85] text-[#2F282B]"
                    >
                      {p}
                    </p>
                  ))}

                  {/* Subtle Hairline Top/Bottom Editorial Pull Quote */}
                  {section.pullQuote && (
                    <blockquote className="my-8 py-7 border-t border-b border-[var(--brand-surface-tint)]/80 text-center">
                      <p className="font-editorial italic text-[26px] md:text-[30px] leading-[1.35] text-brand">
                        “{section.pullQuote}”
                      </p>
                    </blockquote>
                  )}

                  {/* Metallurgy Specification Table */}
                  {section.comparisonTable && (
                    <div className="my-8 overflow-x-auto border border-[var(--brand-surface-tint)]/65">
                      <table className="w-full text-left border-collapse font-sans-luxury text-[13px]">
                        <thead>
                          <tr className="bg-[var(--brand-surface-tint)]/25 border-b border-[var(--brand-surface-tint)]/70">
                            {section.comparisonTable.headers.map((header) => (
                              <th
                                key={header}
                                className="py-3.5 px-4 text-[10px] font-medium tracking-[0.2em] uppercase text-brand whitespace-nowrap"
                              >
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--brand-surface-tint)]/65">
                          {section.comparisonTable.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-3.5 px-4 ${
                                    cIdx === 0
                                      ? 'font-medium text-[#1A1417] whitespace-nowrap'
                                      : 'font-light text-[#4C4448]'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Inline Studio Photograph */}
                  {section.inlineImage && (
                    <figure className="my-9">
                      <div className="w-full aspect-[16/10] bg-[var(--brand-surface-tint)]/18 overflow-hidden">
                        <img
                          src={section.inlineImage.src}
                          alt={section.inlineImage.alt}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <figcaption className="font-sans-luxury font-light text-[12px] text-[#7A7175] mt-3 text-center">
                        {section.inlineImage.caption}
                      </figcaption>
                    </figure>
                  )}
                </section>
              ))}

              {/* Quiet Collection Bridge */}
              <div className="mt-14 pt-8 border-t border-[var(--brand-surface-tint)]/65 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="font-editorial text-[24px] text-[#1A1417]">
                  Experience Grade-5 titanium in our complete collection.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="min-h-[44px] px-6 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer shrink-0"
                >
                  Shop All Pieces →
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </main>
  );
};
