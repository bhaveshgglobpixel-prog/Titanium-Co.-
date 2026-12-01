import { StoryChapter } from '../types/experience';

/**
 * 6-Step Continuous Vertical Solitaire-to-Hand Storytelling Sequence:
 * 01 -> Hero Emergence (Upright vertical solitaire right, text left)
 * 02 -> Cathedral Architecture (Upright ring glides down-left, text right)
 * 03 -> Macro Brilliance Study (Ultra-close crown & 4-prong tulip basket right, text left)
 * 04 -> Sculpted Comfort Interior (Side profile & anatomical shank left, text right)
 * 05 -> The Human Reveal (Bare hand rises seamlessly on #311521; same 3D solitaire shrinks & slides up finger)
 * 06 -> Final Hero Frame (Solitaire seated naturally on model's bare ring finger — TITANIUM. REDEFINED.)
 */
export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'emergence',
    index: '01',
    label: 'The Reveal',
    headline: 'FORM, IN MOTION.',
    subtitle: 'A mirror-polished solitaire rising upright from shadow, crowned with pure architectural brilliance.',
    detail: 'Polished Titanium · 4-Prong Cathedral Solitaire',
    range: [0.0, 0.16],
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
    range: [0.17, 0.33],
    anchorProgress: 0.25,
    alignment: 'right',
  },
  {
    id: 'detail',
    index: '03',
    label: 'Macro Craft',
    headline: 'EVERY DETAIL MATTERS.',
    subtitle: 'Four hand-finished tulip claw prongs cradle a fifty-eight-facet round brilliant diamond for uninterrupted fire.',
    detail: '58-Facet Round Brilliant · Sculpted V-Tulip Basket',
    range: [0.34, 0.49],
    anchorProgress: 0.42,
    alignment: 'left',
  },
  {
    id: 'sculpted',
    index: '04',
    label: 'Sculpted Interior',
    headline: 'WEIGHTLESS PRECISION.',
    subtitle: 'A seamless comfort-fit interior arch engineered to slip gently over the knuckle and rest effortlessly on skin.',
    detail: 'Anatomical Court Interior · Hypoallergenic Mirror Polish',
    range: [0.5, 0.65],
    anchorProgress: 0.58,
    alignment: 'right',
  },
  {
    id: 'worn',
    index: '05',
    label: 'The Human Reveal',
    headline: 'MADE TO BE WORN.',
    subtitle: 'Descending smoothly to true scale, the solitaire glides over the fingertip and settles naturally upon the hand.',
    detail: 'True-to-Scale Fit · Seamless Skin Integration',
    range: [0.66, 0.82],
    anchorProgress: 0.74,
    alignment: 'left',
  },
  {
    id: 'redefined',
    index: '06',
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
