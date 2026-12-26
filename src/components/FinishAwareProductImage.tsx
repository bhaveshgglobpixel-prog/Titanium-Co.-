import React, { useEffect, useState } from 'react';
import { TitaniumFinishId, getTitaniumFinish } from '../data/titaniumFinishes';
import { getFinishImageFilter } from '../data/finishFilters';

interface StoneMaskSpec {
  type: 'ellipse' | 'circle';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate?: number;
}

/**
 * Exact stone/pearl/diamond aperture masks on the 600x600 studio product cutouts.
 * Coordinates are expressed in percentages (0-100 viewBox space) so the protected
 * natural gemstone/pearl/diamond stays locked pixel-for-pixel over the metal layer.
 */
const STONE_PROTECTION_MASKS: Record<string, StoneMaskSpec> = {
  // Deep crimson oval garnet inside rose-gold bezel
  'orbis-signet': {
    type: 'ellipse',
    cx: 49.85,
    cy: 32.15,
    rx: 10.9,
    ry: 10.4,
    rotate: -18,
  },
  // Spherical white saltwater Akoya pearl on open cuff
  'vera-cuff': {
    type: 'circle',
    cx: 52.1,
    cy: 24.45,
    rx: 5.55,
    ry: 5.55,
  },
  // Royal blue oval Ceylon sapphire inside split-shank bezel
  'aster-stone': {
    type: 'ellipse',
    cx: 47.6,
    cy: 34.2,
    rx: 11.4,
    ry: 10.8,
    rotate: -24,
  },
  // Round brilliant solitaire diamond inside pendant bezel
  'solis-pendant': {
    type: 'circle',
    cx: 50.0,
    cy: 82.35,
    rx: 5.15,
    ry: 5.15,
  },
};

/**
 * Pieces containing continuous pavé / tennis diamonds interwoven across the entire
 * band where simple geometric clip masks cannot separate metal prongs from stones.
 * Handled via cached luminance-aware canvas pixel pass so bright icy-white diamond
 * facets remain 100% natural while metallic prongs & clasp shift to the selected finish.
 */
const FULL_PAVE_PIECES = new Set<string>(['mira-line']);

const paveRecolorCache = new Map<string, string>();

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function buildMetalOnlyTennisDataUrl(
  src: string,
  finishId: TitaniumFinishId,
  metalHex: number
): Promise<string> {
  const key = `${src}::${finishId}`;
  const cached = paveRecolorCache.get(key);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 600;
        const h = img.naturalHeight || 600;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;
        const [tr, tg, tb] = hexToRgb(metalHex);

        // Normalize target metal color tint while keeping neutral light-grey diamonds untouched
        const tMax = Math.max(tr, tg, tb, 1);
        const nr = tr / tMax;
        const ng = tg / tMax;
        const nb = tb / tMax;
        const isDarkFinish = finishId === 'obsidian' || finishId === 'graphite';
        const isWarmFinish =
          finishId === 'rose-gold' ||
          finishId === 'yellow-gold' ||
          finishId === 'bronze' ||
          finishId === 'champagne';

        for (let i = 0; i < d.length; i += 4) {
          const a = d[i + 3];
          if (a < 20) continue;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          // Pure white background & bright sparkling diamond facets remain 100% untouched
          if (lum >= 228) continue;

          // Detect metallic mid/dark structural prong & basket pixels (leaving bright stone cores crisp)
          const metalWeight = Math.max(0, Math.min(1, (226 - lum) / 108));
          if (metalWeight <= 0.01) continue;

          if (isDarkFinish) {
            const factor = finishId === 'obsidian' ? 0.42 : 0.68;
            const wgt = metalWeight * 0.85;
            d[i] = Math.round(r * (1 - wgt) + r * factor * wgt);
            d[i + 1] = Math.round(g * (1 - wgt) + g * factor * wgt);
            d[i + 2] = Math.round(b * (1 - wgt) + b * factor * wgt);
          } else if (isWarmFinish) {
            const strength = finishId === 'champagne' ? 0.52 : finishId === 'bronze' ? 0.78 : 0.84;
            const wgt = metalWeight * strength;
            const targetR = Math.min(255, lum * (0.85 + 0.35 * nr));
            const targetG = Math.min(255, lum * (0.72 + 0.32 * ng));
            const targetB = Math.min(255, lum * (0.54 + 0.32 * nb));
            d[i] = Math.round(r * (1 - wgt) + targetR * wgt);
            d[i + 1] = Math.round(g * (1 - wgt) + targetG * wgt);
            d[i + 2] = Math.round(b * (1 - wgt) + targetB * wgt);
          } else {
            // Silver / white-gold / brushed subtle sheen on metal only
            const factor = finishId === 'silver' ? 1.07 : finishId === 'brushed' ? 0.93 : 1.03;
            const wgt = metalWeight * 0.6;
            d[i] = Math.min(255, Math.round(r * (1 - wgt) + lum * factor * wgt));
            d[i + 1] = Math.min(255, Math.round(g * (1 - wgt) + lum * factor * wgt));
            d[i + 2] = Math.min(255, Math.round(b * (1 - wgt) + lum * factor * wgt));
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const url = canvas.toDataURL('image/png');
        paveRecolorCache.set(key, url);
        resolve(url);
      } catch {
        resolve(src);
      }
    };
    img.onerror = reject;
    img.src = src;
  });
}

interface FinishAwareProductImageProps {
  pieceId: string;
  src: string;
  alt: string;
  finishId: TitaniumFinishId;
  className?: string;
  loading?: 'eager' | 'lazy';
}

/**
 * Renders a studio product cutout whose titanium metal shifts cleanly to the
 * selected finish while diamonds, garnets, sapphires, and pearls remain in
 * their natural unmodified colors.
 */
export const FinishAwareProductImage: React.FC<FinishAwareProductImageProps> = ({
  pieceId,
  src,
  alt,
  finishId,
  className = '',
  loading,
}) => {
  const stoneMask = STONE_PROTECTION_MASKS[pieceId];
  const isFullPave = FULL_PAVE_PIECES.has(pieceId);
  const finishFilter = getFinishImageFilter(pieceId, finishId);
  const activeFinish = getTitaniumFinish(finishId);
  const [paveSrc, setPaveSrc] = useState<string>(src);

  useEffect(() => {
    if (!isFullPave) return;
    if (finishId === 'natural') {
      setPaveSrc(src);
      return;
    }
    let cancelled = false;
    buildMetalOnlyTennisDataUrl(src, finishId, activeFinish.metalHex)
      .then((url) => {
        if (!cancelled) setPaveSrc(url);
      })
      .catch(() => {
        if (!cancelled) setPaveSrc(src);
      });
    return () => {
      cancelled = true;
    };
  }, [isFullPave, src, finishId, activeFinish.metalHex]);

  // Continuous tennis bracelet — metal prongs recolored via cached pixel pass; icy-white diamond facets untouched
  if (isFullPave) {
    return (
      <div className={`relative aspect-square ${className}`}>
        <img
          src={paveSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={loading}
          className="w-full h-full object-contain mix-blend-multiply select-none"
        />
      </div>
    );
  }

  // Single-stone / pearl piece — exact feathered SVG clip overlay keeps the gemstone 100% original
  if (stoneMask && finishFilter !== 'none') {
    const maskId = `stone-protect-${pieceId}-${finishId}`;
    const transform = stoneMask.rotate
      ? `rotate(${stoneMask.rotate} ${stoneMask.cx} ${stoneMask.cy})`
      : undefined;

    return (
      <div className={`relative aspect-square ${className}`}>
        {/* Layer 1: Filtered metal cutout */}
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={loading}
          style={{ filter: finishFilter }}
          className="absolute inset-0 w-full h-full object-contain mix-blend-multiply select-none"
        />

        {/* Layer 2: Unfiltered natural gemstone / pearl / diamond locked pixel-for-pixel */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={maskId}>
              {stoneMask.type === 'circle' ? (
                <circle cx={stoneMask.cx} cy={stoneMask.cy} r={stoneMask.rx} />
              ) : (
                <ellipse
                  cx={stoneMask.cx}
                  cy={stoneMask.cy}
                  rx={stoneMask.rx}
                  ry={stoneMask.ry}
                  transform={transform}
                />
              )}
            </clipPath>
          </defs>
          <image
            href={src}
            x="0"
            y="0"
            width="100"
            height="100"
            preserveAspectRatio="xMidYMid meet"
            clipPath={`url(#${maskId})`}
          />
        </svg>
      </div>
    );
  }

  // Pure-metal pieces (or native finish selected) — direct full-metal CSS filter
  return (
    <div className={`relative aspect-square ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={loading}
        style={{ filter: finishFilter }}
        className="w-full h-full object-contain mix-blend-multiply select-none"
      />
    </div>
  );
};
