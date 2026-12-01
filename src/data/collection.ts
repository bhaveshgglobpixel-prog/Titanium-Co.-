export type ProductFilterGroup = 'All' | 'Rings' | 'Bracelets' | 'Earrings' | 'Necklaces';

export interface CollectionPiece {
  id: string;
  index: string;
  name: string;
  price: number;
  priceFormatted: string;
  category: string;
  filterGroup: Exclude<ProductFilterGroup, 'All'>;
  availability: 'Ready to ship' | 'Made to order';
  leadTime: string;
  subtitle: string;
  image: string;
  material: string;
  stone: string;
  finish: string;
  weight: string;
  description: string;
  sizes: string[];
}

export const COLLECTION_PIECES: CollectionPiece[] = [
  {
    id: 'orbis-signet',
    index: '01',
    name: 'Orbis Signet',
    price: 420,
    priceFormatted: '$420',
    category: 'Ring',
    filterGroup: 'Rings',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Grade-5 titanium · Deep almandine garnet',
    image: '/assets/rings/orbis_rose_gold.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Deep Almandine Garnet · Oval Cabochon-Cut',
    finish: 'Mirror-Polished Natural Titanium',
    weight: '4.4 g',
    description:
      'A fluid dome signet milled from solid Grade 5 titanium, cradling a flush-bezel crimson garnet whose depth mirrors the signature Titanium & Co. burgundy palette.',
    sizes: ['US 5', 'US 6', 'US 7', 'US 8', 'US 9'],
  },
  {
    id: 'vera-cuff',
    index: '02',
    name: 'Vera Cuff',
    price: 360,
    priceFormatted: '$360',
    category: 'Bracelet',
    filterGroup: 'Bracelets',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Grade-5 titanium · 5.5 mm Akoya pearl',
    image: '/assets/aistudio/noa-chain__8__b5158257.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Akoya Saltwater Pearl · 5.5 mm Natural Luster',
    finish: 'High-Gloss Sculpted Silver',
    weight: '11.2 g',
    description:
      'An organic open-silhouette wrist cuff sculpted with liquid tension around a luminous saltwater pearl, engineered for weightless all-day poise.',
    sizes: ['S (6.0")', 'M (6.5")', 'L (7.0")'],
  },
  {
    id: 'mira-line',
    index: '03',
    name: 'Mira Line',
    price: 510,
    priceFormatted: '$510',
    category: 'Bracelet',
    filterGroup: 'Bracelets',
    availability: 'Made to order',
    leadTime: 'Hand-set in 2 weeks',
    subtitle: 'Grade-5 titanium · Continuous brilliant pavé',
    image: '/assets/aistudio/noa-chain__7__67446b22.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Round Brilliant Diamonds · Continuous Pavé Line',
    finish: 'Platinum-Grade Mirror Polish',
    weight: '8.6 g',
    description:
      'An articulated tennis line bracelet balancing featherlight titanium links with unbroken diamond brilliance and a precision concealed box clasp.',
    sizes: ['6.0"', '6.5"', '7.0"'],
  },
  {
    id: 'lyra-hoops',
    index: '04',
    name: 'Lyra Hoops',
    price: 280,
    priceFormatted: '$280',
    category: 'Earrings',
    filterGroup: 'Earrings',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Hollow-form titanium · Featherlight mirror',
    image: '/assets/aistudio/noa-chain__6__d0b621b2.png',
    material: 'Hollow-Form Grade 5 Titanium',
    stone: 'Pure Unadorned Metal Architecture',
    finish: 'Hand-Lapped Mirror Finish',
    weight: '3.1 g pair',
    description:
      'Architectural oval hoops tapered from whisper-thin click closures to bold, sculptural bases—impossibly light on the ear with mirror-like light return.',
    sizes: ['One Size · 28 mm'],
  },
  {
    id: 'solis-pendant',
    index: '05',
    name: 'Solis Pendant',
    price: 390,
    priceFormatted: '$390',
    category: 'Necklace',
    filterGroup: 'Necklaces',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Grade-5 titanium · Floating bezel solitaire',
    image: '/assets/aistudio/noa-chain__5__c5368a2f.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Bezel-Set Round Brilliant Solitaire',
    finish: 'Mirror-Polished Fine Cable Chain',
    weight: '3.9 g',
    description:
      'A suspended circular halo framing a single floating diamond at its southern meridian, hanging from a diamond-cut titanium chain.',
    sizes: ['16"', '18"', '20"'],
  },
  {
    id: 'noa-chain',
    index: '06',
    name: 'Noa Chain',
    price: 480,
    priceFormatted: '$480',
    category: 'Bracelet',
    filterGroup: 'Bracelets',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Solid titanium links · Sculpted oval clasp',
    image: '/assets/aistudio/noa-chain__1__e11d4220.png',
    material: 'Solid Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Pure Sculpted Interlocking Links',
    finish: 'Hand-Polished Liquid Mirror',
    weight: '12.4 g',
    description:
      'Substantial hand-finished oval titanium links engineered with a custom articulated lobster clasp—bold architectural volume at half the weight of steel.',
    sizes: ['S (6.5")', 'M (7.0")', 'L (7.5")'],
  },
  {
    id: 'rhea-wave',
    index: '07',
    name: 'Rhea Wave',
    price: 340,
    priceFormatted: '$340',
    category: 'Ring',
    filterGroup: 'Rings',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Solid titanium billet · Sculpted liquid band',
    image: '/assets/rings/rhea_yellow_gold.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Pure Sculpted Liquid Metal',
    finish: 'High-Luster Mirror Polish',
    weight: '3.4 g',
    description:
      'Inspired by arrested motion, a continuous undulating band carved from a single billet of titanium with an ergonomic court-fit interior.',
    sizes: ['US 5', 'US 6', 'US 7', 'US 8', 'US 9'],
  },
  {
    id: 'aster-stone',
    index: '08',
    name: 'Aster Stone',
    price: 460,
    priceFormatted: '$460',
    category: 'Ring',
    filterGroup: 'Rings',
    availability: 'Made to order',
    leadTime: 'Hand-set in 2 weeks',
    subtitle: 'Grade-5 titanium · Ceylon blue sapphire',
    image: '/assets/rings/aster_white_gold.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Ceylon Royal Blue Sapphire · Oval Cut',
    finish: 'Mirror-Polished Split-Shank',
    weight: '4.1 g',
    description:
      'Twin fluid titanium ribbons part gracefully around a deep velvety blue sapphire, capturing light from every angle along its split-shank profile.',
    sizes: ['US 5', 'US 6', 'US 7', 'US 8', 'US 9'],
  },
];

/**
 * High-Resolution Transparent PNG Signature Collection for the Hero-adjacent
 * Horizontal Left-to-Right Museum Showcase (8 studio pieces: Rings, Bracelets, Hoops & Pendant).
 */
export const SIGNATURE_RING_SHOWCASE: CollectionPiece[] = COLLECTION_PIECES;


