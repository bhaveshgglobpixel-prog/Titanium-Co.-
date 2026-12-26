import React, { useEffect, useRef, useState } from 'react';
import { STORY_CHAPTERS } from '../data/chapters';
import { useStore } from '../context/StoreContext';
import { COLLECTION_PIECES } from '../data/collection';
import { PRODUCT_MODEL_IMAGES } from '../data/productModelImages';

interface MinimalHeaderProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onJumpToProgress: (progress: number) => void;
  onJumpToCollection?: () => void;
  onJumpToSection?: (sectionId: string) => void;
  onOpenInquiry?: (mode: 'custom' | 'visit') => void;
  activeChapterId: string;
  activeSectionId?: string;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  surfaceTheme?: 'dark' | 'light';
}

const OFFICIAL_LOGO_SRC = '/assets/aistudio/Titanium_logo_0e50f1ed.png';

const PRIMARY_NAV_ITEMS = [
  { id: 'collection', label: 'Collection' },
  { id: 'shop-all', label: 'Shop All' },
  { id: 'atelier-bench', label: 'The Bench' },
  { id: 'blog', label: 'Blog' },
  { id: 'care', label: 'Care' },
] as const;

const MEGA_MENU_CATEGORIES = [
  { label: 'All Pieces', query: '', meta: '08 editions' },
  { label: 'Rings', query: '?category=Rings', meta: '03' },
  { label: 'Bracelets', query: '?category=Bracelets', meta: '03' },
  { label: 'Earrings', query: '?category=Earrings', meta: '01' },
  { label: 'Necklaces', query: '?category=Necklaces', meta: '01' },
  { label: 'Signature Collection', query: '?collection=Signature+Collection', meta: 'Edit' },
  { label: "Women's Collection", query: "?for=Women's+Collection", meta: 'Edit' },
  { label: "Men's Collection", query: "?for=Men's+Collection", meta: 'Edit' },
];

const POPULAR_COLLECTIONS = [
  {
    title: 'Signature Collection',
    subtitle: 'Orbis Signet · Garnet & Grade-5 Ti',
    query: '?collection=Signature+Collection',
    image: COLLECTION_PIECES[0].image,
    modelImage: PRODUCT_MODEL_IMAGES[COLLECTION_PIECES[0].id],
  },
  {
    title: 'Fine Stones',
    subtitle: 'Aster Stone · Ceylon Sapphire',
    query: '?collection=Fine+Stones',
    image: COLLECTION_PIECES[7].image,
    modelImage: PRODUCT_MODEL_IMAGES[COLLECTION_PIECES[7].id],
  },
  {
    title: 'Sculpted Metal',
    subtitle: 'Vera Cuff & Rhea Wave',
    query: '?collection=Sculpted+Metal',
    image: COLLECTION_PIECES[6].image,
    modelImage: PRODUCT_MODEL_IMAGES[COLLECTION_PIECES[6].id],
  },
];

export const MinimalHeader: React.FC<MinimalHeaderProps> = ({
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onJumpToProgress,
  onJumpToCollection,
  onJumpToSection,
  activeChapterId,
  activeSectionId = 'hero',
  reducedMotion,
  onToggleReducedMotion,
  surfaceTheme = 'dark',
}) => {
  const {
    route,
    navigate,
    totalCartCount,
    setCartOpen,
    wishlistIds,
    setWishlistOpen,
    user,
    setAccountOpen,
  } = useStore();

  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileShopExpanded, setMobileShopExpanded] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const isWhiteBar = true;
  void surfaceTheme;

  const openMegaMenu = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMegaOpen(true);
  };

  const scheduleCloseMegaMenu = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setMegaOpen(false);
    }, 170);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen && !megaOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMenu();
        setMegaOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, megaOpen, onCloseMenu]);

  const handleNavClick = (id: (typeof PRIMARY_NAV_ITEMS)[number]['id']) => {
    onCloseMenu();
    setMegaOpen(false);

    if (id === 'shop-all') {
      navigate('/shop');
      return;
    }
    if (id === 'blog') {
      navigate('/blog');
      return;
    }
    if (id === 'collection' && onJumpToCollection) {
      onJumpToCollection();
      return;
    }
    if (onJumpToSection) {
      onJumpToSection(id);
    }
  };

  const handleMegaLink = (query: string) => {
    setMegaOpen(false);
    onCloseMenu();
    navigate(`/shop${query}`);
  };

  const isNavItemActive = (id: (typeof PRIMARY_NAV_ITEMS)[number]['id']): boolean => {
    if (id === 'shop-all') {
      return route.page === 'shop' || route.page === 'product' || activeSectionId === 'all-products';
    }
    if (id === 'blog') {
      return route.page === 'blog' || route.page === 'blog-article';
    }
    return route.page === 'home' && activeSectionId === id;
  };

  const firstName = user?.name.split(' ')[0] ?? '';

  return (
    <>
      <header
        className="fixed top-0 left-0 right-0 z-40 h-16 md:h-[74px] transition-colors duration-300 bg-white border-b border-[var(--brand-surface-tint)]/70 text-brand"
      >
        <div className="w-full h-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4 lg:gap-5">
          {/* Zone 1 (Left): All Primary Navigation Items (Desktop) / Menu Trigger (Mobile & Tablet) */}
          <div className="flex items-center justify-self-start min-w-0">
            <button
              type="button"
              onClick={onToggleMenu}
              aria-expanded={menuOpen}
              aria-controls="editorial-chapter-menu"
              className={`lg:hidden group inline-flex items-center gap-2.5 min-h-[44px] pr-1 text-[11px] font-sans-luxury font-medium tracking-[0.22em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isWhiteBar
                  ? 'text-brand hover:text-[#1A1417] focus-visible:ring-brand'
                  : 'text-white/95 hover:text-white focus-visible:ring-white/75'
              }`}
            >
              <span className="flex flex-col items-start justify-center gap-[5px] w-5" aria-hidden="true">
                <span
                  className={`block h-px transition-all duration-300 ${
                    isWhiteBar ? 'bg-brand' : 'bg-white'
                  } ${menuOpen ? 'w-5 translate-y-[3px] rotate-45' : 'w-5'}`}
                />
                <span
                  className={`block h-px transition-all duration-300 ${
                    isWhiteBar ? 'bg-brand' : 'bg-white'
                  } ${menuOpen ? 'w-5 -translate-y-[3px] -rotate-45' : 'w-3.5 group-hover:w-5'}`}
                />
              </span>
              <span className="hidden sm:inline">{menuOpen ? 'CLOSE' : 'MENU'}</span>
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-3.5 xl:gap-5 2xl:gap-6"
            >
              {PRIMARY_NAV_ITEMS.map((item) => {
                const isActive = isNavItemActive(item.id);
                const isShopAll = item.id === 'shop-all';
                return (
                  <div
                    key={item.id}
                    onMouseEnter={isShopAll ? openMegaMenu : undefined}
                    onMouseLeave={isShopAll ? scheduleCloseMegaMenu : undefined}
                    className="relative flex items-center"
                  >
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      aria-expanded={isShopAll ? megaOpen : undefined}
                      aria-haspopup={isShopAll ? 'true' : undefined}
                      className={`group relative py-2 inline-flex items-center gap-1 font-sans-luxury text-[10px] xl:text-[10.5px] 2xl:text-[11px] font-normal tracking-[0.12em] xl:tracking-[0.16em] 2xl:tracking-[0.2em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 ${
                        isWhiteBar
                          ? isActive || (isShopAll && megaOpen)
                            ? 'text-brand font-medium focus-visible:ring-brand'
                            : 'text-[var(--brand-accent)]/78 hover:text-brand focus-visible:ring-brand'
                          : isActive || (isShopAll && megaOpen)
                            ? 'text-white font-medium focus-visible:ring-white/75'
                            : 'text-white/74 hover:text-white focus-visible:ring-white/75'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isShopAll && (
                        <svg
                          width="10"
                          height="10"
                          viewBox="0 0 12 12"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          aria-hidden="true"
                          className={`transition-transform duration-200 ${megaOpen ? 'rotate-180' : ''}`}
                        >
                          <path d="M2.5 4.5L6 8l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 right-0 bottom-0.5 h-px origin-left transition-transform duration-300 ease-out ${
                          isWhiteBar ? 'bg-brand' : 'bg-white'
                        } ${isActive || (isShopAll && megaOpen) ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                      />
                    </button>
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Zone 2 (Center): Original Titanium PNG Logo — unmodified design, proportions, and colors */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onCloseMenu();
              setMegaOpen(false);
              if (route.page !== 'home') {
                navigate('/');
              } else {
                onJumpToProgress(0);
              }
            }}
            aria-label="Titanium & Co. — Home"
            className={`justify-self-center inline-flex items-center justify-center shrink-0 py-1 focus-visible:outline-none focus-visible:ring-1 ${
              isWhiteBar ? 'focus-visible:ring-brand' : 'focus-visible:ring-white/75'
            }`}
          >
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="Titanium & Co."
              width={3432}
              height={627}
              referrerPolicy="no-referrer"
              className="brand-logo-foil h-[22px] sm:h-[27px] md:h-[30px] lg:h-[27px] xl:h-[35px] 2xl:h-[38px] w-auto object-contain select-none transition-[filter] duration-300"
            />
          </a>

          {/* Zone 3 (Right): Wishlist Heart Icon + E-Commerce Cart Icon + Log in Button */}
          <div className="flex items-center justify-self-end gap-1.5 sm:gap-2.5 md:gap-3.5 shrink-0">
            {/* Heart-Shaped Wishlist Icon Button (Desktop & Mobile) */}
            <button
              type="button"
              onClick={() => {
                onCloseMenu();
                setMegaOpen(false);
                setWishlistOpen(true);
              }}
              aria-label={`Open wishlist, ${wishlistIds.length} saved items`}
              className={`relative inline-flex items-center justify-center min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 ${
                isWhiteBar
                  ? 'text-brand hover:text-[#1A1417] focus-visible:ring-brand'
                  : 'text-white/90 hover:text-white focus-visible:ring-white/75'
              }`}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill={wishlistIds.length > 0 ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20.5s-7.5-4.7-9.5-9.2C1.2 8.2 3.2 5 6.5 5c1.9 0 3.5 1 4.5 2.4C12 6 13.6 5 15.5 5c3.3 0 5.3 3.2 4 6.3-2 4.5-7.5 9.2-7.5 9.2z" />
              </svg>
              {wishlistIds.length > 0 && (
                <span
                  data-count-badge="true"
                  className="absolute top-1 right-0.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center rounded-full font-sans-luxury tabular-nums text-[9px] font-medium leading-none bg-[var(--brand-accent)] text-[#FFFFFF]"
                  style={{ color: '#FFFFFF' }}
                >
                  {wishlistIds.length}
                </span>
              )}
            </button>

            {/* Crisp Outline Shopping Cart Icon Button (Desktop & Mobile) */}
            <button
              type="button"
              onClick={() => {
                onCloseMenu();
                setMegaOpen(false);
                setCartOpen(true);
              }}
              aria-label={`Open shopping cart, ${totalCartCount} items`}
              className={`relative inline-flex items-center justify-center min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 ${
                isWhiteBar
                  ? 'text-brand hover:text-[#1A1417] focus-visible:ring-brand'
                  : 'text-white/90 hover:text-white focus-visible:ring-white/75'
              }`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 6h15l-1.5 9h-12z" />
                <path d="M6 6L5 3H2" />
                <circle cx="9.5" cy="19.5" r="1.25" />
                <circle cx="17.5" cy="19.5" r="1.25" />
              </svg>
              {totalCartCount > 0 && (
                <span
                  data-count-badge="true"
                  className="absolute top-1 right-0.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center rounded-full font-sans-luxury tabular-nums text-[9px] font-medium leading-none bg-[var(--brand-accent)] text-[#FFFFFF]"
                  style={{ color: '#FFFFFF' }}
                >
                  {totalCartCount}
                </span>
              )}
            </button>

            {/* Desktop E-Commerce Log in / Account Button */}
            <button
              type="button"
              onClick={() => {
                onCloseMenu();
                setMegaOpen(false);
                setAccountOpen(true);
              }}
              className={`hidden lg:inline-flex group items-center gap-2.5 min-h-[40px] px-5 py-2 font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                isWhiteBar
                  ? 'bg-brand text-white hover:bg-brand-hover focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-white'
                  : 'bg-white text-brand hover:bg-[var(--brand-surface-tint)] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand'
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
              </svg>
              <span>{user ? firstName : 'Log in'}</span>
            </button>

            {/* Mobile Account Icon */}
            <button
              type="button"
              onClick={() => {
                onCloseMenu();
                setAccountOpen(true);
              }}
              aria-label={user ? `Account (${user.name})` : 'Log in'}
              className={`lg:hidden inline-flex items-center justify-center min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] transition-colors cursor-pointer ${
                isWhiteBar ? 'text-brand' : 'text-white/95'
              }`}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Hover Mega Menu for "Shop All" */}
      <div
        onMouseEnter={openMegaMenu}
        onMouseLeave={scheduleCloseMegaMenu}
        aria-hidden={!megaOpen}
        className={`hidden lg:block fixed top-[74px] left-0 right-0 z-[39] bg-white text-[#1A1417] border-b border-[var(--brand-surface-tint)]/75 shadow-[0_24px_60px_rgba(var(--brand-primary-rgb),0.14)] transition-all duration-300 ease-out ${
          megaOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <div className="w-full max-w-[1440px] mx-auto px-12 lg:px-16 py-10 grid grid-cols-12 gap-10">
          {/* Left Side — Categories */}
          <div className="col-span-4 border-r border-[var(--brand-surface-tint)]/65 pr-8">
            <p className="font-sans-luxury text-[10px] font-medium tracking-[0.26em] uppercase text-[#8A8185] mb-5">
              Shop by Category
            </p>
            <ul className="space-y-1">
              {MEGA_MENU_CATEGORIES.map((cat) => (
                <li key={cat.label}>
                  <button
                    type="button"
                    onClick={() => handleMegaLink(cat.query)}
                    className="group w-full flex items-center justify-between py-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="font-editorial text-[21px] text-[#1A1417] group-hover:text-brand transition-colors">
                      {cat.label}
                    </span>
                    <span className="font-sans-luxury tabular-nums text-[10px] tracking-[0.2em] uppercase text-[#9A9095] group-hover:text-brand group-hover:translate-x-0.5 transition-all">
                      {cat.meta} →
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Side — Popular Collections */}
          <div className="col-span-8 flex flex-col justify-between">
            <div className="flex items-baseline justify-between mb-5">
              <p className="font-sans-luxury text-[10px] font-medium tracking-[0.26em] uppercase text-[#8A8185]">
                Popular Collections
              </p>
              <button
                type="button"
                onClick={() => handleMegaLink('')}
                className="font-sans-luxury text-[10px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer"
              >
                Explore All 08 Pieces →
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {POPULAR_COLLECTIONS.map((col) => (
                <button
                  key={col.title}
                  type="button"
                  onClick={() => handleMegaLink(col.query)}
                  className="group text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand"
                >
                  <div className="relative w-full aspect-[4/3] bg-[var(--brand-surface-tint)]/16 border border-[var(--brand-surface-tint)]/50 overflow-hidden flex items-center justify-center p-6 transition-colors duration-300 group-hover:bg-[var(--brand-surface-tint)]/28 group-hover:border-[var(--brand-surface-tint)]">
                    <img
                      src={col.image}
                      alt={col.title}
                      referrerPolicy="no-referrer"
                      className="relative z-10 w-[76%] h-[76%] object-contain mix-blend-multiply transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 group-hover:opacity-0"
                    />
                    {col.modelImage && (
                      <img
                        src={col.modelImage}
                        alt={`Model wearing ${col.title}`}
                        referrerPolicy="no-referrer"
                        className="pointer-events-none absolute inset-0 z-10 w-full h-full object-cover object-center opacity-0 scale-[1.04] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:scale-100"
                      />
                    )}
                  </div>
                  <p className="font-editorial text-[20px] text-[#1A1417] group-hover:text-brand transition-colors mt-3">
                    {col.title}
                  </p>
                  <p className="font-sans-luxury font-light text-[11px] text-[#7A7175] mt-0.5">
                    {col.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Full-Screen Navigation & Chapter Overlay */}
      <div
        id="editorial-chapter-menu"
        data-brand-surface="primary"
        role="dialog"
        aria-modal="true"
        aria-label="Site Navigation and Story Chapters"
        className={`fixed inset-0 z-30 bg-brand-dark text-white overflow-y-auto transition-opacity duration-300 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="min-h-full w-full max-w-[1200px] mx-auto px-6 md:px-12 pt-24 pb-10 flex flex-col justify-between">
          <div>
            <p className="font-sans-luxury text-[11px] font-light tracking-[0.3em] uppercase text-white/50 mb-6">
              Titanium & Co. · Navigation
            </p>

            {/* Primary Sections with Expandable Shop All */}
            <nav aria-label="Mobile Primary Navigation" className="flex flex-col border-t border-white/12">
              {PRIMARY_NAV_ITEMS.map((item, idx) => {
                const isShopAll = item.id === 'shop-all';
                return (
                  <div key={item.id} className="border-b border-white/12">
                    <div className="flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        className="group flex-1 flex items-baseline gap-5 py-4.5 text-left cursor-pointer"
                      >
                        <span className="font-sans-luxury tabular-nums text-[11px] tracking-[0.24em] text-white/45">
                          0{idx + 1}
                        </span>
                        <span className="font-editorial font-light text-3xl tracking-[0.04em] text-white/90 group-hover:text-white">
                          {item.label}
                        </span>
                      </button>

                      {isShopAll ? (
                        <button
                          type="button"
                          onClick={() => setMobileShopExpanded((prev) => !prev)}
                          aria-expanded={mobileShopExpanded}
                          aria-label="Toggle Shop All categories"
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            className={`transition-transform duration-200 ${mobileShopExpanded ? 'rotate-180' : ''}`}
                          >
                            <path d="M3.5 6L8 10.5L12.5 6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          aria-label={`Open ${item.label}`}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-white/45 hover:text-white cursor-pointer"
                        >
                          →
                        </button>
                      )}
                    </div>

                    {isShopAll && mobileShopExpanded && (
                      <div className="pb-5 pl-10 grid grid-cols-2 gap-x-6 gap-y-2.5">
                        {MEGA_MENU_CATEGORIES.map((cat) => (
                          <button
                            key={cat.label}
                            type="button"
                            onClick={() => handleMegaLink(cat.query)}
                            className="text-left font-sans-luxury text-[12px] font-light tracking-[0.12em] text-white/75 hover:text-white py-1 cursor-pointer"
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Mobile Primary Account, Wishlist & Cart Actions */}
            <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  onCloseMenu();
                  setAccountOpen(true);
                }}
                className="w-full min-h-[48px] px-6 py-3 bg-white text-brand font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-[var(--brand-surface-tint)] transition-colors cursor-pointer"
              >
                {user ? `Account · ${firstName}` : 'Log in / Register'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenu();
                  setWishlistOpen(true);
                }}
                className="w-full min-h-[48px] px-6 py-3 border border-white/30 text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:border-white transition-colors cursor-pointer"
              >
                Wishlist ({wishlistIds.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenu();
                  setCartOpen(true);
                }}
                className="w-full min-h-[48px] px-6 py-3 border border-white/30 text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:border-white transition-colors cursor-pointer"
              >
                Shopping Cart ({totalCartCount})
              </button>
            </div>

            {/* Hero Chapters Index */}
            <div className="mt-10">
              <p className="font-sans-luxury text-[10px] font-light tracking-[0.28em] uppercase text-white/45 mb-4">
                The Art of Emergence — Opening Sequence
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-white/10">
                {STORY_CHAPTERS.map((chapter) => {
                  const isActive = activeChapterId === chapter.id;
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        if (route.page !== 'home') {
                          navigate('/');
                        }
                        onJumpToProgress(chapter.anchorProgress);
                      }}
                      className="flex items-baseline gap-4 py-3.5 border-b border-white/10 text-left cursor-pointer"
                    >
                      <span
                        className={`font-sans-luxury tabular-nums text-[10px] tracking-[0.22em] ${
                          isActive ? 'text-white' : 'text-white/45'
                        }`}
                      >
                        {chapter.index}
                      </span>
                      <span
                        className={`font-editorial text-xl ${
                          isActive ? 'text-white' : 'text-white/75'
                        }`}
                      >
                        {chapter.headline}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-8 text-[11px] font-sans-luxury font-light tracking-[0.18em] text-white/55">
            <span>48 Mercer Street, SoHo, New York</span>
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className="py-2 text-left text-white/75 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Motion Mode: {reducedMotion ? 'Static Editorial' : 'Cinematic 3D'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
