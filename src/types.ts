export type MoodType = 'happy' | 'soso' | 'sad';
export type LifeStateType = 'busy' | 'moderate' | 'free';

export interface DateVibeItem {
  id: string;
  dishNumber?: string; // e.g. "072", "068", "001"
  title?: string;
  date: string; // ISO date string 'YYYY-MM-DD'
  mood?: MoodType; // happy (橘), soso (白), sad (藍紫)
  lifeState?: LifeStateType; // busy, soso, free
  cooked?: boolean; // true: 有 cook (實心); false: 沒有 cook (外框線)
  // Category 1: Emotion & Color
  emotion?: {
    hue?: number;
    text?: string;
    emoji?: string;
  };
  // Category 2: City & Location (Lived In & Cooked At)
  city?: {
    name?: string; // Lived In
    country?: string;
    location?: string; // Cooked At
    coords?: { x: number; y: number };
    period?: string;
    particleSize?: number;
    density?: number;
    functionality?: number;
    pace?: number;
  };
  // Category 3: Tasty & Texture
  flavor?: {
    lightness?: number;
    chroma?: number;
    mouthfeel?: number;
    flavorVal?: number;
  };
  // Notes
  note?: string; // Something about...
  quote?: string; // Short note
  recipeNotes?: string;
  // Visuals & IG
  image?: string; // Primary image for visual impression
  igPhoto?: string | null;
  igUrl?: string | null;
  youtubeUrl?: string | null;
  songTitle?: string | null;
  beforeImage?: string | null;
  afterImage?: string | null;
  // Data Lab Cuisine grouping & representative cover flag
  cuisine?: string;
  isCuisineCover?: boolean;
}

export interface PlaceFilterParams {
  brightness: number; // % (e.g. 100)
  contrast: number; // % (e.g. 100)
  saturation: number; // % (e.g. 100)
  sepia: number; // % (e.g. 0)
  hueRotate: number; // deg (e.g. 0)
  grain: number; // % (0 - 100)
}

export interface CuisineColorPreset {
  id: string;
  cuisineName: string;
  note?: string;
  params: PlaceFilterParams;
}

export interface DishColorSwatch {
  hex: string;
  ratio: number; // relative weight or percentage
  label?: string;
}

export interface DishTextilePalette {
  dishId: string;
  note?: string;
  swatches: DishColorSwatch[]; // 4 - 6 manually assigned HEX colors
}

export interface LabPersistedState {
  cuisineParams?: Record<string, PlaceFilterParams>;
  cuisineNotes?: Record<string, string>;
  dishPalettes?: Record<string, DishColorSwatch[]>;
  wovenDishIds?: string[];
}

export interface ExportedArchivePayload {
  exportedAt?: string;
  dishes: DateVibeItem[];
  dataLab?: LabPersistedState;
}

export type ViewMode = 'home' | 'year' | 'dish' | 'place' | 'lab' | 'about';
