import { StoryChapter } from '../types/experience';

/**
 * 3-Step Continuous Vertical Solitaire-to-Hand Storytelling Sequence:
 * 01 -> Hero Emergence (Upright vertical solitaire right, text left)
 * 02 -> Cathedral Architecture (Upright ring glides down-left, text right)
 * 03 -> Final Hero Frame (Solitaire seated naturally on model's bare ring finger — TITANIUM. REDEFINED.)
 */
export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'emergence',
    index: '01',
    label: 'The Reveal',
    headline: 'FORM, IN MOTION.',
    subtitle: 'A mirror-polished solitaire rising upright from shadow, crowned with pure architectural brilliance.',
    detail: 'Polished Titanium · 4-Prong Cathedral Solitaire',
    range: [0.0, 0.21],
    anchorProgress: 0.06,
    alignment: 'left',
  },
  {
    id: 'architecture',
    index: '02',
    label: 'The Architecture',
    headline: 'ENGINEERED BY DESIGN.',
    subtitle: 'Twin sculpted cathedral arches elevate the stone in open light, balancing delicate height with enduring strength.',
    detail: 'Open Gallery Bridge · Tapered Comfort Shank',
    range: [0.22, 0.32],
    anchorProgress: 0.28,
    alignment: 'right',
  },
  {
    id: 'redefined',
    index: '03',
    label: 'Final Frame',
    headline: 'TITANIUM. REDEFINED.',
    subtitle: 'A quiet statement of brilliance, purity and enduring poise.',
    detail: 'Titanium & Co. · Cathedral Solitaire Edition',
    range: [0.35, 1.0],
    anchorProgress: 0.64,
    alignment: 'left',
    isFinalHero: true,
  },
];
