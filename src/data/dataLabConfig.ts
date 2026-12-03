import {
  CuisineColorPreset,
  DateVibeItem,
  DishColorSwatch,
  PlaceFilterParams,
} from '../types';

/**
 * ============================================================================
 * DATA LAB — Manual Configuration Registry (Cuisine-Based)
 * ----------------------------------------------------------------------------
 * 1. CUISINE_COLOR_PRESETS:
 *    Manually curated CSS filter + grain presets per Cuisine unit.
 *    Any new cuisine typed in Dish Edit automatically becomes a unit here.
 *
 * 2. DEFAULT_DISH_CUISINES:
 *    Fallback cuisine grouping for seed dishes that do not yet specify `cuisine`.
 *
 * 3. DISH_TEXTILE_PALETTES:
 *    Manually curated 4–6 HEX color swatches & relative proportions per dish ID.
 *    Ratios are automatically normalized to 100% and apportioned across 20 columns.
 * ============================================================================
 */

export const CUISINE_COLOR_PRESETS: CuisineColorPreset[] = [
  {
    id: 'taiwanese home',
    cuisineName: 'Taiwanese Home',
    note: 'Late-night tungsten warmth, restrained shadows, subtle kitchen grain.',
    params: {
      brightness: 96,
      contrast: 112,
      saturation: 90,
      sepia: 14,
      hueRotate: -6,
      grain: 24,
    },
  },
  {
    id: 'spanish',
    cuisineName: 'Spanish',
    note: 'Mediterranean late sun, saffron warmth, crisp terracotta contrast.',
    params: {
      brightness: 106,
      contrast: 116,
      saturation: 122,
      sepia: 18,
      hueRotate: 4,
      grain: 14,
    },
  },
  {
    id: 'midnight noodle',
    cuisineName: 'Midnight Noodle',
    note: 'Cool midnight atmosphere, mellow saturation, subtle film grain.',
    params: {
      brightness: 94,
      contrast: 114,
      saturation: 84,
      sepia: -16,
      hueRotate: -6,
      grain: 28,
    },
  },
];

export const DEFAULT_CUISINE_FILTER_PARAMS: PlaceFilterParams = {
  brightness: 100,
  contrast: 108,
  saturation: 96,
  sepia: 0,
  hueRotate: 0,
  grain: 18,
};

/**
 * Fallback cuisine assignments for seed archive dishes without an explicit `cuisine` field.
 * Once a user types a `cuisine` in Dish Edit, that saved value always takes precedence.
 */
export const DEFAULT_DISH_CUISINES: Record<string, string> = {
  'dish-1793556797871': 'Taiwanese Home', // No. 1
  'dish-1793556995980': 'Taiwanese Home', // No. 2
  'dish-1793557607477': 'Taiwanese Home', // No. 3
  'dish-1793571825778': 'Midnight Noodle', // No. 4
  'dish-1793643556711': 'Taiwanese Home', // No. 5
  'dish-1793654401799': 'Taiwanese Home', // No. 6
  'dish-1793654502051': 'Midnight Noodle', // No. 7
  'dish-1793564951122': 'Spanish', // No. 8 (Paella)
  'dish-1793647456736': 'Midnight Noodle', // No. 9
  'dish-1793654922468': 'Midnight Noodle', // 10/25
  'dish-1793654795517': 'Taiwanese Home', // 10/28
};

export function resolveDishCuisine(dish: DateVibeItem): string {
  const explicit = dish.cuisine?.trim();
  if (explicit) return explicit;
  if (DEFAULT_DISH_CUISINES[dish.id]) return DEFAULT_DISH_CUISINES[dish.id];
  if ((dish.city?.name || '').toLowerCase() === 'barcelona') return 'Spanish';
  return 'Taiwanese Home';
}

export function normalizeCuisineKey(cuisineName: string): string {
  return cuisineName.trim().toLowerCase();
}

/**
 * Manually assigned 4–6 HEX color palettes & proportions keyed by dish ID.
 */
export const DISH_TEXTILE_PALETTES: Record<string, DishColorSwatch[]> = {
  // No. 1 — 2026-09-19
  'dish-1793556797871': [
    { hex: '#D97B29', ratio: 34, label: 'Amber Broth' },
    { hex: '#F2E4C9', ratio: 24, label: 'Steamed Rice' },
    { hex: '#4F6346', ratio: 18, label: 'Scallion Leaf' },
    { hex: '#8C3B2B', ratio: 14, label: 'Braised Soy' },
    { hex: '#26211E', ratio: 10, label: 'Cast Iron' },
  ],
  // No. 2 — 2026-09-20
  'dish-1793556995980': [
    { hex: '#E6DCC8', ratio: 32, label: 'Oat Porcelain' },
    { hex: '#B87C4C', ratio: 26, label: 'Toasted Sesame' },
    { hex: '#6E7A5B', ratio: 20, label: 'Blanched Greens' },
    { hex: '#3D3530', ratio: 14, label: 'Dark Vinegar' },
    { hex: '#D4A857', ratio: 8, label: 'Egg Yolk' },
  ],
  // No. 3 — 2026-09-22
  'dish-1793557607477': [
    { hex: '#C46835', ratio: 30, label: 'Caramelized Onion' },
    { hex: '#EFE6D5', ratio: 26, label: 'Tofu Cream' },
    { hex: '#596B49', ratio: 20, label: 'Bok Choy' },
    { hex: '#7A4933', ratio: 14, label: 'Roasted Mushroom' },
    { hex: '#2B2927', ratio: 10, label: 'Charred Edge' },
  ],
  // No. 4 — 2026-09-23
  'dish-1793571825778': [
    { hex: '#D49B4B', ratio: 32, label: 'Ginger Oil' },
    { hex: '#EAE2D0', ratio: 28, label: 'Noodle Wheat' },
    { hex: '#4B5E42', ratio: 18, label: 'Chive Stem' },
    { hex: '#9E4B32', ratio: 12, label: 'Chili Crisp' },
    { hex: '#342E2B', ratio: 10, label: 'Stoneware' },
  ],
  // No. 5 — 2026-09-24
  'dish-1793643556711': [
    { hex: '#E0C79E', ratio: 30, label: 'Miso Cream' },
    { hex: '#945334', ratio: 24, label: 'Pan-Seared Crust' },
    { hex: '#5E7353', ratio: 22, label: 'Cabbage Rib' },
    { hex: '#C78A3E', ratio: 14, label: 'Fried Shallot' },
    { hex: '#2E2B2A', ratio: 10, label: 'Peppercorn' },
  ],
  // No. 6 — 2026-09-25
  'dish-1793654401799': [
    { hex: '#E07A2F', ratio: 36, label: 'Tomato Reduction' },
    { hex: '#F4EAD8', ratio: 22, label: 'Soft Egg White' },
    { hex: '#F0B849', ratio: 18, label: 'Golden Omelette' },
    { hex: '#4D6B4A', ratio: 14, label: 'Basil Sprig' },
    { hex: '#3B2820', ratio: 10, label: 'Skillet Sear' },
  ],
  // No. 7 — 2026-09-29
  'dish-1793654502051': [
    { hex: '#4A5268', ratio: 30, label: 'Midnight Glaze' },
    { hex: '#D8D3C8', ratio: 26, label: 'Warm Congee' },
    { hex: '#8F6A52', ratio: 20, label: 'Braised Kelp' },
    { hex: '#6A7562', ratio: 14, label: 'Steamed Greens' },
    { hex: '#1F222B', ratio: 10, label: 'Late Shadow' },
  ],
  // No. 8 — 2026-10-19 (Spanish Paella)
  'dish-1793564951122': [
    { hex: '#E09A2B', ratio: 34, label: 'Saffron Rice' },
    { hex: '#C94A2A', ratio: 22, label: 'Pimentón Red' },
    { hex: '#F3E5C8', ratio: 16, label: 'Lemon Aioli' },
    { hex: '#4E6B47', ratio: 12, label: 'Flat Bean' },
    { hex: '#7A3520', ratio: 10, label: 'Socarrat Crust' },
    { hex: '#23201E', ratio: 6, label: 'Paella Pan' },
  ],
  // No. 9 — 2026-11-03
  'dish-1793647456736': [
    { hex: '#575E78', ratio: 28, label: 'Rainy Slate' },
    { hex: '#DED7C8', ratio: 26, label: 'Clear Broth' },
    { hex: '#B58457', ratio: 22, label: 'Simmered Radish' },
    { hex: '#5D6E59', ratio: 14, label: 'Garland Greens' },
    { hex: '#25262E', ratio: 10, label: 'Quiet Bowl' },
  ],
  // 2026-10-25
  'dish-1793654922468': [
    { hex: '#D9CBB5', ratio: 32, label: 'Udon Ivory' },
    { hex: '#A8673C', ratio: 24, label: 'Bonito Soy' },
    { hex: '#5E6E52', ratio: 20, label: 'Spinach Fold' },
    { hex: '#D99E48', ratio: 14, label: 'Yuzu Zest' },
    { hex: '#2E2A28', ratio: 10, label: 'Nori Strip' },
  ],
  // 2026-10-28
  'dish-1793654795517': [
    { hex: '#C98A4B', ratio: 30, label: 'Golden Curry' },
    { hex: '#EFE8DA', ratio: 28, label: 'Short-Grain Rice' },
    { hex: '#7C4B33', ratio: 18, label: 'Seared Root' },
    { hex: '#566A4B', ratio: 14, label: 'Green Pea' },
    { hex: '#2B2624', ratio: 10, label: 'Tabletop Dark' },
  ],
};

export const FALLBACK_TEXTILE_PALETTE: DishColorSwatch[] = [
  { hex: '#D98236', ratio: 32, label: 'Warm Spice' },
  { hex: '#E8DFCF', ratio: 26, label: 'Ceramic Base' },
  { hex: '#55694E', ratio: 20, label: 'Herb Note' },
  { hex: '#8C4A32', ratio: 12, label: 'Roast Glaze' },
  { hex: '#262423', ratio: 10, label: 'Cast Iron' },
];

export const WEAVING_GRID_SIZE = 20;

/**
 * Builds a valid CSS `filter` string from PlaceFilterParams.
 * Tone (`sepia` field, -100 cool to +100 warm) applies mild warmth via sepia when positive,
 * paired with `buildToneOverlayStyle` for full cool-to-warm color temperature shifting.
 */
export function buildCssFilterString(params: PlaceFilterParams): string {
  const warmSepia = params.sepia > 0 ? Math.round(params.sepia * 0.28) : 0;
  return [
    `brightness(${params.brightness}%)`,
    `contrast(${params.contrast}%)`,
    `saturate(${params.saturation}%)`,
    `sepia(${warmSepia}%)`,
    `hue-rotate(${params.hueRotate}deg)`,
  ].join(' ');
}

/**
 * Returns translucent CSS tint layer representing Cool (< 0) or Warm (> 0) Tone temperature.
 */
export function buildToneOverlayStyle(
  tone: number
): { backgroundColor: string; mixBlendMode: 'soft-light' } | null {
  if (!tone) return null;
  const strength = Math.min(1, Math.abs(tone) / 100);
  if (tone > 0) {
    // Warm amber / tungsten tone
    return {
      backgroundColor: `rgba(255, 166, 72, ${(strength * 0.36).toFixed(3)})`,
      mixBlendMode: 'soft-light',
    };
  }
  // Cool blue / slate tone
  return {
    backgroundColor: `rgba(76, 158, 255, ${(strength * 0.42).toFixed(3)})`,
    mixBlendMode: 'soft-light',
  };
}

/**
 * Normalizes arbitrary swatch ratios so they sum cleanly to 100%.
 */
export function normalizeSwatchRatios(
  swatches: DishColorSwatch[]
): Array<DishColorSwatch & { percent: number }> {
  const safeSwatches = swatches.length > 0 ? swatches : FALLBACK_TEXTILE_PALETTE;
  const total = safeSwatches.reduce((sum, s) => sum + Math.max(0, Number(s.ratio) || 0), 0);

  if (total <= 0) {
    const even = Math.floor(100 / safeSwatches.length);
    return safeSwatches.map((s, idx) => ({
      ...s,
      percent: idx === 0 ? 100 - even * (safeSwatches.length - 1) : even,
    }));
  }

  const raw = safeSwatches.map((s, idx) => {
    const exact = (Math.max(0, Number(s.ratio) || 0) / total) * 100;
    const floored = Math.floor(exact);
    return { idx, exact, floored, remainder: exact - floored };
  });

  let remainderUnits = 100 - raw.reduce((sum, r) => sum + r.floored, 0);
  const byRemainder = [...raw].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < byRemainder.length && remainderUnits > 0; i++) {
    byRemainder[i].floored += 1;
    remainderUnits -= 1;
  }

  const percentsByIdx = new Map(byRemainder.map((r) => [r.idx, r.floored]));
  return safeSwatches.map((s, idx) => ({
    ...s,
    percent: percentsByIdx.get(idx) ?? 0,
  }));
}

export interface WovenBlockSpan {
  hex: string;
  startCol: number;
  spanCols: number;
  swatchIndex: number;
}

/**
 * Allocates `gridCols` (default 20) horizontal columns across swatches in exact proportion
 * to their normalized ratios using largest-remainder apportionment.
 */
export function buildWovenBlockSpans(
  swatches: DishColorSwatch[],
  gridCols: number = WEAVING_GRID_SIZE
): WovenBlockSpan[] {
  const normalized = normalizeSwatchRatios(swatches);
  const active = normalized
    .map((s, swatchIndex) => ({ ...s, swatchIndex }))
    .filter((s) => s.percent > 0);

  if (active.length === 0) {
    return [{ hex: '#262626', startCol: 0, spanCols: gridCols, swatchIndex: 0 }];
  }

  const allocations = active.map((s) => {
    const exact = (s.percent / 100) * gridCols;
    const floored = Math.floor(exact);
    return {
      swatchIndex: s.swatchIndex,
      hex: s.hex,
      cols: floored,
      remainder: exact - floored,
    };
  });

  if (gridCols >= allocations.length) {
    allocations.forEach((item) => {
      if (item.cols === 0) {
        item.cols = 1;
        item.remainder = -1;
      }
    });
  }

  let totalCols = allocations.reduce((sum, item) => sum + item.cols, 0);

  if (totalCols < gridCols) {
    const byRem = [...allocations].sort((a, b) => b.remainder - a.remainder);
    let i = 0;
    while (totalCols < gridCols) {
      byRem[i % byRem.length].cols += 1;
      totalCols += 1;
      i += 1;
    }
  } else if (totalCols > gridCols) {
    const bySize = [...allocations].sort((a, b) => b.cols - a.cols);
    let i = 0;
    while (totalCols > gridCols) {
      const target = bySize[i % bySize.length];
      if (target.cols > 1) {
        target.cols -= 1;
        totalCols -= 1;
      }
      i += 1;
    }
  }

  let cursor = 0;
  return allocations.map((item) => {
    const span: WovenBlockSpan = {
      hex: item.hex,
      startCol: cursor,
      spanCols: item.cols,
      swatchIndex: item.swatchIndex,
    };
    cursor += item.cols;
    return span;
  });
}
