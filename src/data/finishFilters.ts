import { TitaniumFinishId } from './titaniumFinishes';

/**
 * Calibrated CSS filters so selecting any Titanium Finish swatch immediately
 * updates the displayed studio product image while keeping pure white backgrounds
 * seamless with mix-blend-multiply.
 */
const NATIVE_FINISH_BY_PIECE: Record<string, TitaniumFinishId> = {
  'orbis-signet': 'rose-gold',
  'vera-cuff': 'yellow-gold',
  'mira-line': 'natural',
  'lyra-hoops': 'rose-gold',
  'solis-pendant': 'yellow-gold',
  'noa-chain': 'rose-gold',
  'rhea-wave': 'yellow-gold',
  'aster-stone': 'white-gold',
};

const FINISH_FILTER_FROM_GOLD: Record<TitaniumFinishId, string> = {
  'natural': 'grayscale(0.95) brightness(1.04) contrast(1.06)',
  'brushed': 'grayscale(0.96) brightness(0.95) contrast(0.94)',
  'silver': 'grayscale(1) brightness(1.16) contrast(1.14)',
  'obsidian': 'grayscale(0.94) brightness(0.45) contrast(1.48)',
  'graphite': 'grayscale(0.92) brightness(0.68) contrast(1.26)',
  'rose-gold': 'hue-rotate(-24deg) saturate(1.16) brightness(0.98) contrast(1.03)',
  'yellow-gold': 'none',
  'white-gold': 'grayscale(0.88) brightness(1.13) contrast(1.08)',
  'bronze': 'sepia(0.55) hue-rotate(-18deg) saturate(1.22) brightness(0.76) contrast(1.18)',
  'champagne': 'saturate(0.48) brightness(1.06) contrast(0.98)',
};

const FINISH_FILTER_FROM_ROSE: Record<TitaniumFinishId, string> = {
  'natural': 'grayscale(0.94) brightness(1.05) contrast(1.06)',
  'brushed': 'grayscale(0.96) brightness(0.94) contrast(0.94)',
  'silver': 'grayscale(1) brightness(1.15) contrast(1.14)',
  'obsidian': 'grayscale(0.94) brightness(0.44) contrast(1.48)',
  'graphite': 'grayscale(0.92) brightness(0.68) contrast(1.26)',
  'rose-gold': 'none',
  'yellow-gold': 'hue-rotate(28deg) saturate(1.36) brightness(1.06) contrast(1.04)',
  'white-gold': 'grayscale(0.9) brightness(1.13) contrast(1.08)',
  'bronze': 'sepia(0.48) hue-rotate(-8deg) saturate(1.28) brightness(0.76) contrast(1.18)',
  'champagne': 'hue-rotate(16deg) saturate(0.5) brightness(1.06)',
};

const FINISH_FILTER_FROM_NEUTRAL: Record<TitaniumFinishId, string> = {
  'natural': 'none',
  'brushed': 'grayscale(0.25) brightness(0.93) contrast(0.92)',
  'silver': 'brightness(1.1) contrast(1.12)',
  'obsidian': 'grayscale(0.9) brightness(0.44) contrast(1.48)',
  'graphite': 'grayscale(0.88) brightness(0.68) contrast(1.25)',
  'rose-gold': 'sepia(0.58) hue-rotate(-34deg) saturate(1.75) brightness(0.98) contrast(1.04)',
  'yellow-gold': 'sepia(0.78) hue-rotate(8deg) saturate(2.15) brightness(1.03) contrast(1.04)',
  'white-gold': 'brightness(1.06) contrast(1.04)',
  'bronze': 'sepia(0.72) hue-rotate(-14deg) saturate(1.45) brightness(0.76) contrast(1.18)',
  'champagne': 'sepia(0.32) saturate(0.95) brightness(1.03)',
};

export function getFinishImageFilter(
  pieceId: string,
  finishId: TitaniumFinishId
): string {
  const nativeFinish = NATIVE_FINISH_BY_PIECE[pieceId] ?? 'natural';
  if (finishId === nativeFinish) return 'none';

  if (nativeFinish === 'yellow-gold') {
    return FINISH_FILTER_FROM_GOLD[finishId] ?? 'none';
  }
  if (nativeFinish === 'rose-gold') {
    return FINISH_FILTER_FROM_ROSE[finishId] ?? 'none';
  }
  return FINISH_FILTER_FROM_NEUTRAL[finishId] ?? 'none';
}

const PIECES_WITH_STONES = new Set<string>([
  'orbis-signet',
  'vera-cuff',
  'mira-line',
  'solis-pendant',
  'aster-stone',
]);

export function getModelFinishOverlay(
  pieceId: string,
  finishId: TitaniumFinishId
): string | null {
  if (PIECES_WITH_STONES.has(pieceId)) return null;
  const nativeFinish = NATIVE_FINISH_BY_PIECE[pieceId] ?? 'natural';
  if (finishId === nativeFinish) return null;

  switch (finishId) {
    case 'obsidian':
      return 'rgba(22, 24, 29, 0.34)';
    case 'graphite':
      return 'rgba(72, 78, 90, 0.24)';
    case 'rose-gold':
      return 'rgba(216, 160, 136, 0.22)';
    case 'yellow-gold':
      return 'rgba(223, 182, 93, 0.22)';
    case 'bronze':
      return 'rgba(156, 110, 72, 0.28)';
    case 'silver':
      return 'rgba(232, 237, 244, 0.18)';
    case 'white-gold':
      return 'rgba(236, 234, 227, 0.18)';
    case 'natural':
    case 'brushed':
      return 'rgba(182, 190, 200, 0.16)';
    case 'champagne':
      return 'rgba(228, 215, 197, 0.18)';
    default:
      return null;
  }
}
