import React, { useEffect, useState } from 'react';

export type AtelierInquiryMode = 'custom' | 'visit';

interface AtelierInquiryDrawerProps {
  open: boolean;
  initialMode: AtelierInquiryMode;
  onClose: () => void;
}

const PIECE_TYPES = ['Solitaire Ring', 'Signet Ring', 'Band Pair', 'Pendant or Cuff'] as const;
const TITANIUM_FINISHES = [
  'Natural Mirror',
  'Brushed Satin',
  'Champagne Tint',
  'Obsidian Black',
] as const;
const VISIT_SLOTS = [
  'Thu · 11:00 AM',
  'Fri · 2:00 PM',
  'Sat · 11:30 AM',
  'Sat · 4:00 PM',
] as const;

/**
 * Interactive SoHo Atelier Commission & Studio Visit Slide-Over Drawer.
 * Provides a genuine working workflow for every "Start a custom piece",
 * "Book a visit", and "Schedule a complimentary check" button across the page.
 */
export const AtelierInquiryDrawer: React.FC<AtelierInquiryDrawerProps> = ({
  open,
  initialMode,
  onClose,
}) => {
  const [mode, setMode] = useState<AtelierInquiryMode>(initialMode);
  const [pieceType, setPieceType] = useState<string>(PIECE_TYPES[0]);
  const [finish, setFinish] = useState<string>(TITANIUM_FINISHES[0]);
  const [visitSlot, setVisitSlot] = useState<string>(VISIT_SLOTS[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationRef, setConfirmationRef] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setConfirmationRef(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please share your name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    const code = `TC-${Math.floor(2040 + (name.trim().length * 37) % 890)}`;
    setConfirmationRef(code);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'custom' ? 'Start a custom titanium piece' : 'Book a SoHo studio visit'}
      className="fixed inset-0 z-50 flex justify-end bg-brand/50"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[480px] h-full bg-white text-[#1A1417] border-l border-[var(--brand-surface-tint)]/70 flex flex-col justify-between overflow-y-auto px-7 md:px-10 py-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          {/* Top Header */}
          <div className="flex items-center justify-between pb-5 border-b border-[var(--brand-surface-tint)]/65">
            <span className="font-sans-luxury text-[11px] tracking-[0.26em] uppercase text-[#7A7175]">
              SoHo Atelier · New York
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close atelier drawer"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[11px] font-sans-luxury tracking-[0.26em] uppercase text-[#5C5357] hover:text-brand cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Mode Segmented Switch */}
          <div
            role="tablist"
            aria-label="Inquiry type"
            className="grid grid-cols-2 border border-[var(--brand-surface-tint)] p-0.5 mt-6"
          >
            <button
              role="tab"
              type="button"
              aria-selected={mode === 'custom'}
              onClick={() => {
                setMode('custom');
                setConfirmationRef(null);
                setError(null);
              }}
              className={`min-h-[42px] text-[10px] font-sans-luxury tracking-[0.24em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'custom'
                  ? 'bg-brand text-white'
                  : 'text-[#5C5357] hover:text-brand'
              }`}
            >
              Custom Piece
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={mode === 'visit'}
              onClick={() => {
                setMode('visit');
                setConfirmationRef(null);
                setError(null);
              }}
              className={`min-h-[42px] text-[10px] font-sans-luxury tracking-[0.24em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'visit'
                  ? 'bg-brand text-white'
                  : 'text-[#5C5357] hover:text-brand'
              }`}
            >
              Studio Visit
            </button>
          </div>

          {confirmationRef ? (
            <div className="mt-10 py-8 border-y border-[var(--brand-surface-tint)]/65">
              <p className="font-sans-luxury tabular-nums text-[11px] font-medium tracking-[0.24em] uppercase text-brand">
                Reference {confirmationRef} Confirmed
              </p>
              <h3 className="font-editorial text-[32px] text-[#1A1417] leading-tight mt-3">
                {mode === 'custom'
                  ? 'Your commission note is on our bench.'
                  : 'Your studio table is reserved.'}
              </h3>
              <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#5C5357] mt-4">
                Thank you, <span className="text-[#1A1417] font-normal">{name}</span>. Our lead jeweller will write to{' '}
                <span className="text-[#1A1417] font-normal">{email}</span> within one business day with{' '}
                {mode === 'custom'
                  ? `initial sizing guidance for your ${pieceType.toLowerCase()} in ${finish.toLowerCase()}.`
                  : `confirmation for ${visitSlot} at 48 Mercer Street, SoHo.`}
              </p>

              <button
                type="button"
                onClick={onClose}
                className="mt-8 w-full min-h-[48px] bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Return to Titanium & Co.
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-6">
              <div>
                <h3 className="font-editorial text-[30px] text-[#1A1417] leading-tight">
                  {mode === 'custom' ? 'Start a custom titanium piece' : 'Visit our SoHo bench'}
                </h3>
                <p className="font-sans-luxury font-light text-[13px] leading-[1.68] text-[#5C5357] mt-2">
                  {mode === 'custom'
                    ? 'Share a starting point. You will receive to-scale drawings within five days—free and with zero obligation.'
                    : '48 Mercer Street, Floor 3, SoHo. Private appointments for trying pieces, resizing, or lifetime prong checks.'}
                </p>
              </div>

              {mode === 'custom' ? (
                <>
                  <div>
                    <p className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-2.5">
                      Piece silhouette
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {PIECE_TYPES.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setPieceType(item)}
                          className={`min-h-[40px] px-3 text-[12px] font-sans-luxury border transition-colors cursor-pointer whitespace-nowrap ${
                            pieceType === item
                              ? 'bg-brand text-white border-brand'
                              : 'bg-white text-[#1A1417] border-[var(--brand-surface-tint)] hover:border-brand'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-2.5">
                      Preferred finish
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {TITANIUM_FINISHES.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setFinish(item)}
                          className={`min-h-[40px] px-3 text-[12px] font-sans-luxury border transition-colors cursor-pointer whitespace-nowrap ${
                            finish === item
                              ? 'bg-brand text-white border-brand'
                              : 'bg-white text-[#1A1417] border-[var(--brand-surface-tint)] hover:border-brand'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <p className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-2.5">
                    Preferred window (Thu–Sat)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {VISIT_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setVisitSlot(slot)}
                        className={`min-h-[40px] px-3 text-[12px] font-sans-luxury tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                          visitSlot === slot
                            ? 'bg-brand text-white border-brand'
                            : 'bg-white text-[#1A1417] border-[var(--brand-surface-tint)] hover:border-brand'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4 pt-1">
                <div>
                  <label
                    htmlFor="atelier-name"
                    className="block font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="atelier-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Ellis"
                    className="w-full min-h-[44px] px-3.5 bg-white border border-[var(--brand-surface-tint)] text-[14px] font-sans-luxury text-[#1A1417] placeholder:text-[#A3999E] focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label
                    htmlFor="atelier-email"
                    className="block font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="atelier-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@example.com"
                    className="w-full min-h-[44px] px-3.5 bg-white border border-[var(--brand-surface-tint)] text-[14px] font-sans-luxury text-[#1A1417] placeholder:text-[#A3999E] focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label
                    htmlFor="atelier-notes"
                    className="block font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-[#8A8185] mb-1.5"
                  >
                    Notes or stone details (optional)
                  </label>
                  <textarea
                    id="atelier-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      mode === 'custom'
                        ? 'Ring size, stone carat, or target date...'
                        : 'Pieces you would like set aside or care check needed...'
                    }
                    className="w-full p-3.5 bg-white border border-[var(--brand-surface-tint)] text-[14px] font-sans-luxury text-[#1A1417] placeholder:text-[#A3999E] focus:outline-none focus:border-brand resize-none"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="font-sans-luxury text-[12px] text-[var(--brand-accent)]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] px-6 py-3 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.28em] uppercase hover:bg-brand-hover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                {mode === 'custom' ? 'Request To-Scale Sketch' : 'Confirm Studio Request'}
              </button>
            </form>
          )}
        </div>

        <p className="font-sans-luxury font-light text-[11px] text-[#8A8185] pt-6 mt-6 border-t border-[var(--brand-surface-tint)]/65">
          Direct bench reply within 24 hours · 48 Mercer St, SoHo, New York
        </p>
      </div>
    </div>
  );
};
