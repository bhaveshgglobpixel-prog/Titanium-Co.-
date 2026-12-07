export type TitaniumFinishId =
  | 'natural'
  | 'brushed'
  | 'silver'
  | 'obsidian'
  | 'graphite'
  | 'rose-gold'
  | 'yellow-gold'
  | 'white-gold'
  | 'bronze'
  | 'champagne';

export interface TitaniumFinish {
  id: TitaniumFinishId;
  name: string;
  shortName: string;
  spec: string;
  /** Primary PBR metallic albedo hex for the solitaire shank & prongs */
  metalHex: number;
  /** Secondary recessed gallery accent hex */
  galleryHex: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  anisotropy: number;
  envMapIntensity: number;
  /** Realistic metallic radial swatch gradient for circular colour swatches */
  swatchGradient: string;
  /** Subtle sheen ring tint */
  swatchBorder: string;
}

export const TITANIUM_FINISHES: TitaniumFinish[] = [
  {
    id: 'natural',
    name: 'Natural Titanium',
    shortName: 'Natural',
    spec: 'Grade 5 · Mirror Polish',
    metalHex: 0xdbe0e8,
    galleryHex: 0xc2c9d4,
    roughness: 0.085,
    metalness: 0.96,
    clearcoat: 0.68,
    anisotropy: 0.25,
    envMapIntensity: 1.95,
    swatchGradient:
      'radial-gradient(circle at 30% 26%, #ffffff 0%, #d4dbe4 48%, #8f98a6 88%, #6e7785 100%)',
    swatchBorder: '#c6ced9',
  },
  {
    id: 'brushed',
    name: 'Brushed Titanium',
    shortName: 'Brushed',
    spec: 'Satin Aerospace Grain',
    metalHex: 0xc2c9d4,
    galleryHex: 0xa6aebc,
    roughness: 0.27,
    metalness: 0.94,
    clearcoat: 0.16,
    anisotropy: 0.92,
    envMapIntensity: 1.62,
    swatchGradient:
      'linear-gradient(135deg, #e7ecf2 0%, #aeb7c4 45%, #c9d1dc 62%, #757f8e 100%)',
    swatchBorder: '#a6b0bd',
  },
  {
    id: 'silver',
    name: 'Silver Titanium',
    shortName: 'Silver',
    spec: 'High-Luster Bright Alloy',
    metalHex: 0xf4f7fc,
    galleryHex: 0xdfe5ef,
    roughness: 0.055,
    metalness: 0.98,
    clearcoat: 0.82,
    anisotropy: 0.15,
    envMapIntensity: 2.12,
    swatchGradient:
      'radial-gradient(circle at 28% 24%, #ffffff 0%, #eef2f8 46%, #b8c2d0 86%, #8d97a6 100%)',
    swatchBorder: '#e2e8f0',
  },
  {
    id: 'obsidian',
    name: 'Black Titanium',
    shortName: 'Black',
    spec: 'DLC Carbon Titanium',
    metalHex: 0x22262e,
    galleryHex: 0x161920,
    roughness: 0.125,
    metalness: 0.93,
    clearcoat: 0.72,
    anisotropy: 0.35,
    envMapIntensity: 1.85,
    swatchGradient:
      'radial-gradient(circle at 30% 26%, #5c6473 0%, #242832 52%, #0e1015 92%, #08090c 100%)',
    swatchBorder: '#474e5c',
  },
  {
    id: 'graphite',
    name: 'Graphite Titanium',
    shortName: 'Graphite',
    spec: 'PVD Smoked Graphite',
    metalHex: 0x5c6472,
    galleryHex: 0x454c57,
    roughness: 0.175,
    metalness: 0.95,
    clearcoat: 0.44,
    anisotropy: 0.65,
    envMapIntensity: 1.82,
    swatchGradient:
      'radial-gradient(circle at 30% 26%, #9ea7b6 0%, #565e6d 54%, #2c313b 94%)',
    swatchBorder: '#798291',
  },
  {
    id: 'rose-gold',
    name: 'Rose Gold Finish',
    shortName: 'Rose Gold',
    spec: '18K Rose Gold PVD · Ti-6Al-4V',
    metalHex: 0xe4b29c,
    galleryHex: 0xc9927a,
    roughness: 0.085,
    metalness: 0.97,
    clearcoat: 0.68,
    anisotropy: 0.28,
    envMapIntensity: 2.02,
    swatchGradient:
      'radial-gradient(circle at 30% 26%, #ffede4 0%, #e1a890 48%, #a66a54 90%, #7d4a38 100%)',
    swatchBorder: '#d8a088',
  },
  {
    id: 'yellow-gold',
    name: 'Yellow Gold Finish',
    shortName: 'Yellow Gold',
    spec: '18K Yellow Gold PVD · Ti-6Al-4V',
    metalHex: 0xeac675,
    galleryHex: 0xcda451,
    roughness: 0.08,
    metalness: 0.98,
    clearcoat: 0.72,
    anisotropy: 0.22,
    envMapIntensity: 2.08,
    swatchGradient:
      'radial-gradient(circle at 30% 26%, #fff6d8 0%, #e4bc62 48%, #9f7929 90%, #765617 100%)',
    swatchBorder: '#d9b25a',
  },
  {
    id: 'white-gold',
    name: 'White Gold Finish',
    shortName: 'White Gold',
    spec: 'Rhodium White Gold · Ti-6Al-4V',
    metalHex: 0xf0eee9,
    galleryHex: 0xd9d5cd,
    roughness: 0.06,
    metalness: 0.97,
    clearcoat: 0.84,
    anisotropy: 0.14,
    envMapIntensity: 2.1,
    swatchGradient:
      'radial-gradient(circle at 28% 24%, #ffffff 0%, #eceae3 50%, #bcb8ae 90%, #969188 100%)',
    swatchBorder: '#dcd8cf',
  },
  {
    id: 'bronze',
    name: 'Bronze Titanium Finish',
    shortName: 'Bronze',
    spec: 'Architectural Bronze PVD',
    metalHex: 0xb08056,
    galleryHex: 0x8a5f3b,
    roughness: 0.19,
    metalness: 0.95,
    clearcoat: 0.36,
    anisotropy: 0.72,
    envMapIntensity: 1.84,
    swatchGradient:
      'radial-gradient(circle at 30% 26%, #e7c5a1 0%, #a9774d 50%, #644123 92%, #472c15 100%)',
    swatchBorder: '#9d7048',
  },
  {
    id: 'champagne',
    name: 'Warm Titanium',
    shortName: 'Champagne',
    spec: 'Pearl Alloy Finish',
    metalHex: 0xe4d7c5,
    galleryHex: 0xcabaa5,
    roughness: 0.095,
    metalness: 0.96,
    clearcoat: 0.62,
    anisotropy: 0.3,
    envMapIntensity: 1.92,
    swatchGradient:
      'radial-gradient(circle at 30% 26%, #fffaf2 0%, #dcd0bf 54%, #9c8d7a 94%)',
    swatchBorder: '#cfc2b0',
  },
];

export function getTitaniumFinish(id: TitaniumFinishId): TitaniumFinish {
  return TITANIUM_FINISHES.find((f) => f.id === id) ?? TITANIUM_FINISHES[0];
}
