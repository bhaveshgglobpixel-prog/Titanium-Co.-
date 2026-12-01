export type BrandThemeId = 'burgundy' | 'espresso' | 'charcoal';

export interface BrandTheme {
  id: BrandThemeId;
  name: string;
  hex: string;
  rgb: [number, number, number];
  hexNum: number;
  bounceHexNum: number;
  underBounceHexNum: number;
}

export const BRAND_THEME_STORAGE_KEY = 'titanium-brand-theme';
export const DEFAULT_BRAND_THEME: BrandThemeId = 'burgundy';

export const BRAND_THEMES: readonly BrandTheme[] = [
  {
    id: 'burgundy',
    name: 'Burgundy',
    hex: '#311521',
    rgb: [49, 21, 33],
    hexNum: 0x311521,
    bounceHexNum: 0x522539,
    underBounceHexNum: 0x883b58,
  },
  {
    id: 'espresso',
    name: 'Bronze',
    hex: '#3E2205',
    rgb: [62, 34, 5],
    hexNum: 0x3e2205,
    bounceHexNum: 0x63370a,
    underBounceHexNum: 0x9c5a18,
  },
  {
    id: 'charcoal',
    name: 'Charcoal',
    hex: '#212121',
    rgb: [33, 33, 33],
    hexNum: 0x212121,
    bounceHexNum: 0x3b3b3b,
    underBounceHexNum: 0x606060,
  },
] as const;

export function isBrandThemeId(value: unknown): value is BrandThemeId {
  return value === 'burgundy' || value === 'espresso' || value === 'charcoal';
}

export function getBrandTheme(id: BrandThemeId): BrandTheme {
  return BRAND_THEMES.find((t) => t.id === id) ?? BRAND_THEMES[0];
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
