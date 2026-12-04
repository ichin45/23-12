import { DateVibeItem, ExportedArchivePayload, LabPersistedState } from '../types';
import { getDishNumberByDate } from '../utils/dishNumber';
import rawArchive from './dishes.json';

function parseSeedArchive(): {
  dishes: DateVibeItem[];
  dataLab: LabPersistedState | null;
  exportedAt: string | null;
} {
  const unknownRaw = rawArchive as unknown;
  if (Array.isArray(unknownRaw)) {
    return {
      dishes: unknownRaw as DateVibeItem[],
      dataLab: null,
      exportedAt: null,
    };
  }
  if (unknownRaw && typeof unknownRaw === 'object') {
    const obj = unknownRaw as Partial<ExportedArchivePayload>;
    return {
      dishes: Array.isArray(obj.dishes) ? obj.dishes : [],
      dataLab: obj.dataLab && typeof obj.dataLab === 'object' ? obj.dataLab : null,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : null,
    };
  }
  return { dishes: [], dataLab: null, exportedAt: null };
}

const parsedSeed = parseSeedArchive();

export const INITIAL_DISHES: DateVibeItem[] = parsedSeed.dishes.map((dish) => ({
  ...dish,
  dishNumber: dish.dishNumber ? String(dish.dishNumber) : getDishNumberByDate(dish.date),
}));

export const INITIAL_DATA_LAB: LabPersistedState | null = parsedSeed.dataLab;
export const SEED_EXPORTED_AT: string | null = parsedSeed.exportedAt;
