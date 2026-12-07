import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { CollectionPiece, getPieceById } from '../data/collection';

interface ChatAction {
  label: string;
  route: string;
}

interface ChatMessage {
  id: string;
  role: 'model' | 'user';
  text: string;
  recommendedPieceIds?: string[];
  suggestedFollowUps?: string[];
  action?: ChatAction | null;
  isError?: boolean;
  retryText?: string;
}

interface AtelierConciergeChatProps {
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
}

const STARTER_PROMPTS = [
  'Recommend a daily Grade-5 titanium ring',
  'Titanium vs. Platinum & 18K Gold',
  'Best luxury gift under $400',
  'US ring sizing & how to track my order',
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Welcome to Titanium & Co. I am your Master Jewelry Specialist—ask me for personalized piece recommendations, ring sizing, titanium vs. platinum comparisons, styling pairings, finish care, or U.S. order tracking.',
  suggestedFollowUps: STARTER_PROMPTS,
};

export const AtelierConciergeChat: React.FC<AtelierConciergeChatProps> = ({
  onOpenInquiry,
}) => {
  const {
    navigate,
    addToCart,
    setCartOpen,
    cartItems,
    orders,
    user,
    route,
  } = useStore();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const clientContext = useMemo(() => {
    const cartSummary =
      cartItems.length > 0
        ? cartItems
            .map(
              (item) =>
                `${item.piece.name} (${item.size}, qty ${item.quantity}, $${item.piece.price * item.quantity})`
            )
            .join('; ')
        : 'Empty';

    const ordersSummary =
      orders.length > 0
        ? orders
            .slice(0, 4)
            .map(
              (o) =>
                `${o.orderId} (${o.status}, $${o.subtotal}, ${o.items
                  .map((i) => i.name)
                  .join(', ')})`
            )
            .join('; ')
        : 'No placed orders yet in this browser session';

    const currentPath =
      route.page === 'product'
        ? `/product/${route.productId}`
        : route.page === 'blog-article'
          ? `/blog/${route.slug}`
          : route.page === 'home'
            ? '/'
            : `/${route.page}`;

    return {
      userName: user?.name,
      currentPath,
      cartSummary,
      ordersSummary,
    };
  }, [cartItems, orders, user, route]);

  const handleAction = (actionRoute: string) => {
    setOpen(false);
    if (actionRoute === 'visit') {
      onOpenInquiry('visit');
      return;
    }
    navigate(actionRoute);
  };

  const handleQuickAddToCart = (piece: CollectionPiece) => {
    addToCart(piece, { openDrawer: false });
    setRecentlyAddedId(piece.id);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === piece.id ? null : curr));
    }, 2200);
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-12)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          context: clientContext,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        recommendedPieceIds?: string[];
        suggestedFollowUps?: string[];
        action?: ChatAction | null;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'model',
            text:
              data.error ||
              'Unable to reach the AI Jewelry Specialist right now. Please try again.',
            isError: true,
            retryText: trimmed,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply as string,
          recommendedPieceIds: Array.isArray(data.recommendedPieceIds)
            ? data.recommendedPieceIds
            : [],
          suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
            ? data.suggestedFollowUps
            : [],
          action: data.action ?? null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: 'Network interruption while contacting our Jewelry AI Specialist. Please try again.',
          isError: true,
          retryText: trimmed,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleReset = () => {
    if (loading) return;
    setMessages([WELCOME_MESSAGE]);
    setInputValue('');
    inputRef.current?.focus();
  };

  const latestMessage = messages[messages.length - 1];
  const activeFollowUps =
    !loading &&
    latestMessage?.role === 'model' &&
    !latestMessage.isError &&
    latestMessage.suggestedFollowUps &&
    latestMessage.suggestedFollowUps.length > 0
      ? latestMessage.suggestedFollowUps
      : [];

  return (
    <div className="fixed bottom-5 right-5 md:bottom-7 md:right-7 z-40 flex flex-col items-end">
      {/* Live AI Jewelry Concierge Panel */}
      <div
        role="dialog"
        aria-label="Titanium & Co. AI Jewelry Specialist"
        aria-hidden={!open}
        className={`mb-3 w-[calc(100vw-2rem)] max-w-[424px] bg-white text-[#1A1417] border border-[#E2D9DD] shadow-[0_28px_72px_rgba(26,14,20,0.24)] flex flex-col overflow-hidden origin-bottom-right transition-all duration-300 ease-out ${
          open
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto max-h-[min(650px,calc(100vh-7rem))]'
            : 'opacity-0 scale-95 translate-y-2 pointer-events-none max-h-0 border-0'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-brand text-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="font-sans-luxury text-[9.5px] tracking-[0.26em] uppercase text-white/68">
              SoHo Flagship · AI Jewelry Specialist
            </p>
            <p className="font-editorial text-[21px] leading-tight mt-0.5">
              Titanium & Co. Concierge
            </p>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 1 && (
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="px-2.5 py-1.5 text-[9px] font-sans-luxury tracking-[0.2em] uppercase text-white/75 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
              >
                New
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Jewelry Concierge"
              className="w-9 h-9 inline-flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-h-[260px] bg-[#FCFBFC]">
          {messages.map((msg) => {
            const recommendedPieces = (msg.recommendedPieceIds ?? [])
              .map((id) => getPieceById(id))
              .filter((p): p is CollectionPiece => Boolean(p));

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[92%] px-3.5 py-3 text-[12.5px] font-sans-luxury leading-[1.68] whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-brand text-white font-light'
                      : msg.isError
                        ? 'bg-[#FDF4F6] border border-[#ECCFD5] text-[#7A1E2D] font-normal'
                        : 'bg-white border border-[#EAE4E7] text-[#2B2428] font-light'
                  }`}
                >
                  <p>{msg.text}</p>

                  {msg.isError && msg.retryText && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(msg.retryText!)}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase text-brand hover:underline cursor-pointer"
                    >
                      Try again →
                    </button>
                  )}

                  {msg.action && !msg.isError && (
                    <button
                      type="button"
                      onClick={() => handleAction(msg.action!.route)}
                      className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase text-brand hover:underline cursor-pointer"
                    >
                      {msg.action.label} →
                    </button>
                  )}
                </div>

                {/* Interactive Live Product Recommendation Cards */}
                {recommendedPieces.length > 0 && (
                  <div className="mt-2.5 w-full max-w-[92%] space-y-2">
                    {recommendedPieces.map((piece) => {
                      const justAdded = recentlyAddedId === piece.id;
                      return (
                        <div
                          key={piece.id}
                          className="flex items-center gap-3 p-2.5 bg-white border border-[#E7DFE3] hover:border-brand/45 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              navigate(`/product/${piece.id}`);
                            }}
                            className="w-14 h-14 bg-[#F7F3F5] shrink-0 flex items-center justify-center p-1.5 cursor-pointer"
                            aria-label={`View ${piece.name}`}
                          >
                            <img
                              src={piece.image}
                              alt={piece.name}
                              className="w-full h-full object-contain"
                            />
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpen(false);
                                  navigate(`/product/${piece.id}`);
                                }}
                                className="font-editorial text-[15px] text-[#1A1417] hover:text-brand truncate cursor-pointer text-left"
                              >
                                {piece.name}
                              </button>
                              <span className="font-sans-luxury text-[11.5px] font-medium text-[#1A1417] shrink-0">
                                {piece.priceFormatted}
                              </span>
                            </div>
                            <p className="font-sans-luxury text-[10.5px] text-[#746A6F] truncate mt-0.5">
                              {piece.category} · {piece.weight} · {piece.availability}
                            </p>
                            <div className="mt-2 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpen(false);
                                  navigate(`/product/${piece.id}`);
                                }}
                                className="px-2.5 py-1 border border-[#DDD4D8] text-[9px] font-sans-luxury tracking-[0.18em] uppercase text-[#433B3F] hover:border-brand hover:text-brand transition-colors cursor-pointer"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickAddToCart(piece)}
                                className={`px-2.5 py-1 text-[9px] font-sans-luxury tracking-[0.18em] uppercase transition-colors cursor-pointer ${
                                  justAdded
                                    ? 'bg-[#1D5C3A] text-white'
                                    : 'bg-brand text-white hover:bg-brand-hover'
                                }`}
                              >
                                {justAdded ? 'Added ✓' : '+ Add to Bag'}
                              </button>
                              {justAdded && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpen(false);
                                    setCartOpen(true);
                                  }}
                                  className="text-[9px] font-sans-luxury tracking-[0.16em] uppercase text-brand hover:underline cursor-pointer"
                                >
                                  Bag
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start">
              <div className="px-3.5 py-2.5 bg-white border border-[#EAE4E7] text-[#6E656A] font-sans-luxury text-[12px] font-light flex items-center gap-2">
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand/60 animate-pulse" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand/40 animate-pulse [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand/25 animate-pulse [animation-delay:300ms]" />
                </span>
                Consulting our SoHo jewelry bench…
              </div>
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Dynamic Follow-Up / Starter Suggestions */}
        {activeFollowUps.length > 0 && (
          <div className="px-5 py-3 border-t border-[#EFECEF] bg-white shrink-0">
            <p className="font-sans-luxury text-[9px] tracking-[0.24em] uppercase text-[#8A8185] mb-2">
              {messages.length <= 1 ? 'Ask Our Specialist' : 'Suggested Follow-Ups'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeFollowUps.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="px-2.5 py-1.5 border border-[#E4DCE0] text-[10px] font-sans-luxury tracking-[0.03em] text-[#4C4448] hover:border-brand hover:text-brand transition-colors cursor-pointer text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message Input */}
        <form
          onSubmit={handleSubmit}
          className="px-4 py-3 border-t border-[#EFECEF] bg-white flex items-center gap-2 shrink-0"
        >
          <label htmlFor="atelier-concierge-input" className="sr-only">
            Ask our AI Jewelry Specialist
          </label>
          <input
            ref={inputRef}
            id="atelier-concierge-input"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={loading}
            placeholder="Ask about rings, sizing, gifts, care, or orders…"
            className="flex-1 min-h-[38px] px-3 text-[12.5px] font-sans-luxury text-[#1A1417] placeholder:text-[#9A9095] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !inputValue.trim()}
            aria-label="Send message"
            className="min-w-[38px] min-h-[38px] px-3 bg-brand text-white hover:bg-brand-hover transition-colors inline-flex items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </form>
      </div>

      {/* Floating Concierge Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close AI Jewelry Concierge' : 'Open AI Jewelry Concierge'}
        className="group inline-flex items-center gap-2.5 h-[50px] px-4 md:px-5 bg-brand text-white border border-white/20 shadow-[0_12px_32px_rgba(26,14,20,0.32)] hover:bg-brand-hover transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
        >
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" />
          ) : (
            <path d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          )}
        </svg>
        <span className="hidden sm:inline font-sans-luxury text-[10px] font-medium tracking-[0.24em] uppercase whitespace-nowrap">
          {open ? 'Close' : 'Jewelry AI'}
        </span>
      </button>
    </div>
  );
};
