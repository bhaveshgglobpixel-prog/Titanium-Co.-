/**
 * Site-wide configuration placeholders for external social links and concierge FAQ responses.
 * Do not invent social media URLs: populate VITE_INSTAGRAM_URL, VITE_LINKEDIN_URL, and
 * VITE_FACEBOOK_URL in your environment when live social accounts are ready.
 */

export interface SocialProfileConfig {
  id: 'instagram' | 'linkedin' | 'facebook';
  label: string;
  envKey: string;
  url: string;
}

const env = import.meta.env as Record<string, string | undefined>;

export const SOCIAL_PROFILES: SocialProfileConfig[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    envKey: 'VITE_INSTAGRAM_URL',
    url: (env.VITE_INSTAGRAM_URL ?? '').trim(),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    envKey: 'VITE_LINKEDIN_URL',
    url: (env.VITE_LINKEDIN_URL ?? '').trim(),
  },
  {
    id: 'facebook',
    label: 'Facebook',
    envKey: 'VITE_FACEBOOK_URL',
    url: (env.VITE_FACEBOOK_URL ?? '').trim(),
  },
];

export const WHATSAPP_PHONE_NUMBER =
  (env.VITE_WHATSAPP_NUMBER ?? '12125550194').replace(/\D/g, '') || '12125550194';

export const WHATSAPP_CHAT_URL = `https://wa.me/${WHATSAPP_PHONE_NUMBER}`;

export interface ConciergeFaqItem {
  id: string;
  question: string;
  shortLabel: string;
  answer: string;
  actionLabel?: string;
  actionType?: 'shop' | 'blog' | 'visit' | 'custom';
  keywords: string[];
}

export const CONCIERGE_FAQ_ITEMS: ConciergeFaqItem[] = [
  {
    id: 'finishes',
    shortLabel: 'Ring finishes & colours',
    question: 'What titanium finishes and colours are available?',
    answer:
      'We craft our Grade-5 aerospace titanium (Ti-6Al-4V) in ten signature finishes: Natural Titanium, Brushed Titanium, Silver Titanium, Black Titanium (DLC), Graphite Titanium, Rose Gold Finish, Yellow Gold Finish, White Gold Finish, Bronze Titanium Finish, and Warm Champagne. You can preview all ten finishes live on the 3D Hero ring or filter by finish on our Shop All page.',
    actionLabel: 'Browse finishes in Shop All',
    actionType: 'shop',
    keywords: ['finish', 'finishes', 'color', 'colour', 'gold', 'rose', 'black', 'bronze', 'graphite', 'silver', 'brushed'],
  },
  {
    id: 'sizing',
    shortLabel: 'Sizing & free resizing',
    question: 'How does ring sizing and resizing work?',
    answer:
      'Our rings are crafted in standard US sizes 5–9 (with half-sizes and custom sizing available on request). Every piece includes complimentary resizing or re-turning for one full year after delivery, plus lifetime prong and tension checks at our SoHo bench.',
    actionLabel: 'Request custom sizing',
    actionType: 'custom',
    keywords: ['size', 'sizing', 'resize', 'resizing', 'fit', 'finger', 'half'],
  },
  {
    id: 'shipping',
    shortLabel: 'Shipping & returns',
    question: 'What are your shipping times and return policy?',
    answer:
      'Ready-to-ship editions depart overnight via complimentary insured FedEx Priority from our SoHo, New York studio. Made-to-order pieces are hand-set in 2 weeks, and bespoke commissions take 3–5 weeks. Every order includes 30-day complimentary returns and exchanges with a prepaid insured label.',
    actionLabel: 'Explore ready-to-ship pieces',
    actionType: 'shop',
    keywords: ['ship', 'shipping', 'delivery', 'return', 'returns', 'exchange', 'overnight', 'fedex', 'time'],
  },
  {
    id: 'materials',
    shortLabel: 'Why Grade-5 Titanium?',
    question: 'How does Grade-5 Titanium compare to platinum or gold?',
    answer:
      'Grade-5 titanium (Ti-6Al-4V) is 45% lighter than platinum with over three times the tensile strength, 100% hypoallergenic and nickel-free, and naturally resistant to corrosion. Read our full bench metallurgy breakdown in the Editorial Journal.',
    actionLabel: 'Read Titanium vs. Metals guide',
    actionType: 'blog',
    keywords: ['titanium', 'platinum', 'gold', 'metal', 'material', 'weight', 'hypoallergenic', 'allergy', 'durable', 'scratch'],
  },
  {
    id: 'bespoke',
    shortLabel: 'Bespoke commissions',
    question: 'How do bespoke commissions and studio visits work?',
    answer:
      'Begin with a complimentary 30-minute video call or visit our SoHo studio at 48 Mercer Street, Floor 3 (Thu–Sat, 10:00–18:00). We send millimeter-accurate orthographic drawings within 5 days with two rounds of revisions included before forging.',
    actionLabel: 'Book a SoHo visit',
    actionType: 'visit',
    keywords: ['bespoke', 'custom', 'visit', 'soho', 'studio', 'appointment', 'commission', 'diamond', 'stone', 'engrave'],
  },
  {
    id: 'support',
    shortLabel: 'Contact atelier support',
    question: 'How can I reach a jeweller directly?',
    answer:
      'This is our guided Atelier FAQ Concierge (no external live agent is currently connected). For direct bench assistance, email atelier@titaniumandco.com or reserve a private consultation—our SoHo jewellers reply personally within one business day.',
    actionLabel: 'Send a note to the bench',
    actionType: 'visit',
    keywords: ['contact', 'support', 'help', 'human', 'agent', 'email', 'phone', 'atelier', 'order'],
  },
];
