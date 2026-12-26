import React, { useEffect, useState } from 'react';
import { useStore, ClientOrder } from '../context/StoreContext';
import { getTitaniumFinish } from '../data/titaniumFinishes';

export const CartDrawer: React.FC = () => {
  const {
    cartItems,
    cartOpen,
    setCartOpen,
    totalCartCount,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
    navigate,
    user,
    setAccountOpen,
  } = useStore();

  const [confirmedOrder, setConfirmedOrder] = useState<ClientOrder | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'shipping'>('cart');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (cartOpen && user) {
      setRecipientName((prev) => prev || user.name);
      setRecipientEmail((prev) => prev || user.email);
    }
  }, [cartOpen, user]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCartOpen(false);
        setCheckoutStep('cart');
        setConfirmedOrder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const handleClose = () => {
    setCartOpen(false);
    setCheckoutStep('cart');
    setConfirmedOrder(null);
    setFormError(null);
  };

  const handleCompleteOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (recipientName.trim().length < 2) {
      setFormError('Please enter the recipient full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())) {
      setFormError('Please enter a valid email address for order confirmation.');
      return;
    }
    const phoneDigits = recipientPhone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      setFormError('Please enter a valid phone number for delivery coordination.');
      return;
    }
    if (shippingAddress.trim().length < 6) {
      setFormError('Please enter a delivery street address and city.');
      return;
    }
    setFormError(null);
    const created = placeOrder({
      name: recipientName.trim(),
      email: recipientEmail.trim(),
      phone: recipientPhone.trim(),
      address: shippingAddress.trim(),
    });
    setConfirmedOrder(created);
    setCheckoutStep('cart');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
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
            <div className="flex items-center gap-3">
              <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.26em] uppercase text-brand">
                Shopping Cart ({totalCartCount})
              </span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close shopping cart"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.24em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Order Confirmation View */}
          {confirmedOrder ? (
            <div className="py-10">
              <p className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.24em] uppercase text-brand">
                Order #{confirmedOrder.orderId} Confirmed
              </p>
              <h3 className="font-editorial text-[32px] text-[#1A1417] leading-tight mt-3">
                Preparing insured dispatch from SoHo.
              </h3>
              <p className="font-sans-luxury font-light text-[13px] leading-[1.7] text-[#5C5357] mt-4">
                Your pieces are queued for final 10× loupe inspection and will depart via complimentary insured FedEx Priority Overnight.
              </p>

              <div className="mt-6 pt-5 border-t border-[var(--brand-surface-tint)]/65 space-y-2.5 text-[12px] font-sans-luxury">
                <div className="flex justify-between">
                  <span className="text-[#8A8185] uppercase tracking-[0.18em] text-[10px]">
                    Order Date
                  </span>
                  <span className="text-[#1A1417]">{confirmedOrder.dateIso}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8A8185] uppercase tracking-[0.18em] text-[10px]">
                    Total Charged
                  </span>
                  <span className="text-[#1A1417] tabular-nums font-medium">
                    ${confirmedOrder.subtotal.toLocaleString()} USD
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8A8185] uppercase tracking-[0.18em] text-[10px]">
                    Status
                  </span>
                  <span className="text-brand">{confirmedOrder.status}</span>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    setAccountOpen(true);
                  }}
                  className="w-full min-h-[46px] bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                >
                  View in Client Account
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full min-h-[44px] border border-[var(--brand-surface-tint)] text-[#1A1417] font-sans-luxury text-[11px] tracking-[0.22em] uppercase hover:border-brand transition-colors cursor-pointer"
                >
                  Continue Exploring
                </button>
              </div>
            </div>
          ) : cartItems.length === 0 ? (
            /* Empty Cart State */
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
                  <path d="M6 6h15l-1.5 9h-12z" />
                  <path d="M6 6L5 3H2" />
                  <circle cx="9.5" cy="20" r="1.25" />
                  <circle cx="17.5" cy="20" r="1.25" />
                </svg>
              </div>
              <p className="font-editorial text-[28px] text-[#1A1417]">
                Your cart is empty.
              </p>
              <p className="font-sans-luxury font-light text-[13px] leading-relaxed text-[#6E656A] mt-2 max-w-[30ch] mx-auto">
                Explore our Grade-5 aerospace titanium rings, cuffs, hoops, and pendants.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate('/shop');
                }}
                className="mt-8 min-h-[46px] px-7 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Shop All Pieces
              </button>
            </div>
          ) : checkoutStep === 'shipping' ? (
            /* Express Atelier Checkout Details */
            <form onSubmit={handleCompleteOrder} className="pt-6 space-y-5">
              <div className="flex items-center justify-between">
                <p className="font-editorial text-[24px] text-[#1A1417]">
                  Insured Delivery Details
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutStep('cart');
                    setFormError(null);
                  }}
                  className="font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175] hover:text-brand cursor-pointer"
                >
                  ← Back to Cart
                </button>
              </div>

              <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] leading-relaxed">
                Complimentary FedEx Priority Overnight from 48 Mercer Street, New York. Signature required on delivery.
              </p>

              {formError && (
                <p
                  role="alert"
                  className="text-[12px] font-sans-luxury text-[var(--brand-accent)] bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-accent)]/40 px-3.5 py-2.5"
                >
                  {formError}
                </p>
              )}

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Claire Laurent"
                    className="w-full min-h-[44px] px-3.5 border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="claire@example.com"
                    className="w-full min-h-[44px] px-3.5 border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175] mb-1.5"
                  >
                    Phone Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+1 (212) 555-0194"
                    className="w-full min-h-[44px] px-3.5 border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175] mb-1.5"
                  >
                    Delivery Address
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="142 Greene St, Apt 4B, New York, NY 10012"
                    className="w-full min-h-[44px] px-3.5 border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--brand-surface-tint)]/65 flex items-baseline justify-between">
                <span className="font-sans-luxury text-[11px] uppercase tracking-[0.2em] text-[#5C5357]">
                  Total ({totalCartCount} {totalCartCount === 1 ? 'piece' : 'pieces'})
                </span>
                <span className="font-editorial tabular-nums text-[26px] text-[#1A1417]">
                  ${cartSubtotal.toLocaleString()}
                </span>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Confirm Atelier Order · ${cartSubtotal.toLocaleString()}
              </button>
              <p className="font-sans-luxury font-light text-[11px] text-[#8A8185] text-center">
                Orders placed here are saved in your local browser session until live payment processing is connected.
              </p>
            </form>
          ) : (
            /* Cart Items List */
            <ul className="divide-y divide-[var(--brand-surface-tint)]/65 mt-2">
              {cartItems.map((item) => {
                const finish = getTitaniumFinish(item.finishId);
                return (
                  <li
                    key={`${item.piece.id}-${item.size}-${item.finishId}`}
                    className="py-5 flex items-start gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        navigate(`/product/${item.piece.id}`);
                      }}
                      className="w-20 h-24 bg-[var(--brand-surface-tint)]/16 border border-[var(--brand-surface-tint)]/50 p-2 shrink-0 flex items-center justify-center cursor-pointer hover:border-[var(--brand-surface-tint)] transition-colors"
                    >
                      <img
                        src={item.piece.image}
                        alt={item.piece.name}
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
                            navigate(`/product/${item.piece.id}`);
                          }}
                          className="font-editorial text-[20px] text-[#1A1417] truncate hover:text-brand transition-colors cursor-pointer text-left"
                        >
                          {item.piece.name}
                        </button>
                        <span className="font-sans-luxury tabular-nums text-[13px] text-[#1A1417] whitespace-nowrap">
                          ${(item.piece.price * item.quantity).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                          style={{ background: finish.swatchGradient }}
                        />
                        <p className="font-sans-luxury font-light text-[11px] text-[#7A7175] truncate">
                          {finish.name} · Size {item.size}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center border border-[var(--brand-surface-tint)]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.piece.id, item.size, item.finishId, -1)
                            }
                            aria-label={`Decrease quantity of ${item.piece.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#1A1417] hover:bg-[var(--brand-surface-tint)]/18 cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-8 text-center font-sans-luxury tabular-nums text-[12px]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.piece.id, item.size, item.finishId, 1)
                            }
                            aria-label={`Increase quantity of ${item.piece.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#1A1417] hover:bg-[var(--brand-surface-tint)]/18 cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(item.piece.id, item.size, item.finishId)
                          }
                          className="font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#8A8185] hover:text-brand transition-colors cursor-pointer py-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Sticky Subtotal & Checkout Action */}
        {cartItems.length > 0 && !confirmedOrder && checkoutStep === 'cart' && (
          <div className="pt-6 mt-6 border-t border-[var(--brand-surface-tint)]/65 space-y-4">
            <div className="space-y-2 text-[13px] font-sans-luxury">
              <div className="flex justify-between text-[#6E656A] font-light">
                <span>Insured Overnight US Delivery</span>
                <span className="text-brand">Complimentary</span>
              </div>
              <div className="flex justify-between text-[#6E656A] font-light">
                <span>1-Year Complimentary Resizing</span>
                <span className="text-[#1A1417]">Included</span>
              </div>
              <div className="flex justify-between items-baseline text-[#1A1417] pt-2.5 border-t border-[var(--brand-surface-tint)]/65">
                <span className="uppercase tracking-[0.2em] text-[11px] font-medium">
                  Subtotal (USD)
                </span>
                <span className="font-editorial tabular-nums text-[26px]">
                  ${cartSubtotal.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCheckoutStep('shipping')}
              className="w-full min-h-[48px] px-6 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
            >
              Proceed to Checkout · ${cartSubtotal.toLocaleString()}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
