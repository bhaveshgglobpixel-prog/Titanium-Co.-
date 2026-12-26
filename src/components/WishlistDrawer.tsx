import React, { useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { COLLECTION_PIECES } from '../data/collection';

export const WishlistDrawer: React.FC = () => {
  const {
    wishlistIds,
    wishlistOpen,
    setWishlistOpen,
    toggleWishlist,
    addToCart,
    setCartOpen,
    navigate,
  } = useStore();

  useEffect(() => {
    if (!wishlistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWishlistOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wishlistOpen, setWishlistOpen]);

  if (!wishlistOpen) return null;

  const savedPieces = COLLECTION_PIECES.filter((piece) => wishlistIds.includes(piece.id));

  const handleClose = () => setWishlistOpen(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Wishlist"
      className="fixed inset-0 z-50 flex justify-end bg-brand/55 transition-opacity"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-[468px] h-full bg-[var(--card-bg)] text-[#1A1417] border-l border-[var(--brand-surface-tint)]/70 flex flex-col justify-between overflow-y-auto px-7 md:px-9 py-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-5 border-b border-[var(--brand-surface-tint)]/65">
            <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.26em] uppercase text-brand">
              Wishlist ({savedPieces.length})
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close wishlist"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.24em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
            >
              Close
            </button>
          </div>

          {savedPieces.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 mx-auto mb-5 flex items-center justify-center text-[#9A9095]">
                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20.5s-7.5-4.7-9.5-9.2C1.2 8.2 3.2 5 6.5 5c1.9 0 3.5 1 4.5 2.4C12 6 13.6 5 15.5 5c3.3 0 5.3 3.2 4 6.3-2 4.5-7.5 9.2-7.5 9.2z" />
                </svg>
              </div>
              <p className="font-editorial text-[28px] text-[#1A1417]">
                Your wishlist is empty.
              </p>
              <p className="font-sans-luxury font-light text-[13px] leading-relaxed text-[#6E656A] mt-2 max-w-[30ch] mx-auto">
                Tap the heart icon on any Grade-5 titanium piece to save it here for later.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate('/shop');
                }}
                className="mt-8 min-h-[46px] px-7 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--brand-surface-tint)]/65 mt-2">
              {savedPieces.map((piece) => (
                <li key={piece.id} className="py-5 flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      navigate(`/product/${piece.id}`);
                    }}
                    className="w-20 h-24 bg-[var(--brand-photo-bg)] border border-[var(--brand-surface-tint)]/55 p-2 shrink-0 flex items-center justify-center cursor-pointer hover:border-brand transition-colors"
                  >
                    <img
                      src={piece.image}
                      alt={piece.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          navigate(`/product/${piece.id}`);
                        }}
                        className="font-editorial text-[20px] text-[#1A1417] truncate hover:text-brand transition-colors cursor-pointer text-left"
                      >
                        {piece.name}
                      </button>
                      <span className="font-sans-luxury tabular-nums text-[13px] text-[#1A1417] whitespace-nowrap">
                        {piece.priceFormatted}
                      </span>
                    </div>

                    <p className="font-sans-luxury font-light text-[11px] text-[#7A7175] mt-1 truncate">
                      {piece.category} · {piece.material}
                    </p>

                    <div className="mt-3.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(piece, {
                            size: piece.sizes[0],
                            finishId: piece.availableFinishes[0] || 'natural',
                          });
                          handleClose();
                          setCartOpen(true);
                        }}
                        className="min-h-[34px] px-4 bg-brand text-white font-sans-luxury text-[10px] font-medium tracking-[0.2em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                      >
                        Add to Cart
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(piece.id)}
                        className="font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#8A8185] hover:text-brand transition-colors cursor-pointer py-1"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {savedPieces.length > 0 && (
          <div className="pt-6 mt-6 border-t border-[var(--brand-surface-tint)]/65 space-y-3">
            <button
              type="button"
              onClick={() => {
                handleClose();
                navigate('/shop');
              }}
              className="w-full min-h-[46px] px-6 py-3 border border-[var(--brand-surface-tint)] text-[#1A1417] font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:border-brand hover:text-brand transition-colors cursor-pointer"
            >
              Continue Exploring
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
