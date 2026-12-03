import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  Copy,
  Check,
  Plus,
  X,
  MoveHorizontal,
  MoreHorizontal,
  Pipette,
} from 'lucide-react';
import {
  CuisineColorPreset,
  DateVibeItem,
  DishColorSwatch,
  PlaceFilterParams,
} from '../types';
import {
  CUISINE_COLOR_PRESETS,
  DEFAULT_CUISINE_FILTER_PARAMS,
  DISH_TEXTILE_PALETTES,
  FALLBACK_TEXTILE_PALETTE,
  buildCssFilterString,
  buildToneOverlayStyle,
  normalizeSwatchRatios,
  resolveDishCuisine,
  normalizeCuisineKey,
} from '../data/dataLabConfig';
import { WeavingSwatchSvg } from './WeavingSwatchSvg';
import { InteractiveMarqueeStrip } from './InteractiveMarqueeStrip';
import FALLBACK_KITCHEN_IMAGE from '../assets/images/about_top_kitchen.png';

interface DataLabViewProps {
  dishes: DateVibeItem[];
  isAuthenticated: boolean;
  onRequireAuth: (onSuccess?: () => void) => void;
}

type LabExperimentId = 'preset' | 'weaving';

const LAB_STORAGE_KEY = '23_12_data_lab_overrides_v2';

interface LabPersistedState {
  cuisineParams?: Record<string, PlaceFilterParams>;
  cuisineNotes?: Record<string, string>;
  dishPalettes?: Record<string, DishColorSwatch[]>;
  wovenDishIds?: string[];
}

const FILM_GRAIN_SVG_URI = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`;

const FILTER_CONTROLS: Array<{
  key: keyof PlaceFilterParams;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}> = [
  { key: 'brightness', label: 'Brightness', min: 50, max: 150, step: 1, unit: '%' },
  { key: 'contrast', label: 'Contrast', min: 50, max: 160, step: 1, unit: '%' },
  { key: 'saturation', label: 'Saturation', min: 0, max: 200, step: 1, unit: '%' },
  { key: 'sepia', label: 'Tone', min: -100, max: 100, step: 1, unit: '' },
  { key: 'hueRotate', label: 'Hue Rotate', min: -180, max: 180, step: 1, unit: '°' },
  { key: 'grain', label: 'Grain', min: 0, max: 100, step: 1, unit: '%' },
];

const NEW_SWATCH_DEFAULTS = ['#B87333', '#6E7F68', '#C9B89A', '#4A4E59', '#9E4B3A', '#D6B15E'];

function loadLabState(): LabPersistedState {
  try {
    const raw = localStorage.getItem(LAB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as LabPersistedState;
      }
    }
  } catch {
    // ignore corrupted cache
  }
  return {};
}

function saveLabState(next: LabPersistedState) {
  try {
    localStorage.setItem(LAB_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function isValidHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

interface CuisineGroup {
  key: string;
  cuisineName: string;
  note?: string;
  defaultParams: PlaceFilterParams;
  dishes: DateVibeItem[];
  coverDish: DateVibeItem | null;
}

/**
 * Reusable Original-Aspect-Ratio Before / After Split Slider Image.
 * Preserves natural image dimensions with zero cropping or distortion.
 */
const BeforeAfterCompare: React.FC<{
  imageSrc: string;
  altLabel: string;
  cssFilter: string;
  tone: number;
  grain: number;
  splitPercent: number;
  onSplitChange: (nextPct: number) => void;
  maxHeightClass?: string;
}> = ({
  imageSrc,
  altLabel,
  cssFilter,
  tone,
  grain,
  splitPercent,
  onSplitChange,
  maxHeightClass = 'max-h-[58vh]',
}) => {
  const toneOverlay = buildToneOverlayStyle(tone);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      onSplitChange(Math.max(0, Math.min(100, pct)));
    },
    [onSplitChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSplitChange(Math.max(0, splitPercent - step));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSplitChange(Math.min(100, splitPercent + step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSplitChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSplitChange(100);
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative inline-block max-w-full rounded-xl overflow-hidden bg-[#121212] border border-white/10 select-none touch-none cursor-ew-resize"
    >
      {/* AFTER Layer: normal document flow preserves exact natural aspect ratio */}
      <img
        src={imageSrc}
        alt={`${altLabel} (After)`}
        draggable={false}
        referrerPolicy="no-referrer"
        className={`block max-w-full ${maxHeightClass} w-auto h-auto pointer-events-none`}
        style={{ filter: cssFilter }}
      />

      {/* Cool / Warm Tone Temperature Overlay clipped to AFTER region */}
      {toneOverlay && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            ...toneOverlay,
            clipPath: `inset(0 0 0 ${splitPercent}%)`,
          }}
        />
      )}

      {/* Film Grain Overlay strictly clipped to AFTER region */}
      {grain > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: FILM_GRAIN_SVG_URI,
            backgroundRepeat: 'repeat',
            backgroundSize: '180px 180px',
            mixBlendMode: 'overlay',
            opacity: (grain / 100) * 0.65,
            clipPath: `inset(0 0 0 ${splitPercent}%)`,
          }}
        />
      )}

      {/* BEFORE Layer: unfiltered original aligned pixel-for-pixel */}
      <img
        src={imageSrc}
        alt={`${altLabel} (Before)`}
        draggable={false}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none"
        style={{
          clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
        }}
      />

      {/* Subtle Top Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/55 to-transparent"
      />

      {/* Before / After Corner Labels */}
      <span
        className="pointer-events-none absolute top-3 left-3.5 text-[11px] font-medium tracking-wide text-white/95 drop-shadow-sm transition-opacity duration-150"
        style={{ opacity: splitPercent > 14 ? 1 : 0 }}
      >
        Before
      </span>
      <span
        className="pointer-events-none absolute top-3 right-3.5 text-right text-[11px] font-medium tracking-wide text-white/95 drop-shadow-sm transition-opacity duration-150"
        style={{ opacity: splitPercent < 86 ? 1 : 0 }}
      >
        After
      </span>

      {/* Vertical Split Divider & Draggable Handle */}
      <div
        className="absolute top-0 bottom-0 -translate-x-1/2 pointer-events-none"
        style={{ left: `${splitPercent}%` }}
      >
        <div className="w-px h-full bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.65)]" />
        <button
          type="button"
          role="slider"
          aria-label="Before and after comparison divider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(splitPercent)}
          onKeyDown={handleKeyDown}
          className="pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#080808]/85 backdrop-blur-sm border border-white/85 text-white flex items-center justify-center shadow-lg hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-ew-resize transition-transform duration-150"
        >
          <MoveHorizontal className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/**
 * Inline Downward Dish Strip Drawer for Cuisine Preset.
 * Displays all dishes of a Cuisine in a single natural-aspect-ratio horizontal row.
 * Automatically transitions into a Place-style continuous RTL marquee when dishes overflow one row.
 */
const InlineCuisineDishesDrawer: React.FC<{
  group: CuisineGroup;
  cssFilter: string;
  tone: number;
  grain: number;
  onClose: () => void;
}> = ({ group, cssFilter, tone, grain, onClose }) => {
  const [applyFilter, setApplyFilter] = useState(true);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const measureRowRef = useRef<HTMLDivElement | null>(null);
  const toneOverlay = buildToneOverlayStyle(tone);

  const checkOverflow = useCallback(() => {
    const vp = viewportRef.current;
    const row = measureRowRef.current;
    if (!vp || !row) return;
    setIsOverflowing(row.scrollWidth > vp.clientWidth + 4);
  }, []);

  useEffect(() => {
    checkOverflow();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(checkOverflow);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (measureRowRef.current) ro.observe(measureRowRef.current);
    return () => ro.disconnect();
  }, [checkOverflow, group.dishes.length]);

  const renderDishCard = (dish: DateVibeItem, keyPrefix: string) => {
    const label = dish.dishNumber ? `No. ${dish.dishNumber}` : dish.date;
    return (
      <div
        key={`${keyPrefix}-${dish.id}`}
        className="shrink-0 select-none"
      >
        <div className="relative h-40 sm:h-48 rounded-xl overflow-hidden bg-[#0a0a0a] border border-white/10">
          <img
            src={dish.image}
            alt={label}
            draggable={false}
            onLoad={checkOverflow}
            referrerPolicy="no-referrer"
            className="block h-full w-auto max-w-none"
            style={applyFilter ? { filter: cssFilter } : undefined}
          />
          {applyFilter && toneOverlay && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={toneOverlay}
            />
          )}
          {applyFilter && grain > 0 && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: FILM_GRAIN_SVG_URI,
                backgroundRepeat: 'repeat',
                backgroundSize: '180px 180px',
                mixBlendMode: 'overlay',
                opacity: (grain / 100) * 0.65,
              }}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full rounded-2xl bg-[#101010] border border-white/10 p-4 sm:p-5 space-y-4 animate-slide-down shadow-xl">
      {/* Drawer Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <span className="text-sm font-semibold text-white truncate">
            {group.cuisineName}
          </span>
          <span className="text-xs font-mono text-[#777777] tabular-nums shrink-0">
            {group.dishes.length} {group.dishes.length === 1 ? 'dish' : 'dishes'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#090909] border border-white/10">
            <button
              type="button"
              onClick={() => setApplyFilter(false)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                !applyFilter ? 'bg-white text-black' : 'text-[#888888] hover:text-white'
              }`}
            >
              Before
            </button>
            <button
              type="button"
              onClick={() => setApplyFilter(true)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                applyFilter ? 'bg-white text-black' : 'text-[#888888] hover:text-white'
              }`}
            >
              After
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish preview strip"
            className="w-7 h-7 rounded-lg bg-[#1a1a1a] hover:bg-[#282828] text-[#888888] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Single-Row Natural Ratio Display (Auto-switches to Interactive Pausable/Draggable Marquee when overflowing) */}
      <div ref={viewportRef} className="relative w-full overflow-hidden">
        {group.dishes.length === 0 ? (
          <p className="text-xs text-[#666666] py-6 text-center">
            No dish photos in this cuisine yet.
          </p>
        ) : (
          <>
            {/* Hidden single-pass measurement row to accurately detect whether items overflow one row */}
            <div
              ref={measureRowRef}
              aria-hidden="true"
              className={`flex items-start gap-4 w-max overflow-x-auto no-scrollbar ${
                isOverflowing ? 'invisible absolute top-0 left-0 pointer-events-none h-0 overflow-hidden' : ''
              }`}
            >
              {group.dishes.map((dish) => renderDishCard(dish, 'static'))}
            </div>

            {/* Interactive RTL Marquee: auto-scrolls smoothly, pauses on hover/touch/drag, and supports manual horizontal drag & swipe */}
            {isOverflowing && (
              <InteractiveMarqueeStrip
                trackClassName="flex items-start gap-4 pr-4 shrink-0"
                className="py-0.5"
              >
                {group.dishes.map((dish) => renderDishCard(dish, 'track'))}
              </InteractiveMarqueeStrip>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export const DataLabView: React.FC<DataLabViewProps> = ({
  dishes,
  isAuthenticated,
  onRequireAuth,
}) => {
  // Landing screen = null (4-column pure black/white block grid), clicking enters experiment
  const [activeExperiment, setActiveExperiment] = useState<LabExperimentId | null>(null);

  // Persisted Data Lab state (survives browser refresh)
  const [labState, setLabState] = useState<LabPersistedState>(loadLabState);

  const updateLabState = useCallback(
    (updater: (prev: LabPersistedState) => LabPersistedState) => {
      setLabState((prev) => {
        const next = updater(prev);
        saveLabState(next);
        return next;
      });
    },
    []
  );

  // Responsive column count for Cuisine Preset adaptive rows (so inline drawer opens right beneath its row)
  const [presetCols, setPresetCols] = useState<number>(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 640) return 2;
    return 1;
  });

  useEffect(() => {
    const updateCols = () => {
      if (window.innerWidth >= 1024) setPresetCols(3);
      else if (window.innerWidth >= 640) setPresetCols(2);
      else setPresetCols(1);
    };
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, []);

  // Responsive layout flag for Weaving Editor modal:
  // Mobile (portrait + landscape) & Tablet portrait -> Dish (left) + Weaving (right), Color Palette below
  // Tablet landscape & Desktop -> 3 columns (Dish | Weaving | Color Palette)
  const checkCompactWeavingLayout = () => {
    if (typeof window === 'undefined') return false;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isPortrait = window.matchMedia('(orientation: portrait)').matches;
    if (width < 768) return true;
    if (width <= 1100 && isPortrait) return true;
    if (height < 560 && width < 1024) return true;
    return false;
  };

  const [useCompactWeavingLayout, setUseCompactWeavingLayout] = useState<boolean>(
    checkCompactWeavingLayout
  );

  useEffect(() => {
    const updateWeavingLayout = () =>
      setUseCompactWeavingLayout(checkCompactWeavingLayout());
    updateWeavingLayout();
    const orientationMq = window.matchMedia('(orientation: portrait)');
    window.addEventListener('resize', updateWeavingLayout);
    window.addEventListener('orientationchange', updateWeavingLayout);
    orientationMq.addEventListener('change', updateWeavingLayout);
    return () => {
      window.removeEventListener('resize', updateWeavingLayout);
      window.removeEventListener('orientationchange', updateWeavingLayout);
      orientationMq.removeEventListener('change', updateWeavingLayout);
    };
  }, []);

  // =========================================================================
  // Group all cooked dishes strictly by Cuisine (NO region/city names shown)
  // =========================================================================
  const cookedDishes = useMemo(() => {
    const list = dishes.filter((d) => d.cooked !== false && Boolean(d.image && d.image.trim()));
    return [...list].sort((a, b) => {
      const numA = a.dishNumber ? Number(a.dishNumber) : Number.MAX_SAFE_INTEGER;
      const numB = b.dishNumber ? Number(b.dishNumber) : Number.MAX_SAFE_INTEGER;
      if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
        return numA - numB;
      }
      return b.date.localeCompare(a.date);
    });
  }, [dishes]);

  const cuisineGroups = useMemo<CuisineGroup[]>(() => {
    const presetLookup = new Map<string, CuisineColorPreset>();
    CUISINE_COLOR_PRESETS.forEach((p) => {
      presetLookup.set(normalizeCuisineKey(p.cuisineName), p);
    });

    const grouped = new Map<string, { cuisineName: string; dishes: DateVibeItem[] }>();

    cookedDishes.forEach((dish) => {
      const cuisineName = resolveDishCuisine(dish);
      const key = normalizeCuisineKey(cuisineName);
      const existing = grouped.get(key);
      if (existing) {
        existing.dishes.push(dish);
      } else {
        grouped.set(key, { cuisineName, dishes: [dish] });
      }
    });

    dishes.forEach((dish) => {
      const explicit = dish.cuisine?.trim();
      if (!explicit) return;
      const key = normalizeCuisineKey(explicit);
      if (!grouped.has(key)) {
        grouped.set(key, { cuisineName: explicit, dishes: [] });
      }
    });

    if (grouped.size === 0) {
      CUISINE_COLOR_PRESETS.forEach((p) => {
        grouped.set(p.id, { cuisineName: p.cuisineName, dishes: [] });
      });
    }

    return Array.from(grouped.entries()).map(([key, entry]) => {
      const preset = presetLookup.get(key);
      const coverDish =
        entry.dishes.find((d) => d.isCuisineCover && d.image && d.image.trim()) ||
        entry.dishes.find((d) => d.image && d.image.trim()) ||
        null;

      return {
        key,
        cuisineName: entry.cuisineName,
        note: preset?.note,
        defaultParams: preset?.params || { ...DEFAULT_CUISINE_FILTER_PARAMS },
        dishes: entry.dishes,
        coverDish,
      };
    });
  }, [cookedDishes, dishes]);

  // Chunk cuisine groups into visual rows for inline downward drawer placement
  const cuisineRows = useMemo(() => {
    const rows: CuisineGroup[][] = [];
    for (let i = 0; i < cuisineGroups.length; i += presetCols) {
      rows.push(cuisineGroups.slice(i, i + presetCols));
    }
    return rows;
  }, [cuisineGroups, presetCols]);

  // =========================================================================
  // 01. Cuisine Preset State
  // =========================================================================
  const [splitByCuisine, setSplitByCuisine] = useState<Record<string, number>>({});
  const [expandedDrawerCuisineKey, setExpandedDrawerCuisineKey] = useState<string | null>(null);
  const [editingPresetCuisineKey, setEditingPresetCuisineKey] = useState<string | null>(null);
  const [copiedFilter, setCopiedFilter] = useState<boolean>(false);

  const getCuisineParams = useCallback(
    (group: CuisineGroup): PlaceFilterParams => {
      return labState.cuisineParams?.[group.key] || group.defaultParams;
    },
    [labState.cuisineParams]
  );

  const editingPresetGroup = useMemo(() => {
    if (!editingPresetCuisineKey) return null;
    return cuisineGroups.find((g) => g.key === editingPresetCuisineKey) || null;
  }, [cuisineGroups, editingPresetCuisineKey]);

  const editingPresetParams = useMemo(() => {
    if (!editingPresetGroup) return DEFAULT_CUISINE_FILTER_PARAMS;
    return getCuisineParams(editingPresetGroup);
  }, [editingPresetGroup, getCuisineParams]);

  const isEditingPresetModified = useMemo(() => {
    if (!editingPresetGroup) return false;
    const base = editingPresetGroup.defaultParams;
    const hasCustomNote = Boolean(labState.cuisineNotes?.[editingPresetGroup.key]?.trim());
    return (
      hasCustomNote ||
      editingPresetParams.brightness !== base.brightness ||
      editingPresetParams.contrast !== base.contrast ||
      editingPresetParams.saturation !== base.saturation ||
      editingPresetParams.sepia !== base.sepia ||
      editingPresetParams.hueRotate !== base.hueRotate ||
      editingPresetParams.grain !== base.grain
    );
  }, [editingPresetParams, editingPresetGroup, labState.cuisineNotes]);

  const handlePresetParamChange = (
    group: CuisineGroup,
    key: keyof PlaceFilterParams,
    value: number
  ) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const current = getCuisineParams(group);
    updateLabState((prev) => ({
      ...prev,
      cuisineParams: {
        ...(prev.cuisineParams || {}),
        [group.key]: {
          ...current,
          [key]: value,
        },
      },
    }));
  };

  const handleResetCuisinePreset = (group: CuisineGroup) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    updateLabState((prev) => {
      const nextParams = { ...(prev.cuisineParams || {}) };
      delete nextParams[group.key];
      const nextNotes = { ...(prev.cuisineNotes || {}) };
      delete nextNotes[group.key];
      return { ...prev, cuisineParams: nextParams, cuisineNotes: nextNotes };
    });
  };

  const handleCuisineNoteChange = (group: CuisineGroup, noteText: string) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    updateLabState((prev) => ({
      ...prev,
      cuisineNotes: {
        ...(prev.cuisineNotes || {}),
        [group.key]: noteText,
      },
    }));
  };

  const handleCopyCssFilter = async (params: PlaceFilterParams) => {
    const declaration = `filter: ${buildCssFilterString(params)};`;
    try {
      await navigator.clipboard.writeText(declaration);
      setCopiedFilter(true);
      setTimeout(() => setCopiedFilter(false), 1600);
    } catch {
      // ignore restricted clipboard
    }
  };

  // =========================================================================
  // 02. Cuisine Weaving State
  // =========================================================================
  const [editingWeavingDishId, setEditingWeavingDishId] = useState<string | null>(null);
  const [hoveredSwatchIdx, setHoveredSwatchIdx] = useState<number | null>(null);
  const [hexDrafts, setHexDrafts] = useState<Record<number, string>>({});
  const [activePipetteIdx, setActivePipetteIdx] = useState<number | null>(null);
  const samplePhotoImgRef = useRef<HTMLImageElement | null>(null);

  const wovenDishIdSet = useMemo(
    () => new Set(labState.wovenDishIds || []),
    [labState.wovenDishIds]
  );

  const editingWeavingDish = useMemo(() => {
    if (!editingWeavingDishId) return null;
    return cookedDishes.find((d) => d.id === editingWeavingDishId) || null;
  }, [cookedDishes, editingWeavingDishId]);

  const getDishSwatches = useCallback(
    (dishId: string): DishColorSwatch[] => {
      return (
        labState.dishPalettes?.[dishId] ||
        DISH_TEXTILE_PALETTES[dishId] ||
        FALLBACK_TEXTILE_PALETTE
      );
    },
    [labState.dishPalettes]
  );

  const editingDishSwatches = useMemo<DishColorSwatch[]>(() => {
    if (!editingWeavingDish) return FALLBACK_TEXTILE_PALETTE;
    return getDishSwatches(editingWeavingDish.id);
  }, [editingWeavingDish, getDishSwatches]);

  const editingNormalizedSwatches = useMemo(
    () => normalizeSwatchRatios(editingDishSwatches),
    [editingDishSwatches]
  );

  // Escape key closes open modals inside Data Lab
  useEffect(() => {
    if (!editingPresetCuisineKey && !editingWeavingDishId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingWeavingDishId) setEditingWeavingDishId(null);
        else if (editingPresetCuisineKey) setEditingPresetCuisineKey(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingPresetCuisineKey, editingWeavingDishId]);

  useEffect(() => {
    setHexDrafts({});
    setHoveredSwatchIdx(null);
    setActivePipetteIdx(null);
  }, [editingWeavingDishId]);

  const toHexByte = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();

  const handlePhotoSampleClick = (e: React.MouseEvent<HTMLImageElement>) => {
    const photoSrc = editingWeavingDish?.image;
    if (activePipetteIdx === null || !photoSrc) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    const imgEl = samplePhotoImgRef.current || e.currentTarget;
    const rect = imgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || !imgEl.naturalWidth || !imgEl.naturalHeight) {
      return;
    }

    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const px = Math.min(imgEl.naturalWidth - 1, Math.floor(relX * imgEl.naturalWidth));
    const py = Math.min(imgEl.naturalHeight - 1, Math.floor(relY * imgEl.naturalHeight));

    const sampleFromImage = (source: HTMLImageElement) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(source, px, py, 1, 1, 0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
    };

    try {
      const sampledHex = sampleFromImage(imgEl);
      if (sampledHex) {
        handleSwatchColorPicker(activePipetteIdx, sampledHex);
        setActivePipetteIdx(null);
      }
    } catch {
      // Fallback for external CORS-enabled images without tainting main img element
      const corsImg = new Image();
      corsImg.crossOrigin = 'anonymous';
      corsImg.onload = () => {
        try {
          const sampledHex = sampleFromImage(corsImg);
          if (sampledHex) {
            handleSwatchColorPicker(activePipetteIdx, sampledHex);
          }
        } catch {
          // ignore tainted remote image
        } finally {
          setActivePipetteIdx(null);
        }
      };
      corsImg.onerror = () => setActivePipetteIdx(null);
      corsImg.src = photoSrc;
    }
  };

  const commitDishPaletteChange = (dishId: string, nextSwatches: DishColorSwatch[]) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    updateLabState((prev) => {
      const nextWoven = new Set(prev.wovenDishIds || []);
      nextWoven.add(dishId);
      return {
        ...prev,
        dishPalettes: {
          ...(prev.dishPalettes || {}),
          [dishId]: nextSwatches,
        },
        wovenDishIds: Array.from(nextWoven),
      };
    });
  };

  const handleSwatchHexChange = (index: number, rawHex: string) => {
    if (!editingWeavingDish) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const formatted = rawHex.startsWith('#') ? rawHex.toUpperCase() : `#${rawHex.toUpperCase()}`;
    setHexDrafts((prev) => ({ ...prev, [index]: formatted }));
    if (isValidHex(formatted)) {
      const next = editingDishSwatches.map((s, idx) =>
        idx === index ? { ...s, hex: formatted } : s
      );
      commitDishPaletteChange(editingWeavingDish.id, next);
    }
  };

  const handleSwatchColorPicker = (index: number, hex: string) => {
    if (!editingWeavingDish) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const upper = hex.toUpperCase();
    setHexDrafts((prev) => {
      const copy = { ...prev };
      delete copy[index];
      return copy;
    });
    const next = editingDishSwatches.map((s, idx) =>
      idx === index ? { ...s, hex: upper } : s
    );
    commitDishPaletteChange(editingWeavingDish.id, next);
  };

  const handleSwatchRatioChange = (index: number, ratio: number) => {
    if (!editingWeavingDish) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const next = editingDishSwatches.map((s, idx) =>
      idx === index ? { ...s, ratio: Math.max(1, ratio) } : s
    );
    commitDishPaletteChange(editingWeavingDish.id, next);
  };

  const handleAddSwatch = () => {
    if (!editingWeavingDish || editingDishSwatches.length >= 6) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const nextHex =
      NEW_SWATCH_DEFAULTS[editingDishSwatches.length % NEW_SWATCH_DEFAULTS.length];
    commitDishPaletteChange(editingWeavingDish.id, [
      ...editingDishSwatches,
      { hex: nextHex, ratio: 12, label: `Color ${editingDishSwatches.length + 1}` },
    ]);
  };

  const handleRemoveSwatch = (index: number) => {
    if (!editingWeavingDish || editingDishSwatches.length <= 4) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setHexDrafts({});
    commitDishPaletteChange(
      editingWeavingDish.id,
      editingDishSwatches.filter((_, idx) => idx !== index)
    );
  };

  const handleResetDishPalette = () => {
    if (!editingWeavingDish) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setHexDrafts({});
    updateLabState((prev) => {
      const nextPalettes = { ...(prev.dishPalettes || {}) };
      delete nextPalettes[editingWeavingDish.id];
      const nextWoven = (prev.wovenDishIds || []).filter(
        (id) => id !== editingWeavingDish.id
      );
      return {
        ...prev,
        dishPalettes: nextPalettes,
        wovenDishIds: nextWoven,
      };
    });
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-20 sm:pb-28 flex flex-col animate-fadeIn text-[#f5f5f5] font-sans">
      {/* Sticky Page Header — Return pattern modeled on Place (Dish > City) */}
      <header className="sticky top-14 z-40 bg-[#080808]/95 backdrop-blur-md py-4 -mx-4 sm:-mx-6 px-4 sm:px-6 flex flex-row items-end justify-between gap-4 transition-all">
        <div className="space-y-1.5 min-w-0">
          <h1 className="text-5xl sm:text-7xl font-bold tracking-tighter text-[#ffffff] leading-none">
            Data Lab
          </h1>
          <p className="text-xs sm:text-sm text-[#888888] font-normal leading-relaxed truncate">
            {activeExperiment === null
              ? 'Experimental studies translating culinary records into color and woven form.'
              : activeExperiment === 'preset'
                ? 'Manually tuned CSS filter profiles grouped by cuisine.'
                : 'Dish color proportions translated into 20×20 woven swatches.'}
          </p>
        </div>

        {/* Place-style Segmented Return Toggle (Lab | Active Experiment) */}
        {activeExperiment !== null && (
          <div className="flex items-center p-1 rounded-xl bg-[#121214] border border-[#222228] text-xs shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveExperiment(null);
                setExpandedDrawerCuisineKey(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-3 py-1 rounded-lg text-[#777777] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Lab
            </button>
            <button
              type="button"
              className="px-3 py-1 rounded-lg bg-white text-black font-semibold shadow-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              {activeExperiment === 'preset' ? 'Preset' : 'Weaving'}
            </button>
          </div>
        )}
      </header>

      {/* ===================================================================== */}
      {/* LANDING VIEW: Centered White Text on Pure Black 4-Column Blocks       */}
      {/* ===================================================================== */}
      {activeExperiment === null && (
        <section
          aria-label="Data Lab experiments"
          className="pt-8 sm:pt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          <button
            type="button"
            onClick={() => {
              setActiveExperiment('preset');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group aspect-square w-full rounded-2xl bg-black border border-white/15 hover:border-white p-6 flex items-center justify-center text-center transition-colors cursor-pointer"
          >
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
              Cuisine Preset
            </h2>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveExperiment('weaving');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group aspect-square w-full rounded-2xl bg-black border border-white/15 hover:border-white p-6 flex items-center justify-center text-center transition-colors cursor-pointer"
          >
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
              Cuisine Weaving
            </h2>
          </button>
        </section>
      )}

      {/* ===================================================================== */}
      {/* EXPERIMENT 01: CUISINE PRESET (Adaptive Multi-Cuisine Layout)         */}
      {/* ===================================================================== */}
      {activeExperiment === 'preset' && (
        <section aria-label="Cuisine Preset" className="pt-8 sm:pt-10 space-y-8">
          {cuisineRows.map((rowGroups, rowIndex) => {
            const expandedInThisRow = rowGroups.find(
              (g) => g.key === expandedDrawerCuisineKey
            );

            return (
              <div key={`cuisine-row-${rowIndex}`} className="space-y-4">
                {/* Adaptive row of Cuisines */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-8 items-start">
                  {rowGroups.map((group) => {
                    const params = getCuisineParams(group);
                    const cssFilter = buildCssFilterString(params);
                    const splitPct = splitByCuisine[group.key] ?? 50;
                    const coverImage = group.coverDish?.image || FALLBACK_KITCHEN_IMAGE;
                    const isDrawerOpen = expandedDrawerCuisineKey === group.key;

                    const filterNote = labState.cuisineNotes?.[group.key] || '';

                    return (
                      <div key={group.key} className="flex flex-col items-start min-w-0">
                        {/* Cuisine Name directly above reserved 1-line filter description slot */}
                        <button
                          type="button"
                          onClick={() => setEditingPresetCuisineKey(group.key)}
                          title={`Adjust ${group.cuisineName} color preset`}
                          className="text-left text-base sm:text-lg font-semibold tracking-tight text-white hover:opacity-70 transition-opacity cursor-pointer"
                        >
                          {group.cuisineName}
                        </button>
                        <p className="w-full h-5 leading-5 text-xs text-[#888888] truncate mb-2">
                          {filterNote}
                        </p>

                        {/* Original Aspect Ratio Before / After Comparison Photo */}
                        <BeforeAfterCompare
                          imageSrc={coverImage}
                          altLabel={group.cuisineName}
                          cssFilter={cssFilter}
                          tone={params.sepia}
                          grain={params.grain}
                          splitPercent={splitPct}
                          onSplitChange={(nextPct) =>
                            setSplitByCuisine((prev) => ({
                              ...prev,
                              [group.key]: nextPct,
                            }))
                          }
                          maxHeightClass="max-h-[52vh]"
                        />

                        {/* Three-Dot Box directly below photo (tight spacing) */}
                        <div className="mt-2 flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedDrawerCuisineKey((prev) =>
                                prev === group.key ? null : group.key
                              )
                            }
                            aria-expanded={isDrawerOpen}
                            aria-label={`Show all ${group.cuisineName} dishes`}
                            className={`w-10 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                              isDrawerOpen
                                ? 'bg-white text-black border-white'
                                : 'bg-[#121212] text-white border-white/20 hover:border-white'
                            }`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                          <span className="text-[11px] font-mono text-[#777777] tabular-nums">
                            {group.dishes.length}{' '}
                            {group.dishes.length === 1 ? 'dish' : 'dishes'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Inline Downward Dialog expanding directly below this row when `...` is clicked */}
                {expandedInThisRow && (
                  <InlineCuisineDishesDrawer
                    group={expandedInThisRow}
                    cssFilter={buildCssFilterString(getCuisineParams(expandedInThisRow))}
                    tone={getCuisineParams(expandedInThisRow).sepia}
                    grain={getCuisineParams(expandedInThisRow).grain}
                    onClose={() => setExpandedDrawerCuisineKey(null)}
                  />
                )}
              </div>
            );
          })}

          {/* Centered Modal: Cuisine Preset Tuning (opens ONLY when clicking a Cuisine Name) */}
          {editingPresetGroup && (
            <div
              className="fixed inset-0 z-[65] flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
              onClick={() => setEditingPresetCuisineKey(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="cuisine-preset-editor-title"
                className="w-full max-w-3xl max-h-[90vh] bg-[#121212] border border-[#262626] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Top Bar */}
                <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#222222] shrink-0">
                  <h3
                    id="cuisine-preset-editor-title"
                    className="text-base font-semibold text-white truncate"
                  >
                    {editingPresetGroup.cuisineName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingPresetCuisineKey(null)}
                    aria-label="Close preset settings"
                    className="w-8 h-8 rounded-lg bg-[#1a1a1a] hover:bg-[#282828] text-[#888888] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Body: Halved gap (gap-4 lg:gap-5) between original-ratio photo & sliders */}
                <div className="overflow-y-auto p-5 sm:p-6">
                  <div className="flex flex-col md:flex-row items-start gap-4 lg:gap-5">
                    {/* Left: Exact original aspect ratio Before / After preview */}
                    <div className="shrink-0 max-w-full md:max-w-[54%]">
                      <BeforeAfterCompare
                        imageSrc={
                          editingPresetGroup.coverDish?.image || FALLBACK_KITCHEN_IMAGE
                        }
                        altLabel={editingPresetGroup.cuisineName}
                        cssFilter={buildCssFilterString(editingPresetParams)}
                        tone={editingPresetParams.sepia}
                        grain={editingPresetParams.grain}
                        splitPercent={splitByCuisine[editingPresetGroup.key] ?? 50}
                        onSplitChange={(nextPct) =>
                          setSplitByCuisine((prev) => ({
                            ...prev,
                            [editingPresetGroup.key]: nextPct,
                          }))
                        }
                        maxHeightClass="max-h-[58vh]"
                      />
                    </div>

                    {/* Right: Optional Filter Description + 6 Filter Parameter Sliders */}
                    <div className="flex-1 w-full flex flex-col justify-between space-y-5">
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="modal-cuisine-filter-note"
                            className="text-xs text-[#cccccc] font-medium block"
                          >
                            Filter Description
                          </label>
                          <input
                            id="modal-cuisine-filter-note"
                            type="text"
                            value={labState.cuisineNotes?.[editingPresetGroup.key] || ''}
                            readOnly={!isAuthenticated}
                            onFocus={() => {
                              if (!isAuthenticated) onRequireAuth();
                            }}
                            onChange={(e) =>
                              handleCuisineNoteChange(editingPresetGroup, e.target.value)
                            }
                            placeholder="Optional 1-line filter description..."
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0a0a0a] border border-[#262626] text-xs text-white placeholder:text-[#555555] focus:outline-none focus:border-white"
                          />
                        </div>

                        {FILTER_CONTROLS.map((ctrl) => {
                          const value = editingPresetParams[ctrl.key];
                          const displayVal =
                            ctrl.key === 'sepia'
                              ? value < 0
                                ? `Cool ${Math.abs(value)}`
                                : value > 0
                                  ? `Warm ${value}`
                                  : '0'
                              : ctrl.key === 'hueRotate' && value > 0
                                ? `+${value}${ctrl.unit}`
                                : `${value}${ctrl.unit}`;

                          return (
                            <div key={ctrl.key} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <label
                                  htmlFor={`modal-cuisine-param-${ctrl.key}`}
                                  className="text-[#cccccc] font-medium"
                                >
                                  {ctrl.label}
                                </label>
                                <span className="font-mono text-[11px] text-[#999999] tabular-nums">
                                  {displayVal}
                                </span>
                              </div>
                              <input
                                id={`modal-cuisine-param-${ctrl.key}`}
                                type="range"
                                min={ctrl.min}
                                max={ctrl.max}
                                step={ctrl.step}
                                value={value}
                                onChange={(e) =>
                                  handlePresetParamChange(
                                    editingPresetGroup,
                                    ctrl.key,
                                    Number(e.target.value)
                                  )
                                }
                                className="lab-range"
                              />
                              {ctrl.key === 'sepia' && (
                                <div className="flex items-center justify-between text-[10px] text-[#666666]">
                                  <span>Cool</span>
                                  <span>Warm</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => handleResetCuisinePreset(editingPresetGroup)}
                          disabled={!isEditingPresetModified}
                          className={`inline-flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                            isEditingPresetModified
                              ? 'text-[#cccccc] hover:text-white cursor-pointer'
                              : 'text-[#444444] cursor-default'
                          }`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Preset</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyCssFilter(editingPresetParams)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161616] border border-white/15 hover:border-white text-xs text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {copiedFilter ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied CSS</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy CSS Filter</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* EXPERIMENT 02: CUISINE WEAVING (Natural Photo Proportions + 20x20)    */}
      {/* ===================================================================== */}
      {activeExperiment === 'weaving' && (
        <section
          aria-label="Cuisine Weaving"
          className="pt-8 sm:pt-10 space-y-12 sm:space-y-16"
        >
          {cuisineGroups.map((group) => {
            if (group.dishes.length === 0) return null;

            return (
              <div key={group.key} className="space-y-5">
                {/* Cuisine Section Header (Left-aligned Cuisine Name only) */}
                <div className="border-b border-white/10 pb-3 text-left">
                  <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-white">
                    {group.cuisineName}
                  </h2>
                </div>

                {/* Natural Photo Proportions Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5 items-start">
                  {group.dishes.map((dish) => {
                    const isWoven = wovenDishIdSet.has(dish.id);
                    const swatches = getDishSwatches(dish.id);
                    const label = dish.dishNumber ? `No. ${dish.dishNumber}` : dish.date.slice(5);

                    return (
                      <button
                        key={dish.id}
                        type="button"
                        onClick={() => setEditingWeavingDishId(dish.id)}
                        aria-label={label}
                        className="group block focus-visible:outline-none cursor-pointer w-full"
                      >
                        {/* Natural original photo aspect ratio container */}
                        <div
                          className={`relative w-full rounded-xl overflow-hidden bg-[#121212] border transition-colors ${
                            isWoven
                              ? 'border-transparent group-hover:border-white/60'
                              : 'border-white/10 group-hover:border-white/60'
                          }`}
                        >
                          {/* Always keep original photo dimensions as natural aspect sizer */}
                          <img
                            src={dish.image}
                            alt={label}
                            referrerPolicy="no-referrer"
                            className={`block w-full h-auto transition-transform duration-500 group-hover:scale-[1.03] ${
                              isWoven ? 'opacity-0 pointer-events-none' : 'opacity-100'
                            }`}
                          />
                          {isWoven && (
                            <div className="absolute inset-0 w-full h-full transition-transform duration-500 group-hover:scale-[1.03]">
                              <WeavingSwatchSvg
                                swatches={swatches}
                                ariaLabel={`${label} 20 by 20 knit swatch`}
                              />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Centered Modal: Adjust Color Palette & Live 20x20 Crochet Preview */}
          {editingWeavingDish && (
            <div
              className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
              onClick={() => setEditingWeavingDishId(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="weaving-editor-title"
                className="w-full max-w-6xl max-h-[90vh] bg-[#121212] border border-[#262626] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Top Bar */}
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#222222] shrink-0">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <h3
                      id="weaving-editor-title"
                      className="text-base font-semibold text-white truncate"
                    >
                      {editingWeavingDish.dishNumber
                        ? `No. ${editingWeavingDish.dishNumber}`
                        : editingWeavingDish.date}
                    </h3>
                    <span className="text-xs text-[#888888] truncate">
                      {resolveDishCuisine(editingWeavingDish)}
                    </span>
                    <span className="text-xs font-mono text-[#666666] tabular-nums shrink-0">
                      {editingWeavingDish.date}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingWeavingDishId(null)}
                    aria-label="Close weaving editor"
                    className="w-7 h-7 rounded-lg bg-[#1a1a1a] hover:bg-[#282828] text-[#888888] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Body: Halved object spacing + unified-width responsive layout */}
                <div className="overflow-y-auto p-2.5 sm:p-3">
                  <div
                    className={
                      useCompactWeavingLayout
                        ? 'grid grid-cols-2 gap-3 items-start'
                        : 'grid grid-cols-12 gap-3.5 items-stretch'
                    }
                  >
                    {/* Left: Dish Photo left-aligned with equal column width */}
                    <div
                      className={`flex flex-col min-w-0 ${
                        useCompactWeavingLayout ? 'col-span-1' : 'col-span-4'
                      }`}
                    >
                      <div className="h-5 flex items-baseline justify-start mb-1.5 shrink-0">
                        <span className="text-xs font-medium text-white">Dish</span>
                      </div>
                      <div className="flex-1 flex items-start justify-start w-full">
                        <div
                          className={`relative w-full rounded-xl overflow-hidden bg-[#0a0a0a] border transition-colors ${
                            activePipetteIdx !== null
                              ? 'border-white ring-1 ring-white/50'
                              : 'border-white/10'
                          }`}
                        >
                          {editingWeavingDish.image ? (
                            <img
                              ref={samplePhotoImgRef}
                              src={editingWeavingDish.image}
                              alt="Dish reference for color sampling"
                              referrerPolicy="no-referrer"
                              onClick={handlePhotoSampleClick}
                              className={`block w-full h-auto ${
                                activePipetteIdx !== null ? 'cursor-crosshair' : ''
                              }`}
                            />
                          ) : (
                            <div className="aspect-square w-full" />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Center / Right-of-Dish: Weaving Preview with exact same width as Dish */}
                    <div
                      className={`flex flex-col min-w-0 ${
                        useCompactWeavingLayout ? 'col-span-1' : 'col-span-4'
                      }`}
                    >
                      <div className="h-5 flex items-baseline justify-start mb-1.5 shrink-0">
                        <span className="text-xs font-medium text-white truncate">
                          Woven Pattern Preview
                        </span>
                      </div>
                      <div className="flex-1 flex items-start justify-start w-full">
                        <div className="relative w-full rounded-xl overflow-hidden shadow-lg">
                          {editingWeavingDish.image ? (
                            <>
                              <img
                                src={editingWeavingDish.image}
                                alt=""
                                aria-hidden="true"
                                className="block w-full h-auto opacity-0 pointer-events-none"
                              />
                              <div className="absolute inset-0 w-full h-full">
                                <WeavingSwatchSvg
                                  swatches={editingDishSwatches}
                                  highlightedIndex={hoveredSwatchIdx}
                                  ariaLabel="Woven yarn color preview"
                                />
                              </div>
                            </>
                          ) : (
                            <div className="aspect-square w-full">
                              <WeavingSwatchSvg
                                swatches={editingDishSwatches}
                                highlightedIndex={hoveredSwatchIdx}
                                ariaLabel="Woven yarn color preview"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right (Desktop / Tablet Landscape) or Bottom (Mobile + Tablet Portrait): Color Palette Sliders */}
                    <div
                      className={`flex flex-col min-w-0 ${
                        useCompactWeavingLayout ? 'col-span-2' : 'col-span-4'
                      }`}
                    >
                      <div className="h-5 flex items-baseline justify-start mb-1.5 shrink-0">
                        <span className="text-xs font-medium text-white">Color Palette</span>
                      </div>

                      <div className="flex-1 flex flex-col justify-between gap-1.5">
                        <div className="space-y-1">
                          {/* Manual Swatch Rows (4-6 HEX + Ratios + Eyedropper) */}
                          <div className="space-y-1">
                            {editingNormalizedSwatches.map((swatch, idx) => {
                              const isHighlighted = hoveredSwatchIdx === idx;
                              const isPipetteActive = activePipetteIdx === idx;
                              const draftHex = hexDrafts[idx] ?? swatch.hex;

                              return (
                                <div
                                  key={idx}
                                  onMouseEnter={() => setHoveredSwatchIdx(idx)}
                                  onMouseLeave={() => setHoveredSwatchIdx(null)}
                                  className={`flex items-center gap-1.5 py-0.5 px-1.5 -mx-1.5 rounded-lg transition-colors ${
                                    isHighlighted ? 'bg-white/[0.04]' : ''
                                  }`}
                                >
                                  <label
                                    className="relative w-6 h-6 rounded-sm border border-white/20 shrink-0 overflow-hidden cursor-pointer"
                                    style={{ backgroundColor: swatch.hex }}
                                    title={`Pick color ${idx + 1}`}
                                  >
                                    <input
                                      type="color"
                                      value={isValidHex(swatch.hex) ? swatch.hex : '#888888'}
                                      onClick={(e) => {
                                        if (!isAuthenticated) {
                                          e.preventDefault();
                                          onRequireAuth();
                                        }
                                      }}
                                      onChange={(e) =>
                                        handleSwatchColorPicker(idx, e.target.value)
                                      }
                                      aria-label={`Color picker ${idx + 1}`}
                                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                                    />
                                  </label>

                                  {editingWeavingDish.image && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!isAuthenticated) {
                                          onRequireAuth();
                                          return;
                                        }
                                        setActivePipetteIdx((prev) => (prev === idx ? null : idx));
                                      }}
                                      title="Sample color directly from photo"
                                      aria-label={`Eyedropper for color ${idx + 1}`}
                                      aria-pressed={isPipetteActive}
                                      className={`p-1 rounded-md border transition-colors shrink-0 cursor-pointer ${
                                        isPipetteActive
                                          ? 'bg-white text-black border-white'
                                          : 'bg-transparent text-[#888888] border-transparent hover:text-white'
                                      }`}
                                    >
                                      <Pipette className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  <input
                                    type="text"
                                    value={draftHex}
                                    maxLength={7}
                                    readOnly={!isAuthenticated}
                                    onFocus={() => {
                                      if (!isAuthenticated) onRequireAuth();
                                    }}
                                    onChange={(e) =>
                                      handleSwatchHexChange(idx, e.target.value)
                                    }
                                    onBlur={() => {
                                      setHexDrafts((prev) => {
                                        const copy = { ...prev };
                                        delete copy[idx];
                                        return copy;
                                      });
                                    }}
                                    aria-label={`HEX code ${idx + 1}`}
                                    className="w-[68px] bg-transparent border-b border-transparent focus:border-white/50 focus:outline-none font-mono text-xs uppercase text-white tabular-nums shrink-0"
                                  />

                                  <div className="flex-1 min-w-[56px] flex items-center">
                                    <input
                                      type="range"
                                      min={2}
                                      max={60}
                                      step={1}
                                      value={Math.min(60, Math.max(2, swatch.ratio))}
                                      onChange={(e) =>
                                        handleSwatchRatioChange(idx, Number(e.target.value))
                                      }
                                      aria-label={`Ratio for ${swatch.hex}`}
                                      className="lab-range"
                                    />
                                  </div>

                                  <span className="w-9 text-right font-mono text-xs text-[#cccccc] tabular-nums shrink-0">
                                    {swatch.percent}%
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSwatch(idx)}
                                    disabled={editingDishSwatches.length <= 4}
                                    aria-label={`Remove color ${idx + 1}`}
                                    className={`p-1 transition-colors shrink-0 ${
                                      editingDishSwatches.length > 4
                                        ? 'text-[#666666] hover:text-white cursor-pointer'
                                        : 'text-[#2b2b2b] cursor-default'
                                    }`}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Palette Actions Footer */}
                        <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
                          <button
                            type="button"
                            onClick={handleAddSwatch}
                            disabled={editingDishSwatches.length >= 6}
                            className={`inline-flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                              editingDishSwatches.length < 6
                                ? 'text-[#cccccc] hover:text-white cursor-pointer'
                                : 'text-[#444444] cursor-default'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Color ({editingDishSwatches.length}/6)</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleResetDishPalette}
                            disabled={
                              !wovenDishIdSet.has(editingWeavingDish.id) &&
                              !labState.dishPalettes?.[editingWeavingDish.id]
                            }
                            className={`inline-flex items-center gap-1.5 text-xs transition-colors whitespace-nowrap ${
                              wovenDishIdSet.has(editingWeavingDish.id) ||
                              labState.dishPalettes?.[editingWeavingDish.id]
                                ? 'text-[#cccccc] hover:text-white cursor-pointer'
                                : 'text-[#444444] cursor-default'
                            }`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset to Dish</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
