export type TitaniumFinishId = 'natural' | 'brushed' | 'slate' | 'obsidian' | 'champagne';

export interface TitaniumFinish {
  id: TitaniumFinishId;
  name: string;
  spec: string;
  /** Primary PBR metallic albedo hex for the polished solitaire shank & prongs */
  metalHex: number;
  /** Secondary recessed gallery accent hex */
  galleryHex: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  envMapIntensity: number;
  /** CSS metallic swatch gradient for the minimal editorial filter control */
  swatchGradient: string;
  /** Subtle luxury Titanium color-grade veil cast across the Step 06 model stage */
  stageFilterRgba: string;
  /** Subtle ambient rim accent tint */
  rimHex: number;
}

export const TITANIUM_FINISHES: TitaniumFinish[] = [
  {
    id: 'natural',
    name: 'Natural Titanium',
    spec: 'Grade 5 · Mirror Polish',
    metalHex: 0xf4f7fb,
    galleryHex: 0xdfe4ec,
    roughness: 0.065,
    metalness: 0.96,
    clearcoat: 0.72,
    envMapIntensity: 1.98,
    swatchGradient: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #dce3ec 54%, #9aa4b2 100%)',
    stageFilterRgba: 'rgba(226, 234, 246, 0.08)',
    rimHex: 0xeef3fa,
  },
  {
    id: 'brushed',
    name: 'Brushed Silver',
    spec: 'Satin Aerospace Grain',
    metalHex: 0xcbd2dc,
    galleryHex: 0xb1bac7,
    roughness: 0.23,
    metalness: 0.94,
    clearcoat: 0.22,
    envMapIntensity: 1.65,
    swatchGradient: 'radial-gradient(circle at 32% 28%, #eef2f6 0%, #b8c2cf 58%, #778290 100%)',
    stageFilterRgba: 'rgba(186, 202, 224, 0.11)',
    rimHex: 0xd4e0f0,
  },
  {
    id: 'slate',
    name: 'Gunmetal Slate',
    spec: 'PVD Smoked Titanium',
    metalHex: 0x67707d,
    galleryHex: 0x4f5661,
    roughness: 0.135,
    metalness: 0.95,
    clearcoat: 0.55,
    envMapIntensity: 1.85,
    swatchGradient: 'radial-gradient(circle at 32% 28%, #a6b0be 0%, #5b6472 56%, #2f353f 100%)',
    stageFilterRgba: 'rgba(92, 108, 128, 0.16)',
    rimHex: 0xb8c5d6,
  },
  {
    id: 'obsidian',
    name: 'Obsidian Black',
    spec: 'DLC Carbon Titanium',
    metalHex: 0x262a32,
    galleryHex: 0x1b1e24,
    roughness: 0.11,
    metalness: 0.92,
    clearcoat: 0.75,
    envMapIntensity: 1.9,
    swatchGradient: 'radial-gradient(circle at 32% 28%, #646b78 0%, #262a33 54%, #101217 100%)',
    stageFilterRgba: 'rgba(20, 24, 34, 0.22)',
    rimHex: 0x9aa6b8,
  },
  {
    id: 'champagne',
    name: 'Warm Titanium',
    spec: 'Pearl Alloy Finish',
    metalHex: 0xe4d9cb,
    galleryHex: 0xcec0af,
    roughness: 0.08,
    metalness: 0.95,
    clearcoat: 0.65,
    envMapIntensity: 1.88,
    swatchGradient: 'radial-gradient(circle at 32% 28%, #fffaf2 0%, #dcd0bf 56%, #9d8f7e 100%)',
    stageFilterRgba: 'rgba(224, 206, 186, 0.10)',
    rimHex: 0xf7eee3,
  },
];

export function getTitaniumFinish(id: TitaniumFinishId): TitaniumFinish {
  return TITANIUM_FINISHES.find((f) => f.id === id) ?? TITANIUM_FINISHES[0];
}
