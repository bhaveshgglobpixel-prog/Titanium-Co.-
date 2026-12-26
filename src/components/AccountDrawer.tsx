import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { COLLECTION_PIECES } from '../data/collection';

export const AccountDrawer: React.FC = () => {
  const {
    user,
    accountOpen,
    setAccountOpen,
    login,
    register,
    logout,
    orders,
    wishlistIds,
    toggleWishlist,
    addToCart,
    setCartOpen,
    totalCartCount,
    navigate,
  } = useStore();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [dashboardTab, setDashboardTab] = useState<'orders' | 'wishlist'>('orders');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!accountOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [accountOpen, setAccountOpen]);

  if (!accountOpen) return null;

  const savedPieces = COLLECTION_PIECES.filter((p) => wishlistIds.includes(p.id));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (authTab === 'login') {
      const res = login(email, password);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Unable to sign in.');
      } else {
        setPassword('');
      }
    } else {
      const res = register(name, email, password);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Unable to create account.');
      } else {
        setPassword('');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={user ? 'Client Account' : 'Sign In or Register'}
      className="fixed inset-0 z-50 flex justify-end bg-brand/55"
      onClick={() => setAccountOpen(false)}
    >
      <div
        className="relative w-full max-w-[468px] h-full bg-white text-[#1A1417] border-l border-[var(--brand-surface-tint)]/70 flex flex-col justify-between overflow-y-auto px-7 md:px-9 py-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          {/* Top Bar */}
          <div className="flex items-center justify-between pb-5 border-b border-[var(--brand-surface-tint)]/65">
            <span className="font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase text-brand">
              {user ? 'Client Account' : 'Titanium & Co. Account'}
            </span>
            <button
              type="button"
              onClick={() => setAccountOpen(false)}
              aria-label="Close account drawer"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.24em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
            >
              Close
            </button>
          </div>

          {!user ? (
            /* Sign In / Create Account Forms */
            <div className="pt-7">
              <h2 className="font-editorial text-[34px] text-[#1A1417] leading-tight">
                {authTab === 'login' ? 'Welcome back.' : 'Create your account.'}
              </h2>
              <p className="font-sans-luxury font-light text-[13px] text-[#6E656A] mt-2 leading-relaxed">
                {authTab === 'login'
                  ? 'Access your saved pieces, sizing preferences, and SoHo dispatch history.'
                  : 'Register for faster checkout, saved wishlists, and lifetime care tracking.'}
              </p>

              {/* Auth Mode Tabs */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 border-b border-[var(--brand-surface-tint)]/70 mt-7"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'login'}
                  onClick={() => {
                    setAuthTab('login');
                    setErrorMsg(null);
                  }}
                  className={`py-3 text-[11px] font-sans-luxury tracking-[0.22em] uppercase border-b-2 transition-colors cursor-pointer ${
                    authTab === 'login'
                      ? 'border-brand text-brand font-medium'
                      : 'border-transparent text-[#8A8185] hover:text-[#1A1417]'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'register'}
                  onClick={() => {
                    setAuthTab('register');
                    setErrorMsg(null);
                  }}
                  className={`py-3 text-[11px] font-sans-luxury tracking-[0.22em] uppercase border-b-2 transition-colors cursor-pointer ${
                    authTab === 'register'
                      ? 'border-brand text-brand font-medium'
                      : 'border-transparent text-[#8A8185] hover:text-[#1A1417]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {errorMsg && (
                  <p
                    role="alert"
                    className="text-[12px] font-sans-luxury text-[var(--brand-accent)] bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-accent)]/40 px-3.5 py-2.5 leading-relaxed"
                  >
                    {errorMsg}
                  </p>
                )}

                {authTab === 'register' && (
                  <div>
                    <label
                      htmlFor="account-name"
                      className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="account-name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full min-h-[44px] px-3.5 border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="account-email"
                    className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="account-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full min-h-[44px] px-3.5 border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="account-password"
                      className="font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#7A7175]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="font-sans-luxury text-[10px] tracking-[0.18em] uppercase text-[#7A7175] hover:text-brand cursor-pointer"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <input
                    id="account-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authTab === 'register' ? 'Minimum 6 characters' : 'Enter password'}
                    className="w-full min-h-[44px] px-3.5 border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] mt-2 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                >
                  {authTab === 'login' ? 'Log In' : 'Create Account'}
                </button>
              </form>

              <p className="mt-6 pt-5 border-t border-[var(--brand-surface-tint)]/65 font-sans-luxury font-light text-[11px] leading-relaxed text-[#8A8185]">
                Your profile, wishlist, and order history persist securely in this browser. Connect an external authentication provider when launching multi-device client accounts.
              </p>
            </div>
          ) : (
            /* Signed-In Client Dashboard */
            <div className="pt-7">
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-[var(--brand-surface-tint)]/65">
                <div>
                  <p className="font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#8A8185]">
                    Member since {user.memberSince}
                  </p>
                  <h2 className="font-editorial text-[30px] text-[#1A1417] leading-tight mt-1">
                    {user.name}
                  </h2>
                  <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-0.5">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    setCartOpen(true);
                  }}
                  className="min-h-[38px] px-3.5 border border-[var(--brand-surface-tint)] text-[10px] font-sans-luxury tracking-[0.2em] uppercase text-[#1A1417] hover:border-brand transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cart ({totalCartCount})
                </button>
              </div>

              {/* Account Tabs */}
              <div className="grid grid-cols-2 border-b border-[var(--brand-surface-tint)]/70 mt-5">
                <button
                  type="button"
                  onClick={() => setDashboardTab('orders')}
                  className={`py-3 text-[11px] font-sans-luxury tracking-[0.2em] uppercase border-b-2 transition-colors cursor-pointer ${
                    dashboardTab === 'orders'
                      ? 'border-brand text-brand font-medium'
                      : 'border-transparent text-[#8A8185] hover:text-[#1A1417]'
                  }`}
                >
                  Orders ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardTab('wishlist')}
                  className={`py-3 text-[11px] font-sans-luxury tracking-[0.2em] uppercase border-b-2 transition-colors cursor-pointer ${
                    dashboardTab === 'wishlist'
                      ? 'border-brand text-brand font-medium'
                      : 'border-transparent text-[#8A8185] hover:text-[#1A1417]'
                  }`}
                >
                  Saved ({savedPieces.length})
                </button>
              </div>

              {dashboardTab === 'orders' ? (
                orders.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="font-editorial text-[24px] text-[#1A1417]">
                      No orders placed yet.
                    </p>
                    <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-2">
                      Completed orders appear here with overnight dispatch details.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate('/shop');
                      }}
                      className="mt-6 min-h-[42px] px-6 border border-brand text-brand font-sans-luxury text-[10px] tracking-[0.22em] uppercase hover:bg-brand hover:text-white transition-colors cursor-pointer"
                    >
                      Explore Collection
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--brand-surface-tint)]/65 mt-2">
                    {orders.map((order) => (
                      <li key={order.orderId} className="py-5 space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.2em] uppercase text-brand">
                            Order #{order.orderId}
                          </span>
                          <span className="font-sans-luxury tabular-nums text-[12px] text-[#1A1417]">
                            ${order.subtotal.toLocaleString()} USD
                          </span>
                        </div>
                        <p className="font-sans-luxury font-light text-[11px] text-[#7A7175]">
                          {order.dateIso} · {order.status}
                        </p>
                        <div className="space-y-1.5 pt-1">
                          {order.items.map((item, idx) => (
                            <p
                              key={`${order.orderId}-${idx}`}
                              className="font-sans-luxury text-[12px] text-[#3A3135]"
                            >
                              {item.quantity}× {item.name} ({item.finishName}, {item.size})
                            </p>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )
              ) : savedPieces.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="font-editorial text-[24px] text-[#1A1417]">
                    No saved pieces yet.
                  </p>
                  <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-2">
                    Save pieces while browsing Shop All to revisit your favourites anytime.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('/shop');
                    }}
                    className="mt-6 min-h-[42px] px-6 border border-brand text-brand font-sans-luxury text-[10px] tracking-[0.22em] uppercase hover:bg-brand hover:text-white transition-colors cursor-pointer"
                  >
                    Browse Shop All
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--brand-surface-tint)]/65 mt-2">
                  {savedPieces.map((piece) => (
                    <li key={piece.id} className="py-4 flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          navigate(`/product/${piece.id}`);
                        }}
                        className="w-16 h-20 bg-[var(--brand-surface-tint)]/16 border border-[var(--brand-surface-tint)]/50 p-2 shrink-0 flex items-center justify-center cursor-pointer"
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
                              setAccountOpen(false);
                              navigate(`/product/${piece.id}`);
                            }}
                            className="font-editorial text-[19px] text-[#1A1417] truncate hover:text-brand cursor-pointer text-left"
                          >
                            {piece.name}
                          </button>
                          <span className="font-sans-luxury tabular-nums text-[12px] text-[#1A1417]">
                            {piece.priceFormatted}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => addToCart(piece, { openDrawer: true })}
                            className="font-sans-luxury text-[10px] font-medium tracking-[0.2em] uppercase text-brand hover:underline cursor-pointer"
                          >
                            Add to Cart
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(piece.id)}
                            className="font-sans-luxury text-[10px] tracking-[0.18em] uppercase text-[#8A8185] hover:text-[#1A1417] cursor-pointer"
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
          )}
        </div>

        {user && (
          <div className="pt-6 mt-8 border-t border-[var(--brand-surface-tint)]/65">
            <button
              type="button"
              onClick={logout}
              className="w-full min-h-[44px] border border-[var(--brand-surface-tint)] text-[#5C5357] hover:border-brand hover:text-brand font-sans-luxury text-[11px] tracking-[0.24em] uppercase transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
