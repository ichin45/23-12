import { DateVibeItem, LabPersistedState } from '../types';
import { INITIAL_DATA_LAB, INITIAL_DISHES, SEED_EXPORTED_AT } from '../data/seedData';

const LOCAL_STORAGE_KEY = '23_12_midnight_pot_dishes';
const LAB_STORAGE_KEY = '23_12_data_lab_overrides_v2';
const SEED_VERSION_KEY = '23_12_seed_exported_at';
const DB_NAME = '23_12_MidnightPot_DB';
const DB_VERSION = 1;
const STORE_NAME = 'dishes_store';
const RECORD_KEY = 'saved_dishes_list';

function isSeedNewerThanLocal(): boolean {
  if (!SEED_EXPORTED_AT) return false;
  try {
    const applied = localStorage.getItem(SEED_VERSION_KEY);
    if (!applied) return true;
    const seedMs = Date.parse(SEED_EXPORTED_AT);
    const appliedMs = Date.parse(applied);
    if (!Number.isNaN(seedMs) && !Number.isNaN(appliedMs)) {
      return seedMs > appliedMs;
    }
    return SEED_EXPORTED_AT !== applied;
  } catch {
    return false;
  }
}

export function markSeedExportedAt(exportedAt: string) {
  try {
    localStorage.setItem(SEED_VERSION_KEY, exportedAt);
  } catch {
    // ignore storage errors
  }
}

// Open or initialize IndexedDB
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Sanitize dishes to ensure all required fields are valid and updated
export function sanitizeDishes(raw: DateVibeItem[]): DateVibeItem[] {
  if (!Array.isArray(raw)) return INITIAL_DISHES;

  return raw
    .filter((d: DateVibeItem) => d && d.id !== 'dish-8')
    .map((d: DateVibeItem) => ({
      ...d,
      image:
        d.image && !d.image.includes('images.unsplash.com') && !d.image.startsWith('/assets/aistudio/')
          ? d.image
          : '',
    }));
}

// Synchronously get initial dishes on component mount from localStorage, fallback to INITIAL_DISHES
export function getInitialDishes(): DateVibeItem[] {
  if (isSeedNewerThanLocal()) {
    return INITIAL_DISHES;
  }
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sanitizeDishes(parsed);
      }
    }
  } catch (e) {
    console.warn('Could not read from localStorage:', e);
  }
  return INITIAL_DISHES;
}

// Asynchronously load from IndexedDB (unlimited quota storage)
export async function loadDishesFromStorage(): Promise<DateVibeItem[]> {
  if (isSeedNewerThanLocal() && SEED_EXPORTED_AT) {
    await persistDishes(INITIAL_DISHES);
    if (INITIAL_DATA_LAB) {
      persistLabState(INITIAL_DATA_LAB);
    }
    markSeedExportedAt(SEED_EXPORTED_AT);
    return INITIAL_DISHES;
  }

  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(RECORD_KEY);

    const result = await new Promise<DateVibeItem[] | undefined>((resolve, reject) => {
      getRequest.onsuccess = () => resolve(getRequest.result);
      getRequest.onerror = () => reject(getRequest.error);
    });

    if (result && Array.isArray(result) && result.length > 0) {
      return sanitizeDishes(result);
    }
  } catch (err) {
    console.warn('IndexedDB read fallback to localStorage:', err);
  }

  return getInitialDishes();
}

// Asynchronously save dishes to BOTH IndexedDB (unlimited quota) and localStorage (fast synchronous access)
export async function persistDishes(dishesToSave: DateVibeItem[]): Promise<void> {
  const sanitized = sanitizeDishes(dishesToSave);

  // 1. Save to IndexedDB (safe for high-resolution images & unlimited entries)
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      store.put(sanitized, RECORD_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } catch (err) {
    console.warn('Could not save to IndexedDB:', err);
  }

  // 2. Also save to localStorage as fast backup (if quota allows)
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.warn('localStorage quota reached, removing stale cache and relying on IndexedDB:', err);
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

export function loadLabState(): LabPersistedState {
  if (isSeedNewerThanLocal() && INITIAL_DATA_LAB) {
    return INITIAL_DATA_LAB;
  }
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
  return INITIAL_DATA_LAB || {};
}

export function persistLabState(next: LabPersistedState): void {
  try {
    localStorage.setItem(LAB_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}
