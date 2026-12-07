import { StoryChapter } from '../types/experience';

/**
 * 5-Step Continuous Vertical Solitaire-to-Hand Storytelling Sequence:
 * 01 -> Hero Emergence (Upright vertical solitaire right, text left)
 * 02 -> Cathedral Architecture (Upright ring glides down-left, text right)
 * 03 -> Macro Brilliance Study (Ultra-close crown & 4-prong tulip basket right, text left)
 * 04 -> The Human Reveal (Bare hand rises seamlessly; same 3D solitaire shrinks & slides up finger)
 * 05 -> Final Hero Frame (Solitaire seated naturally on model's bare ring finger — TITANIUM. REDEFINED.)
 */
export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'emergence',
    index: '01',
    label: 'The Reveal',
    headline: 'FORM, IN MOTION.',
    subtitle: 'A mirror-polished solitaire rising upright from shadow, crowned with pure architectural brilliance.',
    detail: 'Polished Titanium · 4-Prong Cathedral Solitaire',
    range: [0.0, 0.17],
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
    range: [0.18, 0.36],
    anchorProgress: 0.26,
    alignment: 'right',
  },
  {
    id: 'detail',
    index: '03',
    label: 'Macro Craft',
    headline: 'EVERY DETAIL MATTERS.',
    subtitle: 'Four hand-finished tulip claw prongs cradle a fifty-eight-facet round brilliant diamond for uninterrupted fire.',
    detail: '58-Facet Round Brilliant · Sculpted V-Tulip Basket',
    range: [0.37, 0.56],
    anchorProgress: 0.45,
    alignment: 'left',
  },
  {
    id: 'worn',
    index: '04',
    label: 'The Human Reveal',
    headline: 'MADE TO BE WORN.',
    subtitle: 'Descending smoothly to true scale, the solitaire glides over the fingertip and settles naturally upon the hand.',
    detail: 'True-to-Scale Fit · Seamless Skin Integration',
    range: [0.64, 0.82],
    anchorProgress: 0.74,
    alignment: 'left',
  },
  {
    id: 'redefined',
    index: '05',
    label: 'Final Frame',
    headline: 'TITANIUM. REDEFINED.',
    subtitle: 'A quiet statement of brilliance, purity and enduring poise.',
    detail: 'Titanium & Co. · Cathedral Solitaire Edition',
    range: [0.83, 1.0],
    anchorProgress: 0.96,
    alignment: 'left',
    isFinalHero: true,
  },
];
