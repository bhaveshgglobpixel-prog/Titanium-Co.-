export type BrandThemeId =
  | 'plum'
  | 'burgundy'
  | 'brown'
  | 'skyblue'
  | 'butter'
  | 'lemon'
  | 'violet'
  | 'celadon';

export interface BrandTheme {
  id: BrandThemeId;
  name: string;
  hex: string;
  secondaryHex: string;
  rgb: [number, number, number];
  hexNum: number;
  bounceHexNum: number;
  underBounceHexNum: number;
  tone: 'dark' | 'light';
  ink: string;
  showSplitSwatch?: boolean;
}

export const BRAND_THEME_STORAGE_KEY = 'titanium-brand-theme-v2';
export const DEFAULT_BRAND_THEME: BrandThemeId = 'brown';

/**
 * Full brand theme palette:
 * - 01: Orchid Purple (#6D3674) with Peach (#F6B79B)
 * - 02: Burgundy (#47121E) with Vanilla Cream (#F5EFC6)
 * - 03: Chocolate Brown (#4C2821) with Sky Blue (#B8CBE1)
 * - 04: Deep Aubergine (#2A1029) with Butter Yellow (#F2EBA8)
 * - 05: Wine Red (#650D18) with Lemon Chiffon (#FFF8CA)
 * - 06: Violet (#2A1E38), Bone (#F1EDE4), Lilac (#D9D0E3), Titanium Grey (#8F8E96) & Bronze (#A97E3E)
 * - 07: Celadon Sage (#B8D1BE) with Pure White (#FFFFFF)
 */
export const BRAND_THEMES: readonly BrandTheme[] = [
  {
    id: 'plum',
    name: 'Orchid Purple & Peach',
    hex: '#6D3674',
    secondaryHex: '#F6B79B',
    rgb: [109, 54, 116],
    hexNum: 0x6d3674,
    bounceHexNum: 0x894991,
    underBounceHexNum: 0xa4629c,
    tone: 'dark',
    ink: '#F6B79B',
    showSplitSwatch: true,
  },
  {
    id: 'burgundy',
    name: 'Burgundy & Vanilla Cream',
    hex: '#47121E',
    secondaryHex: '#F5EFC6',
    rgb: [71, 18, 30],
    hexNum: 0x47121e,
    bounceHexNum: 0x671e2f,
    underBounceHexNum: 0x8f3749,
    tone: 'dark',
    ink: '#F5EFC6',
    showSplitSwatch: true,
  },
  {
    id: 'skyblue',
    name: 'Chocolate Brown & Sky Blue',
    hex: '#4C2821',
    secondaryHex: '#B8CBE1',
    rgb: [76, 40, 33],
    hexNum: 0x4c2821,
    bounceHexNum: 0x63352b,
    underBounceHexNum: 0x7a473c,
    tone: 'dark',
    ink: '#B8CBE1',
    showSplitSwatch: true,
  },
  {
    id: 'butter',
    name: 'Deep Aubergine & Butter Yellow',
    hex: '#2A1029',
    secondaryHex: '#F2EBA8',
    rgb: [42, 16, 41],
    hexNum: 0x2a1029,
    bounceHexNum: 0x431c41,
    underBounceHexNum: 0x612b5e,
    tone: 'dark',
    ink: '#F2EBA8',
    showSplitSwatch: true,
  },
  {
    id: 'lemon',
    name: 'Wine Red & Lemon Chiffon',
    hex: '#650D18',
    secondaryHex: '#FFF8CA',
    rgb: [101, 13, 24],
    hexNum: 0x650d18,
    bounceHexNum: 0x841624,
    underBounceHexNum: 0xa12636,
    tone: 'dark',
    ink: '#FFF8CA',
    showSplitSwatch: true,
  },
  {
    id: 'violet',
    name: 'Violet, Bone & Bronze',
    hex: '#2A1E38',
    secondaryHex: '#F1EDE4',
    rgb: [42, 30, 56],
    hexNum: 0x2a1e38,
    bounceHexNum: 0x3e2d52,
    underBounceHexNum: 0x8f8e96,
    tone: 'dark',
    ink: '#F1EDE4',
    showSplitSwatch: true,
  },
  {
    id: 'celadon',
    name: 'Celadon Sage & White',
    hex: '#B8D1BE',
    secondaryHex: '#FFFFFF',
    rgb: [184, 209, 190],
    hexNum: 0xb8d1be,
    bounceHexNum: 0xd4e5d8,
    underBounceHexNum: 0xeaf2ec,
    tone: 'light',
    ink: '#1D2F24',
    showSplitSwatch: true,
  },
] as const;

const DEFAULT_FALLBACK_THEME: BrandTheme = {
  id: 'brown',
  name: 'Chocolate Brown',
  hex: '#4C2821',
  secondaryHex: '#B8CBE1',
  rgb: [76, 40, 33],
  hexNum: 0x4c2821,
  bounceHexNum: 0x63352b,
  underBounceHexNum: 0x7a473c,
  tone: 'dark',
  ink: '#B8CBE1',
  showSplitSwatch: false,
};

export function isBrandThemeId(value: unknown): value is BrandThemeId {
  return (
    value === 'plum' ||
    value === 'burgundy' ||
    value === 'brown' ||
    value === 'skyblue' ||
    value === 'butter' ||
    value === 'lemon' ||
    value === 'violet' ||
    value === 'celadon'
  );
}

export function getBrandTheme(id: BrandThemeId): BrandTheme {
  if (id === 'brown') return DEFAULT_FALLBACK_THEME;
  return BRAND_THEMES.find((t) => t.id === id) ?? DEFAULT_FALLBACK_THEME;
}

export function readStoredBrandTheme(): BrandThemeId {
  if (typeof window === 'undefined') return DEFAULT_BRAND_THEME;
  try {
    const stored = window.localStorage.getItem(BRAND_THEME_STORAGE_KEY);
    return isBrandThemeId(stored) ? stored : DEFAULT_BRAND_THEME;
  } catch {
    return DEFAULT_BRAND_THEME;
  }
}

export function applyBrandThemeToDocument(id: BrandThemeId): void {
  if (typeof document === 'undefined') return;
  const theme = getBrandTheme(id);
  document.documentElement.dataset.theme = theme.id;
  document.documentElement.dataset.themeTone = theme.tone;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.hex);
  }
  try {
    window.localStorage.setItem(BRAND_THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage restrictions in private contexts
  }
}
