import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import sohoAtelierImg from '../assets/images/soho_atelier_studio_1795583075884.jpg';

export type FooterPageId =
  | 'privacy-policy'
  | 'faq'
  | 'contact'
  | 'track-order'
  | 'our-company'
  | 'careers'
  | 'vision-mission';

interface FooterInfoPageProps {
  page: FooterPageId;
  onOpenInquiry: (mode: 'custom' | 'visit') => void;
}

const PageMasthead: React.FC<{
  crumb: string;
  eyebrow: string;
  title: string;
  subtitle: string;
}> = ({ crumb, eyebrow, title, subtitle }) => {
  const { navigate } = useStore();
  return (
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
        <span className="text-[#1A1417]">{crumb}</span>
      </nav>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-sans-luxury text-[11px] tracking-[0.26em] uppercase text-brand mb-3">
            {eyebrow}
          </p>
          <h1 className="font-editorial font-normal text-[42px] sm:text-[54px] md:text-[62px] leading-[1.03] tracking-[0.02em] text-[#1A1417]">
            {title}
          </h1>
        </div>
        <p className="font-sans-luxury font-light text-[14px] leading-[1.75] text-[#6E656A] max-w-[44ch]">
          {subtitle}
        </p>
      </div>
    </section>
  );
};

/* ============================================================================
 * 1. PRIVACY POLICY
 * ========================================================================== */
const PrivacyPolicyView: React.FC = () => {
  const { navigate } = useStore();
  const sections = [
    {
      num: '01',
      heading: 'Information We Collect',
      body: 'When you browse Titanium & Co., create a Client Account, book a SoHo studio appointment, or place an order, we collect only the information required to deliver your fine jewellery and lifetime care services: your name, shipping and billing address, email address, phone number, selected ring sizes, finish preferences, and order history.',
    },
    {
      num: '02',
      heading: 'How We Use Your Information',
      body: 'We use your details exclusively to fulfill and insure FedEx Priority Overnight deliveries, manage complimentary 12-month U.S. resizing and lifetime prong inspections, respond to concierge inquiries, and—only when explicitly opted in—send our once-monthly SoHo Bench Letter.',
    },
    {
      num: '03',
      heading: 'Payment Security & Encryption',
      body: 'All checkout and client account communications are encrypted in transit via TLS 1.3. Payment card credentials are tokenized directly by PCI-DSS Level 1 certified payment processors; Titanium & Co. never stores full payment card numbers on our servers.',
    },
    {
      num: '04',
      heading: 'Cookies & Personalization',
      body: 'We use essential functional storage to remember your Shopping Cart items, saved ring sizes, preferred website studio theme, and signed-in session across visits. We do not sell personal browsing profiles to third-party ad brokers.',
    },
    {
      num: '05',
      heading: 'Your U.S. & International Privacy Rights',
      body: 'Under California (CCPA/CPRA), New York, and European (GDPR) privacy frameworks, you have the right to request access to, correction of, portability of, or deletion of your personal records at any time. Requests are fulfilled within 15 business days.',
    },
    {
      num: '06',
      heading: 'Data Retention & Contact',
      body: 'Order certificates and metallurgical service logs are retained so your lifetime prong-check and refinishing guarantee remains honored indefinitely unless you request erasure. Direct all privacy inquiries to privacy@titaniumandco.com or 48 Mercer Street, Floor 3, New York, NY 10013.',
    },
  ];

  return (
    <>
      <PageMasthead
        crumb="Privacy Policy"
        eyebrow="Titanium & Co. · Client Trust & Governance"
        title="Privacy Policy."
        subtitle="Effective January 2026 · How Titanium & Co. safeguards your client records, order provenance, and digital privacy."
      />
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-surface-tint)]/70 p-7">
              <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
                Our Privacy Pledge
              </p>
              <p className="font-editorial text-[26px] leading-snug text-[#1A1417] mt-3">
                We never sell, rent, or trade client data.
              </p>
              <p className="font-sans-luxury font-light text-[13px] leading-[1.7] text-[#6E656A] mt-3">
                Your studio records exist solely to insure your shipments, authenticate your Grade-5 titanium editions, and maintain your lifetime care guarantee.
              </p>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="mt-6 inline-flex items-center gap-2 font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer"
              >
                <span>Contact Privacy Desk</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--brand-surface-tint)]/65 border-t border-b border-[var(--brand-surface-tint)]/65">
            {sections.map((item) => (
              <div key={item.num} className="py-8 grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-4">
                  <span className="font-sans-luxury tabular-nums text-[11px] tracking-[0.24em] text-brand">
                    {item.num}
                  </span>
                  <h2 className="font-editorial text-[24px] leading-snug text-[#1A1417] mt-1">
                    {item.heading}
                  </h2>
                </div>
                <p className="sm:col-span-8 font-sans-luxury font-light text-[14px] leading-[1.82] text-[#534B4F]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

/* ============================================================================
 * 2. FAQ
 * ========================================================================== */
interface FaqEntry {
  category: 'Metallurgy' | 'Sizing & Fit' | 'Shipping & Returns' | 'Care & Warranty';
  q: string;
  a: string;
}

const FAQ_ENTRIES: FaqEntry[] = [
  {
    category: 'Metallurgy',
    q: 'Why does Titanium & Co. exclusively craft in Grade-5 Titanium (Ti-6Al-4V)?',
    a: 'Grade-5 aerospace titanium (Ti-6Al-4V) offers the highest strength-to-weight ratio of any fine jewellery metal—45% lighter than steel and nearly 80% lighter than platinum, with Vickers hardness of 349 HV. It is 100% nickel-free, biocompatible, and impervious to saltwater, chlorine, and daily corrosion.',
  },
  {
    category: 'Metallurgy',
    q: 'How durable are your ten titanium finishes, including Black DLC and 18K PVD Gold?',
    a: 'Natural, Brushed, and Silver Titanium showcase pure raw titanium metallurgy. Our Black Titanium uses Diamond-Like Carbon (DLC) bonding, while Rose, Yellow, White Gold, and Bronze finishes are molecularly applied via Physical Vapor Deposition (PVD) for extraordinary daily wear resistance. Every finish qualifies for lifetime studio refinishing.',
  },
  {
    category: 'Metallurgy',
    q: 'How are Titanium & Co. rings manufactured?',
    a: 'Every solitaire and band moves through our five-stage SoHo bench sequence: reclaimed Grade-5 titanium is vacuum-melted at 1,668 °C, sintered via 15-micron DMLS 3D printing, precision investment-cast in a refractory ceramic mould, hand-set under 20× binocular optics, and lapped across six diamond-paste passes.',
  },
  {
    category: 'Sizing & Fit',
    q: 'Can Grade-5 titanium rings be resized?',
    a: 'Yes. Unlike mass-market cast titanium rings, our New York bench engineers dedicated Grade-5 sizing protocols and includes one full year of complimentary U.S. whole and half-size adjustments (or seamless precision band exchange when required by stone settings).',
  },
  {
    category: 'Sizing & Fit',
    q: 'How do I find my exact US ring size at home?',
    a: 'Measure the inner diameter in millimeters of a comfortable ring that fits the intended finger: US 5 = 15.7 mm, US 6 = 16.5 mm, US 7 = 17.3 mm, US 8 = 18.1 mm, US 9 = 18.9 mm. For wide bands like the Orbis Signet, we recommend sizing up a quarter to half size if you are between sizes.',
  },
  {
    category: 'Shipping & Returns',
    q: 'How does U.S. shipping and delivery work?',
    a: 'Every Titanium & Co. order ships complimentary via insured FedEx Priority Overnight across all 50 U.S. states from our SoHo studio. Ready-to-ship editions dispatch within 1–2 business days; made-to-order stone editions ship in 2 weeks. Adult signature confirmation is included at no cost.',
  },
  {
    category: 'Shipping & Returns',
    q: 'What is your return and exchange policy?',
    a: 'We offer effortless 30-day returns and exchanges on unworn pieces in original presentation packaging. Every box includes a prepaid, fully insured FedEx return label for complete peace of mind.',
  },
  {
    category: 'Care & Warranty',
    q: 'What does the Lifetime Atelier Guarantee cover?',
    a: 'Every piece is protected for life with complimentary annual ultrasonic cleaning, 20× binocular prong tension verification, and satin or mirror surface refinishing at our 48 Mercer Street bench.',
  },
  {
    category: 'Care & Warranty',
    q: 'How should I clean my titanium and diamond jewellery at home?',
    a: 'Soak your piece for five minutes in warm water with two drops of mild dish soap, brush gently behind the diamond pavilion with a soft baby toothbrush, rinse in clean warm water, and pat dry with a lint-free microfiber cloth.',
  },
];

const FaqView: React.FC<{ onOpenInquiry: (mode: 'custom' | 'visit') => void }> = ({
  onOpenInquiry,
}) => {
  const { navigate } = useStore();
  const [selectedCat, setSelectedCat] = useState<'All' | FaqEntry['category']>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [openIdx, setOpenIdx] = useState<number>(0);

  const categories: Array<'All' | FaqEntry['category']> = [
    'All',
    'Metallurgy',
    'Sizing & Fit',
    'Shipping & Returns',
    'Care & Warranty',
  ];

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return FAQ_ENTRIES.filter((entry) => {
      if (selectedCat !== 'All' && entry.category !== selectedCat) return false;
      if (!q) return true;
      return entry.q.toLowerCase().includes(q) || entry.a.toLowerCase().includes(q);
    });
  }, [selectedCat, searchTerm]);

  return (
    <>
      <PageMasthead
        crumb="FAQ"
        eyebrow="Client Care · Frequently Asked Questions"
        title="Questions & Answers."
        subtitle="Clear, transparent guidance on Grade-5 titanium metallurgy, U.S. sizing, insured overnight shipping, and lifetime care."
      />
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-14">
        {/* Search & Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-8 border-b border-[var(--brand-surface-tint)]/65">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            {categories.map((cat) => {
              const active = selectedCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedCat(cat);
                    setOpenIdx(0);
                  }}
                  className={`min-h-[38px] px-4 text-[10px] font-sans-luxury tracking-[0.2em] uppercase transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand text-white'
                      : 'text-[#5C5357] hover:text-[#1A1417] hover:bg-[var(--brand-surface-tint)]/18'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="w-full lg:w-[320px]">
            <label htmlFor="faq-search" className="sr-only">
              Search FAQ
            </label>
            <input
              id="faq-search"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search sizing, titanium, shipping…"
              className="w-full min-h-[42px] px-4 bg-[var(--brand-surface-tint)]/20 border border-[var(--brand-surface-tint)]/80 text-[13px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        {/* Accordion List */}
        <div className="mt-4 divide-y divide-[var(--brand-surface-tint)]/65 border-b border-[var(--brand-surface-tint)]/65">
          {filtered.length === 0 ? (
            <p className="py-12 font-sans-luxury font-light text-[14px] text-[#6E656A]">
              No matching questions found. Try clearing your search or contact our SoHo concierge directly.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="py-6">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-6 text-left cursor-pointer group"
                  >
                    <div>
                      <span className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-brand mb-1.5">
                        {item.category}
                      </span>
                      <span className="font-editorial text-[24px] sm:text-[27px] leading-snug text-[#1A1417] group-hover:text-brand transition-colors">
                        {item.q}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 border border-[var(--brand-surface-tint)]/65 inline-flex items-center justify-center shrink-0 text-[#1A1417] text-[18px] font-light"
                    >
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="mt-4 max-w-[74ch] font-sans-luxury font-light text-[14.5px] leading-[1.82] text-[#534B4F]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Direct Support Strip */}
        <div className="mt-14 bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-surface-tint)]/70 p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
              Still have a question?
            </p>
            <h2 className="font-editorial text-[30px] text-[#1A1417] mt-1.5">
              Speak directly with our SoHo bench specialists.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="min-h-[46px] px-6 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => onOpenInquiry('visit')}
              className="min-h-[46px] px-6 border border-brand text-brand font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand hover:text-white transition-colors cursor-pointer"
            >
              Book a Visit
            </button>
          </div>
        </div>
      </section>
    </>
  );
};

/* ============================================================================
 * 3. CONTACT US
 * ========================================================================== */
const ContactUsView: React.FC<{ onOpenInquiry: (mode: 'custom' | 'visit') => void }> = ({
  onOpenInquiry,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Order & Shipping Support');
  const [orderRef, setOrderRef] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !message.trim()) {
      setError('Please enter your name, a valid email address, and your message.');
      return;
    }
    setError(null);
    setSubmittedRef(`TC-MSG-${Math.floor(100000 + Math.random() * 899999)}`);
    setName('');
    setEmail('');
    setOrderRef('');
    setMessage('');
  };

  return (
    <>
      <PageMasthead
        crumb="Contact Us"
        eyebrow="SoHo New York · Private Client Desk"
        title="Contact Our Atelier."
        subtitle="Reach our bench specialists for sizing guidance, order assistance, finish care, press inquiries, or private studio visits."
      />
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left: Direct Channels */}
          <div className="lg:col-span-5 space-y-8">
            <div className="border-b border-[var(--brand-surface-tint)]/65 pb-7">
              <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
                SoHo Flagship Studio
              </p>
              <p className="font-editorial text-[28px] text-[#1A1417] mt-2">
                48 Mercer Street, Floor 3
              </p>
              <p className="font-sans-luxury font-light text-[14px] text-[#5C5357] mt-1">
                SoHo, New York, NY 10013 · United States
              </p>
              <p className="font-sans-luxury text-[12px] text-[#7A7175] mt-3 tabular-nums">
                Thursday – Saturday · 10:00 – 18:00 EST (Private appointments Mon–Wed)
              </p>
              <button
                type="button"
                onClick={() => onOpenInquiry('visit')}
                className="mt-5 inline-flex items-center gap-2 font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] transition-colors cursor-pointer"
              >
                <span>Reserve Window Table Appointment</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-surface-tint)]/70 p-6">
                <p className="font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#8A8185]">
                  Client Concierge
                </p>
                <p className="font-sans-luxury text-[14px] text-[#1A1417] mt-2">
                  atelier@titaniumandco.com
                </p>
                <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-1">
                  Replies within 4 business hours
                </p>
              </div>
              <div className="bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-surface-tint)]/70 p-6">
                <p className="font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#8A8185]">
                  Telephone (U.S.)
                </p>
                <p className="font-sans-luxury tabular-nums text-[14px] text-[#1A1417] mt-2">
                  +1 (212) 555-0194
                </p>
                <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-1">
                  Mon–Sat · 09:30 – 18:30 EST
                </p>
              </div>
            </div>
          </div>

          {/* Right: Interactive Contact Form */}
          <div className="lg:col-span-7 bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-surface-tint)]/70 p-8 md:p-10">
            <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
              Send a Direct Note
            </p>
            <h2 className="font-editorial text-[32px] text-[#1A1417] mt-2">
              Write to our New York team.
            </h2>

            {submittedRef ? (
              <div className="mt-8 bg-white border border-[var(--brand-surface-tint)] p-7">
                <p className="font-sans-luxury text-[10px] tracking-[0.24em] uppercase text-brand">
                  Inquiry Received · Reference {submittedRef}
                </p>
                <p className="font-editorial text-[26px] text-[#1A1417] mt-2">
                  Thank you for writing to Titanium & Co.
                </p>
                <p className="font-sans-luxury font-light text-[14px] leading-[1.7] text-[#5C5357] mt-2">
                  A dedicated SoHo client advisor has received your message and will reply personally within four business hours.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="mt-6 min-h-[42px] px-5 border border-brand text-brand font-sans-luxury text-[10px] tracking-[0.22em] uppercase hover:bg-brand hover:text-white transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#6E656A] mb-2">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Claire Laurent"
                      className="w-full min-h-[46px] px-4 bg-white border border-[var(--brand-surface-tint)] text-[13.5px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#6E656A] mb-2">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full min-h-[46px] px-4 bg-white border border-[var(--brand-surface-tint)] text-[13.5px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-topic" className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#6E656A] mb-2">
                      Department
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full min-h-[46px] px-4 bg-white border border-[var(--brand-surface-tint)] text-[13.5px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                    >
                      <option>Order & Shipping Support</option>
                      <option>Ring Sizing & Resizing</option>
                      <option>Lifetime Care & Refinishing</option>
                      <option>SoHo Private Appointment</option>
                      <option>Press & Partnerships</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-order" className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#6E656A] mb-2">
                      Order Number (Optional)
                    </label>
                    <input
                      id="contact-order"
                      type="text"
                      value={orderRef}
                      onChange={(e) => setOrderRef(e.target.value)}
                      placeholder="TC-2026-8419"
                      className="w-full min-h-[46px] px-4 bg-white border border-[var(--brand-surface-tint)] text-[13.5px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-msg" className="block font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-[#6E656A] mb-2">
                    Message *
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our New York atelier assist you today?"
                    className="w-full p-4 bg-white border border-[var(--brand-surface-tint)] text-[13.5px] font-sans-luxury text-[#1A1417] focus:outline-none focus:border-brand"
                  />
                </div>

                {error && (
                  <p role="alert" className="font-sans-luxury text-[12px] text-[var(--brand-accent)]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-[48px] px-8 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                >
                  Send to SoHo Atelier →
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

/* ============================================================================
 * 4. TRACK YOUR ORDER
 * ========================================================================== */
interface TrackedShipment {
  orderId: string;
  placedDate: string;
  eta: string;
  courier: string;
  trackingCode: string;
  destination: string;
  stageIndex: number; // 0..4
  summary: string;
  totalUsd: number;
}

const TRACKING_STAGES = [
  { label: 'Order Confirmed', note: 'Received at 48 Mercer Street, New York' },
  { label: 'Bench Finishing', note: 'Final Grade-5 titanium grain & finish check' },
  { label: '20× Prong & QA Check', note: 'Optical inspection & presentation boxing' },
  { label: 'FedEx Priority Overnight', note: 'Insured overnight air transit across U.S.' },
  { label: 'Delivered', note: 'Adult signature confirmation completed' },
];

const SAMPLE_SHIPMENTS: Record<string, TrackedShipment> = {
  'TC-2026-8419': {
    orderId: 'TC-2026-8419',
    placedDate: 'December 1, 2026',
    eta: 'Arriving Tomorrow by 10:30 AM EST',
    courier: 'FedEx Priority Overnight (Insured)',
    trackingCode: 'FX-7948-2019-5541',
    destination: 'San Francisco, CA',
    stageIndex: 3,
    summary: 'Orbis Signet (Natural Titanium, Size 7) · Solis Pendant (18")',
    totalUsd: 810,
  },
  'TC-2026-9052': {
    orderId: 'TC-2026-9052',
    placedDate: 'November 28, 2026',
    eta: 'In Final 20× Optical Prong Verification',
    courier: 'FedEx Priority Overnight (Insured)',
    trackingCode: 'Preparing Air Waybill',
    destination: 'Chicago, IL',
    stageIndex: 2,
    summary: 'Aster Stone (Ceylon Sapphire, Brushed Titanium, Size 6)',
    totalUsd: 460,
  },
};

const TrackOrderView: React.FC = () => {
  const { orders, navigate } = useStore();
  const [queryId, setQueryId] = useState('');
  const [activeShipment, setActiveShipment] = useState<TrackedShipment | null>(null);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const lookupOrder = (rawId: string) => {
    const clean = rawId.trim().toUpperCase();
    if (!clean) return;
    setQueryId(clean);

    // 1. Check real orders placed in the current browser session
    const userOrder = orders.find((o) => o.orderId.toUpperCase() === clean);
    if (userOrder) {
      setNotFoundError(null);
      setActiveShipment({
        orderId: userOrder.orderId,
        placedDate: new Date(userOrder.dateIso).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }),
        eta: 'Preparing for FedEx Priority Overnight Dispatch',
        courier: 'FedEx Priority Overnight (Insured)',
        trackingCode: `FX-${userOrder.orderId.replace(/[^0-9]/g, '').slice(-8) || '20268810'}`,
        destination: 'United States (Signature Required)',
        stageIndex: 1,
        summary: userOrder.items
          .map((i) => `${i.name} (${i.finishName}, ${i.size}) × ${i.quantity}`)
          .join(' · '),
        totalUsd: userOrder.subtotal,
      });
      return;
    }

    // 2. Check sample verifiable tracking records
    if (SAMPLE_SHIPMENTS[clean]) {
      setNotFoundError(null);
      setActiveShipment(SAMPLE_SHIPMENTS[clean]);
      return;
    }

    setActiveShipment(null);
    setNotFoundError(
      `No shipment found for "${clean}". Please verify your Titanium & Co. order number (e.g., TC-2026-8419) or contact our SoHo concierge.`
    );
  };

  return (
    <>
      <PageMasthead
        crumb="Track Your Order"
        eyebrow="Insured FedEx Priority Overnight"
        title="Track Your Order."
        subtitle="Follow your Grade-5 titanium edition from our SoHo jeweller's bench through 20× optical inspection to insured doorstep delivery."
      />
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-16">
        <div className="max-w-3xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookupOrder(queryId);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="track-order-input" className="sr-only">
              Order Number
            </label>
            <input
              id="track-order-input"
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter Order Number (e.g. TC-2026-8419)"
              className="flex-1 min-h-[50px] px-4 bg-[var(--brand-surface-tint)]/20 border border-[var(--brand-surface-tint)]/80 text-[14px] font-sans-luxury uppercase tracking-[0.08em] text-[#1A1417] focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              className="min-h-[50px] px-8 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.26em] uppercase hover:bg-brand-hover transition-colors cursor-pointer shrink-0"
            >
              Track Shipment
            </button>
          </form>

          {/* Quick Clickable Recent Orders or Sample Orders */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-sans-luxury text-[#7A7175]">
            <span>{orders.length > 0 ? 'Your orders:' : 'Sample order IDs:'}</span>
            {orders.map((o) => (
              <button
                key={o.orderId}
                type="button"
                onClick={() => lookupOrder(o.orderId)}
                className="px-2.5 py-1 border border-[var(--brand-surface-tint)] text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer tabular-nums"
              >
                {o.orderId}
              </button>
            ))}
            {Object.keys(SAMPLE_SHIPMENTS).map((sampleId) => (
              <button
                key={sampleId}
                type="button"
                onClick={() => lookupOrder(sampleId)}
                className="px-2.5 py-1 border border-[var(--brand-surface-tint)] text-[#4C4448] hover:border-brand hover:text-brand transition-colors cursor-pointer tabular-nums"
              >
                {sampleId}
              </button>
            ))}
          </div>

          {notFoundError && (
            <p role="alert" className="mt-5 font-sans-luxury text-[13px] text-[var(--brand-accent)]">
              {notFoundError}
            </p>
          )}
        </div>

        {/* Live Tracking Timeline Card */}
        {activeShipment && (
          <div className="mt-12 border border-[var(--brand-surface-tint)]/80 bg-[var(--brand-surface-tint)]/25 p-7 md:p-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--brand-surface-tint)]/70">
              <div>
                <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
                  Order {activeShipment.orderId} · Placed {activeShipment.placedDate}
                </p>
                <h2 className="font-editorial text-[32px] text-[#1A1417] mt-1">
                  {activeShipment.eta}
                </h2>
              </div>
              <div className="text-left md:text-right font-sans-luxury text-[12px] text-[#5C5357]">
                <p className="font-medium text-[#1A1417]">{activeShipment.courier}</p>
                <p className="tabular-nums text-[#7A7175] mt-0.5">
                  Tracking: {activeShipment.trackingCode}
                </p>
              </div>
            </div>

            {/* 5-Stage Progress Stepper */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 py-8 border-b border-[var(--brand-surface-tint)]/70">
              {TRACKING_STAGES.map((stage, idx) => {
                const done = idx <= activeShipment.stageIndex;
                const current = idx === activeShipment.stageIndex;
                return (
                  <div key={stage.label} className="relative flex flex-col">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-7 h-7 inline-flex items-center justify-center text-[10px] font-sans-luxury tabular-nums border ${
                          done
                            ? 'bg-brand border-brand text-white'
                            : 'bg-white border-[var(--brand-surface-tint)] text-[#9A9095]'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span
                        className={`hidden md:block flex-1 h-px ${
                          idx < activeShipment.stageIndex ? 'bg-brand' : 'bg-[var(--brand-surface-tint)]'
                        }`}
                      />
                    </div>
                    <p
                      className={`mt-3 font-sans-luxury text-[11px] tracking-[0.16em] uppercase ${
                        current
                          ? 'text-brand font-medium'
                          : done
                            ? 'text-[#1A1417]'
                            : 'text-[#8A8185]'
                      }`}
                    >
                      {stage.label}
                    </p>
                    <p className="mt-1 font-sans-luxury font-light text-[12px] leading-relaxed text-[#6E656A]">
                      {stage.note}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px] font-sans-luxury">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#8A8185] block">
                  Pieces in Shipment
                </span>
                <span className="text-[#1A1417] font-light">{activeShipment.summary}</span>
              </div>
              <div className="sm:text-right">
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#8A8185] block">
                  Insured Value · Destination
                </span>
                <span className="text-[#1A1417] tabular-nums">
                  ${activeShipment.totalUsd.toLocaleString()} · {activeShipment.destination}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-12 pt-8 border-t border-[var(--brand-surface-tint)]/65 flex flex-wrap items-center justify-between gap-4">
          <p className="font-sans-luxury font-light text-[13px] text-[#6E656A]">
            Need to adjust a delivery address or signature window? Our SoHo desk coordinates directly with FedEx Priority Overnight.
          </p>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="font-sans-luxury text-[11px] font-medium tracking-[0.22em] uppercase text-brand hover:text-[#1A1417] cursor-pointer"
          >
            Contact Order Support →
          </button>
        </div>
      </section>
    </>
  );
};

/* ============================================================================
 * 5. OUR COMPANY
 * ========================================================================== */
const OurCompanyView: React.FC<{ onOpenInquiry: (mode: 'custom' | 'visit') => void }> = ({
  onOpenInquiry,
}) => {
  const { navigate } = useStore();
  const metrics = [
    { value: '1,668 °C', label: 'Vacuum liquidus forging temperature' },
    { value: '15 μm', label: 'DMLS laser-sintering layer tolerance' },
    { value: '100%', label: 'Reclaimed aerospace Grade-5 titanium' },
    { value: '4.43 g/cm³', label: 'Featherlight daily-wear density' },
  ];

  return (
    <>
      <PageMasthead
        crumb="Our Company"
        eyebrow="Founded in SoHo · New York"
        title="Our Company."
        subtitle="An independent New York fine jewellery house uniting aerospace Grade-5 titanium metallurgy with traditional bench hand-setting."
      />
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 overflow-hidden bg-[var(--brand-surface-tint)]/18 aspect-[4/3]">
            <img
              src={sohoAtelierImg}
              alt="Titanium & Co. SoHo New York studio interior"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
              The House of Grade-5 Titanium
            </p>
            <h2 className="font-editorial text-[36px] leading-[1.1] text-[#1A1417]">
              Fine jewellery engineered with the permanence of aerospace metal.
            </h2>
            <p className="font-sans-luxury font-light text-[14.5px] leading-[1.82] text-[#534B4F]">
              Titanium & Co. was founded on Mercer Street in SoHo, New York with a quiet conviction: precious stones and architectural bands deserve a metal that neither bends under daily life nor weighs down the hand.
            </p>
            <p className="font-sans-luxury font-light text-[14.5px] leading-[1.82] text-[#534B4F]">
              Every ring, cuff, hoop, and pendant in our permanent collection is milled and cast from 100% reclaimed Grade-5 Titanium (Ti-6Al-4V), then hand-finished and stone-set by our New York bench jewellers under 20× binocular optics.
            </p>
            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/vision-mission')}
                className="min-h-[44px] px-6 bg-brand text-white font-sans-luxury text-[10px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
              >
                Our Vision & Mission →
              </button>
              <button
                type="button"
                onClick={() => onOpenInquiry('visit')}
                className="min-h-[44px] px-6 border border-brand text-brand font-sans-luxury text-[10px] font-medium tracking-[0.24em] uppercase hover:bg-brand hover:text-white transition-colors cursor-pointer"
              >
                Visit SoHo Studio
              </button>
            </div>
          </div>
        </div>

        {/* Key Numbers Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-b border-[var(--brand-surface-tint)]/65 py-12">
          {metrics.map((m) => (
            <div key={m.label}>
              <p className="font-editorial text-[38px] sm:text-[44px] text-brand tabular-nums leading-none">
                {m.value}
              </p>
              <p className="font-sans-luxury font-light text-[12px] text-[#6E656A] mt-2.5 leading-relaxed">
                {m.label}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};

/* ============================================================================
 * 6. CAREERS
 * ========================================================================== */
const OPEN_ROLES = [
  {
    id: 'bench-setter',
    title: 'Master Bench Jeweller & Diamond Setter',
    location: 'SoHo, New York (On-Site)',
    type: 'Full-Time',
    summary:
      'Execute 20× microscopic pavé, bezel, and four-prong solitaire settings in Grade-5 titanium with six-pass diamond-paste finishing.',
  },
  {
    id: 'metallurgist',
    title: 'Senior CAD & DMLS Titanium Metallurgist',
    location: 'SoHo, New York (On-Site)',
    type: 'Full-Time',
    summary:
      'Lead 15-micron direct metal laser sintering builds, vacuum investment casting tooling, and DLC/PVD surface durability validation.',
  },
  {
    id: 'client-director',
    title: 'Private Client Experience Advisor',
    location: 'SoHo, New York (Thu–Mon)',
    type: 'Full-Time',
    summary:
      'Host private appointments at 48 Mercer Street, guide clients through ring sizing and ten metallic finishes, and oversee U.S. concierge care.',
  },
  {
    id: 'product-designer',
    title: 'Luxury Digital & 3D Experience Designer',
    location: 'New York / Hybrid',
    type: 'Full-Time',
    summary:
      'Shape editorial e-commerce journeys, interactive 3D jewellery studies, and timeless brand storytelling for Titanium & Co.',
  },
];

const CareersView: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<string>(OPEN_ROLES[0].title);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter your full name and a valid email address.');
      return;
    }
    setError(null);
    setSubmitted(true);
    setFullName('');
    setEmail('');
    setPortfolio('');
    setNote('');
  };

  return (
    <>
      <PageMasthead
        crumb="Careers"
        eyebrow="48 Mercer Street · SoHo Bench & Studio"
        title="Careers at Titanium & Co."
        subtitle="We bring together master stone setters, aerospace metallurgists, and quiet luxury client advisors under one New York roof."
      />
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Open Positions */}
          <div className="lg:col-span-7">
            <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-[#8A8185] mb-5">
              Open Positions · 0{OPEN_ROLES.length} Roles
            </p>
            <div className="divide-y divide-[var(--brand-surface-tint)]/65 border-t border-b border-[var(--brand-surface-tint)]/65">
              {OPEN_ROLES.map((role) => {
                const isSelected = selectedRole === role.title;
                return (
                  <div key={role.id} className="py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div>
                      <p className="font-sans-luxury text-[10px] tracking-[0.22em] uppercase text-brand">
                        {role.location} · {role.type}
                      </p>
                      <h2 className="font-editorial text-[26px] text-[#1A1417] mt-1">
                        {role.title}
                      </h2>
                      <p className="font-sans-luxury font-light text-[13.5px] leading-[1.7] text-[#5C5357] mt-2 max-w-[52ch]">
                        {role.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole(role.title);
                        setSubmitted(false);
                      }}
                      className={`min-h-[42px] px-5 font-sans-luxury text-[10px] tracking-[0.22em] uppercase shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-brand text-white'
                          : 'border border-[var(--brand-surface-tint)] text-[#1A1417] hover:border-brand hover:text-brand'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Apply →'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Application Form */}
          <div className="lg:col-span-5 bg-[var(--brand-surface-tint)]/25 border border-[var(--brand-surface-tint)]/70 p-8">
            <p className="font-sans-luxury text-[10px] tracking-[0.26em] uppercase text-brand">
              Direct Studio Application
            </p>
            <h3 className="font-editorial text-[28px] text-[#1A1417] mt-2">
              {selectedRole}
            </h3>

            {submitted ? (
              <div className="mt-6 bg-white border border-[var(--brand-surface-tint)] p-6">
                <p className="font-sans-luxury text-[11px] font-medium tracking-[0.2em] uppercase text-brand">
                  Application Received
                </p>
                <p className="font-sans-luxury font-light text-[13.5px] leading-[1.7] text-[#5C5357] mt-2">
                  Thank you for applying for {selectedRole}. Our SoHo studio directors review every portfolio personally and respond within 5 business days.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApply} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="career-name" className="block font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#6E656A] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="career-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[44px] px-3.5 bg-white border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label htmlFor="career-email" className="block font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#6E656A] mb-1.5">
                    Email *
                  </label>
                  <input
                    id="career-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full min-h-[44px] px-3.5 bg-white border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label htmlFor="career-portfolio" className="block font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#6E656A] mb-1.5">
                    Portfolio / LinkedIn URL
                  </label>
                  <input
                    id="career-portfolio"
                    type="url"
                    value={portfolio}
                    onChange={(e) => setPortfolio(e.target.value)}
                    placeholder="https://"
                    className="w-full min-h-[44px] px-3.5 bg-white border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label htmlFor="career-note" className="block font-sans-luxury text-[10px] tracking-[0.2em] uppercase text-[#6E656A] mb-1.5">
                    Brief Introduction
                  </label>
                  <textarea
                    id="career-note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Share your bench experience, craft background, or motivation…"
                    className="w-full p-3.5 bg-white border border-[var(--brand-surface-tint)] text-[13px] font-sans-luxury focus:outline-none focus:border-brand"
                  />
                </div>
                {error && <p className="text-[12px] text-[var(--brand-accent)]">{error}</p>}
                <button
                  type="submit"
                  className="w-full min-h-[46px] bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
                >
                  Submit Application
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

/* ============================================================================
 * 7. VISION & MISSION
 * ========================================================================== */
const VisionMissionView: React.FC = () => {
  const { navigate } = useStore();
  const pillars = [
    {
      index: '01',
      title: 'Material Permanence',
      detail:
        'Replace soft, easily scarred alloys with reclaimed Grade-5 aerospace titanium that stays structurally true for generations.',
    },
    {
      index: '02',
      title: 'Ethical Traceability',
      detail:
        'Every carat of diamond, Ceylon sapphire, almandine garnet, and Akoya pearl is ethically sourced and documented.',
    },
    {
      index: '03',
      title: 'Precision Engineering',
      detail:
        'Unite 15-micron DMLS metal printing and vacuum casting with human binocular hand-setting at our New York bench.',
    },
    {
      index: '04',
      title: 'Lifetime Stewardship',
      detail:
        'Stand behind every serial-stamped piece with lifetime prong inspections, ultrasonic cleaning, and finish restoration.',
    },
  ];

  return (
    <>
      <PageMasthead
        crumb="Vision & Mission"
        eyebrow="Titanium & Co. · Philosophy & Purpose"
        title="Vision & Mission."
        subtitle="Why we forge modern heirlooms in reclaimed aerospace titanium—and the craft principles that guide every edition."
      />
      <section className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-16 py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Vision Card */}
          <div
            data-brand-surface="primary"
            className="bg-brand text-white p-9 md:p-12 flex flex-col justify-between border border-white/15"
          >
            <div>
              <p className="font-sans-luxury text-[10px] tracking-[0.28em] uppercase text-white/65">
                Our Vision
              </p>
              <h2 className="font-editorial font-light text-[34px] sm:text-[40px] leading-[1.1] mt-4">
                To establish reclaimed Grade-5 titanium as the defining generational metal of modern fine jewellery.
              </h2>
            </div>
            <p className="font-sans-luxury font-light text-[14px] leading-[1.82] text-white/80 mt-6">
              We envision a future where luxury is measured not by heavy excess, but by featherlight comfort, hypoallergenic purity, and quiet architectural strength engineered to be worn effortlessly every single day of a lifetime.
            </p>
          </div>

          {/* Mission Card */}
          <div className="bg-[var(--brand-surface-tint)]/30 border border-[var(--brand-surface-tint)]/80 text-[#1A1417] p-9 md:p-12 flex flex-col justify-between">
            <div>
              <p className="font-sans-luxury text-[10px] tracking-[0.28em] uppercase text-brand">
                Our Mission
              </p>
              <h2 className="font-editorial font-normal text-[34px] sm:text-[40px] leading-[1.1] mt-4">
                To marry aerospace metallurgy with intimate New York handcraft—and care for every piece for life.
              </h2>
            </div>
            <p className="font-sans-luxury font-light text-[14px] leading-[1.82] text-[#534B4F] mt-6">
              From vacuum-melting raw reclaimed titanium at 1,668 °C to setting each brilliant stone by hand at 48 Mercer Street, our mission is to craft uncompromising jewellery backed by transparent provenance, complimentary U.S. overnight delivery, and lifetime bench stewardship.
            </p>
          </div>
        </div>

        {/* Four Craft Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-6 border-t border-[var(--brand-surface-tint)]/65">
          {pillars.map((p) => (
            <div key={p.index}>
              <span className="font-sans-luxury tabular-nums text-[11px] tracking-[0.24em] text-brand">
                {p.index}
              </span>
              <h3 className="font-editorial text-[24px] text-[#1A1417] mt-2">{p.title}</h3>
              <p className="font-sans-luxury font-light text-[13.5px] leading-[1.75] text-[#5C5357] mt-2.5">
                {p.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-4 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="min-h-[46px] px-7 bg-brand text-white font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand-hover transition-colors cursor-pointer"
          >
            Explore the Collection →
          </button>
          <button
            type="button"
            onClick={() => navigate('/our-company')}
            className="min-h-[46px] px-7 border border-brand text-brand font-sans-luxury text-[11px] font-medium tracking-[0.24em] uppercase hover:bg-brand hover:text-white transition-colors cursor-pointer"
          >
            About Our Company
          </button>
        </div>
      </section>
    </>
  );
};

export const FooterInfoPage: React.FC<FooterInfoPageProps> = ({ page, onOpenInquiry }) => {
  return (
    <main className="w-full bg-white text-[#1A1417] pt-24 md:pt-28 pb-24">
      {page === 'privacy-policy' && <PrivacyPolicyView />}
      {page === 'faq' && <FaqView onOpenInquiry={onOpenInquiry} />}
      {page === 'contact' && <ContactUsView onOpenInquiry={onOpenInquiry} />}
      {page === 'track-order' && <TrackOrderView />}
      {page === 'our-company' && <OurCompanyView onOpenInquiry={onOpenInquiry} />}
      {page === 'careers' && <CareersView />}
      {page === 'vision-mission' && <VisionMissionView />}
    </main>
  );
};
