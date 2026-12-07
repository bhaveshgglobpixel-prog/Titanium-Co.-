import { TitaniumFinishId } from './titaniumFinishes';

export type ProductFilterGroup = 'All' | 'Rings' | 'Bracelets' | 'Earrings' | 'Necklaces';

export type SelectionFor = "Women's Collection" | "Men's Collection" | 'Unisex';

export type CollectionLine =
  | 'Signature Collection'
  | 'Fine Stones'
  | 'Sculpted Metal'
  | 'Diamond Line';

export type RingStyle = 'Signet' | 'Sculpted Band' | 'Gemstone Solitaire' | 'None';

export interface CollectionPiece {
  id: string;
  sku: string;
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
  /** E-commerce filtering & variant attributes */
  collection: CollectionLine;
  selectionFor: SelectionFor[];
  ringStyle: RingStyle;
  materialFinishTag: string;
  colourLabel: string;
  colourHex: string;
  availableFinishes: TitaniumFinishId[];
  mustHave: boolean;
  isNew: boolean;
  releaseOrder: number;
}

export const COLLECTION_PIECES: CollectionPiece[] = [
  {
    id: 'orbis-signet',
    sku: 'TC-RNG-001',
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
    finish: 'Rose Gold PVD over Mirror Titanium',
    weight: '4.4 g',
    description:
      'A fluid dome signet milled from solid Grade 5 titanium, cradling a flush-bezel crimson garnet whose depth mirrors the signature Titanium & Co. burgundy palette.',
    sizes: ['US 5', 'US 6', 'US 7', 'US 8', 'US 9'],
    collection: 'Signature Collection',
    selectionFor: ["Women's Collection", "Men's Collection", 'Unisex'],
    ringStyle: 'Signet',
    materialFinishTag: 'Rose Gold Finish',
    colourLabel: 'Rose Gold',
    colourHex: '#D8A088',
    availableFinishes: ['rose-gold', 'natural', 'yellow-gold', 'obsidian'],
    mustHave: true,
    isNew: false,
    releaseOrder: 5,
  },
  {
    id: 'vera-cuff',
    sku: 'TC-BRC-002',
    index: '02',
    name: 'Vera Cuff',
    price: 360,
    priceFormatted: '$360',
    category: 'Bracelet',
    filterGroup: 'Bracelets',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Grade-5 titanium · 5.5 mm Akoya pearl',
    image: '/assets/collection/vera_cuff_yellow_gold.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Akoya Saltwater Pearl · 5.5 mm Natural Luster',
    finish: '18K Yellow Gold PVD Sculpted Mirror',
    weight: '11.2 g',
    description:
      'An organic open-silhouette wrist cuff sculpted with liquid tension around a luminous saltwater pearl, engineered for weightless all-day poise.',
    sizes: ['S (6.0")', 'M (6.5")', 'L (7.0")'],
    collection: 'Fine Stones',
    selectionFor: ["Women's Collection"],
    ringStyle: 'None',
    materialFinishTag: 'Yellow Gold Finish',
    colourLabel: 'Yellow Gold',
    colourHex: '#DFB65D',
    availableFinishes: ['yellow-gold', 'natural', 'rose-gold', 'white-gold'],
    mustHave: true,
    isNew: true,
    releaseOrder: 8,
  },
  {
    id: 'mira-line',
    sku: 'TC-BRC-003',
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
    collection: 'Diamond Line',
    selectionFor: ["Women's Collection", 'Unisex'],
    ringStyle: 'None',
    materialFinishTag: 'Natural Titanium',
    colourLabel: 'Silver Titanium',
    colourHex: '#D5DCE6',
    availableFinishes: ['natural', 'white-gold', 'silver', 'yellow-gold'],
    mustHave: true,
    isNew: true,
    releaseOrder: 7,
  },
  {
    id: 'lyra-hoops',
    sku: 'TC-EAR-004',
    index: '04',
    name: 'Lyra Hoops',
    price: 280,
    priceFormatted: '$280',
    category: 'Earrings',
    filterGroup: 'Earrings',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Hollow-form titanium · Featherlight mirror',
    image: '/assets/collection/lyra_hoops_rose_gold.png',
    material: 'Hollow-Form Grade 5 Titanium',
    stone: 'Pure Unadorned Metal Architecture',
    finish: 'Hand-Lapped Rose Gold Mirror Finish',
    weight: '3.1 g pair',
    description:
      'Architectural oval hoops tapered from whisper-thin click closures to bold, sculptural bases—impossibly light on the ear with mirror-like light return.',
    sizes: ['One Size · 28 mm'],
    collection: 'Sculpted Metal',
    selectionFor: ["Women's Collection"],
    ringStyle: 'None',
    materialFinishTag: 'Rose Gold Finish',
    colourLabel: 'Rose Gold',
    colourHex: '#D8A088',
    availableFinishes: ['rose-gold', 'yellow-gold', 'natural', 'silver'],
    mustHave: false,
    isNew: false,
    releaseOrder: 4,
  },
  {
    id: 'solis-pendant',
    sku: 'TC-NCK-005',
    index: '05',
    name: 'Solis Pendant',
    price: 390,
    priceFormatted: '$390',
    category: 'Necklace',
    filterGroup: 'Necklaces',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Grade-5 titanium · Floating bezel solitaire',
    image: '/assets/collection/solis_pendant_yellow_gold.png',
    material: 'Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Bezel-Set Round Brilliant Solitaire',
    finish: '18K Yellow Gold Fine Cable Chain',
    weight: '3.9 g',
    description:
      'A suspended circular halo framing a single floating diamond at its southern meridian, hanging from a diamond-cut titanium chain.',
    sizes: ['16"', '18"', '20"'],
    collection: 'Diamond Line',
    selectionFor: ["Women's Collection", 'Unisex'],
    ringStyle: 'None',
    materialFinishTag: 'Yellow Gold Finish',
    colourLabel: 'Yellow Gold',
    colourHex: '#DFB65D',
    availableFinishes: ['yellow-gold', 'white-gold', 'rose-gold', 'natural'],
    mustHave: true,
    isNew: false,
    releaseOrder: 3,
  },
  {
    id: 'noa-chain',
    sku: 'TC-BRC-006',
    index: '06',
    name: 'Noa Chain',
    price: 480,
    priceFormatted: '$480',
    category: 'Bracelet',
    filterGroup: 'Bracelets',
    availability: 'Ready to ship',
    leadTime: 'Ships overnight from NY',
    subtitle: 'Solid titanium links · Sculpted oval clasp',
    image: '/assets/collection/noa_chain_rose_gold.png',
    material: 'Solid Grade 5 Aerospace Titanium (Ti-6Al-4V)',
    stone: 'Pure Sculpted Interlocking Links',
    finish: 'Hand-Polished Rose Gold Liquid Mirror',
    weight: '12.4 g',
    description:
      'Substantial hand-finished oval titanium links engineered with a custom articulated lobster clasp—bold architectural volume at half the weight of steel.',
    sizes: ['S (6.5")', 'M (7.0")', 'L (7.5")'],
    collection: 'Sculpted Metal',
    selectionFor: ["Men's Collection", "Women's Collection", 'Unisex'],
    ringStyle: 'None',
    materialFinishTag: 'Rose Gold Finish',
    colourLabel: 'Rose Gold',
    colourHex: '#D8A088',
    availableFinishes: ['rose-gold', 'natural', 'graphite', 'obsidian'],
    mustHave: false,
    isNew: true,
    releaseOrder: 6,
  },
  {
    id: 'rhea-wave',
    sku: 'TC-RNG-007',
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
    finish: '18K Yellow Gold High-Luster Polish',
    weight: '3.4 g',
    description:
      'Inspired by arrested motion, a continuous undulating band carved from a single billet of titanium with an ergonomic court-fit interior.',
    sizes: ['US 5', 'US 6', 'US 7', 'US 8', 'US 9'],
    collection: 'Sculpted Metal',
    selectionFor: ["Women's Collection", "Men's Collection", 'Unisex'],
    ringStyle: 'Sculpted Band',
    materialFinishTag: 'Yellow Gold Finish',
    colourLabel: 'Yellow Gold',
    colourHex: '#DFB65D',
    availableFinishes: ['yellow-gold', 'brushed', 'natural', 'bronze', 'obsidian'],
    mustHave: true,
    isNew: false,
    releaseOrder: 2,
  },
  {
    id: 'aster-stone',
    sku: 'TC-RNG-008',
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
    finish: 'Rhodium White Gold Mirror Split-Shank',
    weight: '4.1 g',
    description:
      'Twin fluid titanium ribbons part gracefully around a deep velvety blue sapphire, capturing light from every angle along its split-shank profile.',
    sizes: ['US 5', 'US 6', 'US 7', 'US 8', 'US 9'],
    collection: 'Fine Stones',
    selectionFor: ["Women's Collection"],
    ringStyle: 'Gemstone Solitaire',
    materialFinishTag: 'White Gold Finish',
    colourLabel: 'White Gold',
    colourHex: '#ECEAE3',
    availableFinishes: ['white-gold', 'natural', 'silver', 'rose-gold'],
    mustHave: true,
    isNew: true,
    releaseOrder: 9,
  },
];

/**
 * High-Resolution Transparent PNG Signature Collection for the Hero-adjacent
 * Horizontal Left-to-Right Museum Showcase (8 studio pieces: Rings, Bracelets, Hoops & Pendant).
 */
export const SIGNATURE_RING_SHOWCASE: CollectionPiece[] = COLLECTION_PIECES;

export function getPieceById(id: string): CollectionPiece | undefined {
  return COLLECTION_PIECES.find((p) => p.id === id);
}
