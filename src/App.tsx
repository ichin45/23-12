import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Download, Upload, Lock, LogOut, Menu, X } from 'lucide-react';
import { DateVibeItem, ViewMode } from './types';
import { CustomCursor } from './components/CustomCursor';
import { HomeView } from './components/HomeView';
import { YearView } from './components/YearView';
import { DishView } from './components/DishView';
import { PlaceView } from './components/PlaceView';
import { AboutView } from './components/AboutView';
import { DataLabView } from './components/DataLabView';
import { DishDetailModal } from './components/DishDetailModal';
import { LoginModal } from './components/LoginModal';
import { fadeAndStopAudio } from './utils/audioPlayer';
import {
  SolidCalendarIcon,
  SolidPaellaDishIcon,
  SolidPlacePinIcon,
  SolidLabIcon,
  SolidHeartIcon,
} from './components/Icons';
import {
  getInitialDishes,
  loadDishesFromStorage,
  persistDishes,
  sanitizeDishes,
} from './utils/storage';
import { getDishNumberByDate } from './utils/dishNumber';
import {
  normalizeCuisineKey,
  resolveDishCuisine,
} from './data/dataLabConfig';

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('home');
  const [selectedCityName, setSelectedCityName] = useState<string | undefined>(undefined);
  const [selectedCookedAt, setSelectedCookedAt] = useState<string | undefined>(undefined);

  // Editor authentication state (kept strictly in React memory)
  const [authUser, setAuthUser] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const pendingAuthCallbackRef = useRef<(() => void) | null>(null);
  const isAuthenticated = authUser !== null;

  const requestAuth = (onSuccess?: () => void) => {
    if (isAuthenticated) {
      if (onSuccess) onSuccess();
      return;
    }
    pendingAuthCallbackRef.current = onSuccess || null;
    setLoginModalOpen(true);
  };

  const handleLoginSuccess = (username: string) => {
    setAuthUser(username);
    setLoginModalOpen(false);
    const cb = pendingAuthCallbackRef.current;
    pendingAuthCallbackRef.current = null;
    if (cb) cb();
  };

  const handleSignOut = () => {
    setAuthUser(null);
    pendingAuthCallbackRef.current = null;
  };

  // Dishes state initialized synchronously from local storage / seed
  const [dishes, setDishes] = useState<DateVibeItem[]>(getInitialDishes);

  // Load from unlimited-quota IndexedDB on startup
  useEffect(() => {
    loadDishesFromStorage().then((loaded) => {
      if (loaded && loaded.length > 0) {
        setDishes(loaded);
      }
    });
  }, []);

  // Collect only cuisine names that have actually appeared in recorded dishes
  const existingCuisines = useMemo(() => {
    const map = new Map<string, string>();
    dishes.forEach((d) => {
      const explicit = d.cuisine?.trim();
      if (!explicit) return;
      const key = normalizeCuisineKey(explicit);
      if (!map.has(key)) {
        map.set(key, explicit);
      }
    });
    return Array.from(map.values());
  }, [dishes]);

  // Modal inspection / editing state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<DateVibeItem | null>(null);
  const [modalStartInEdit, setModalStartInEdit] = useState(false);
  const [initialModalDate, setInitialModalDate] = useState<string>('2026-09-12');

  const saveDishes = (newDishes: DateVibeItem[]) => {
    setDishes(newDishes);
    persistDishes(newDishes);
  };

  const handleSaveDish = (dishToSave: DateVibeItem) => {
    if (!isAuthenticated) {
      requestAuth();
      return;
    }

    const savedCuisineKey = dishToSave.cuisine
      ? normalizeCuisineKey(dishToSave.cuisine)
      : '';
    const shouldClearOtherCovers = Boolean(dishToSave.isCuisineCover && savedCuisineKey);

    const exists = dishes.some((d) => d.id === dishToSave.id);
    const nextList = exists
      ? dishes.map((d) => {
          if (d.id === dishToSave.id) return dishToSave;
          if (
            shouldClearOtherCovers &&
            d.isCuisineCover &&
            normalizeCuisineKey(resolveDishCuisine(d)) === savedCuisineKey
          ) {
            return { ...d, isCuisineCover: false };
          }
          return d;
        })
      : [
          dishToSave,
          ...dishes.map((d) => {
            if (
              shouldClearOtherCovers &&
              d.isCuisineCover &&
              normalizeCuisineKey(resolveDishCuisine(d)) === savedCuisineKey
            ) {
              return { ...d, isCuisineCover: false };
            }
            return d;
          }),
        ];

    saveDishes(nextList);
  };

  // Fade out and stop any playing audio on page change
  useEffect(() => {
    fadeAndStopAudio(1000);
  }, [viewMode]);

  const handleDeleteDish = (id: string) => {
    if (!isAuthenticated) {
      requestAuth();
      return;
    }
    saveDishes(dishes.filter((d) => d.id !== id));
  };

  const [jsonActionLabel, setJsonActionLabel] = useState<'exported' | 'imported' | 'error' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    const payload = JSON.stringify(dishes, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dishes.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setJsonActionLabel('exported');
    setTimeout(() => setJsonActionLabel(null), 1800);
  };

  const handleImportClick = () => {
    if (!isAuthenticated) {
      requestAuth(() => {
        fileInputRef.current?.click();
      });
      return;
    }
    fileInputRef.current?.click();
  };

  const handleImportJsonChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isAuthenticated) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setJsonActionLabel('error');
        setTimeout(() => setJsonActionLabel(null), 2000);
        return;
      }

      const normalized = sanitizeDishes(
        parsed
          .filter(
            (item): item is DateVibeItem =>
              Boolean(item && typeof item.id === 'string' && typeof item.date === 'string')
          )
          .map((item) => ({
            ...item,
            dishNumber: item.dishNumber ? String(item.dishNumber) : getDishNumberByDate(item.date),
          }))
      );

      saveDishes(normalized);
      setJsonActionLabel('imported');
      setTimeout(() => setJsonActionLabel(null), 1800);
    } catch {
      setJsonActionLabel('error');
      setTimeout(() => setJsonActionLabel(null), 2000);
    }
  };

  const handleSelectDish = (dish: DateVibeItem) => {
    fadeAndStopAudio(1000);
    const openEditDirectly = () => {
      setSelectedDish(dish);
      setModalStartInEdit(true);
      setModalOpen(true);
    };

    if (!isAuthenticated) {
      requestAuth(openEditDirectly);
      return;
    }
    openEditDirectly();
  };

  const handleAddNewDish = (targetDate?: string) => {
    const openCreateModal = () => {
      setSelectedDish(null);
      setModalStartInEdit(true);
      setInitialModalDate(targetDate || new Date().toISOString().split('T')[0]);
      setModalOpen(true);
    };

    if (!isAuthenticated) {
      requestAuth(openCreateModal);
      return;
    }
    openCreateModal();
  };

  const handleNavigateToYear = () => {
    setViewMode('year');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateToPlace = (cookedAt?: string, livedIn?: string) => {
    setSelectedCookedAt(cookedAt);
    setSelectedCityName(livedIn || cookedAt);
    setViewMode('place');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [homeKey, setHomeKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const checkShouldUseHamburgerHeader = () => {
    if (typeof window === 'undefined') return false;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isPortrait = window.matchMedia('(orientation: portrait)').matches;
    if (width < 768) return true;
    if (width <= 1100 && isPortrait) return true;
    if (height < 560 && width < 1024) return true;
    return false;
  };

  const [useHamburgerHeader, setUseHamburgerHeader] = useState<boolean>(
    checkShouldUseHamburgerHeader
  );

  useEffect(() => {
    const updateHeaderMode = () => {
      const next = checkShouldUseHamburgerHeader();
      setUseHamburgerHeader(next);
      if (!next) setMobileMenuOpen(false);
    };
    updateHeaderMode();
    const orientationMq = window.matchMedia('(orientation: portrait)');
    window.addEventListener('resize', updateHeaderMode);
    window.addEventListener('orientationchange', updateHeaderMode);
    orientationMq.addEventListener('change', updateHeaderMode);
    return () => {
      window.removeEventListener('resize', updateHeaderMode);
      window.removeEventListener('orientationchange', updateHeaderMode);
      orientationMq.removeEventListener('change', updateHeaderMode);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavigateHome = () => {
    setMobileMenuOpen(false);
    if (viewMode === 'home') {
      setHomeKey((k) => k + 1);
    } else {
      setViewMode('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#f5f5f5] flex flex-col font-sans selection:bg-[#262626] selection:text-white relative">
      {/* Subtle cursor interaction */}
      <CustomCursor />

      {/* Header Navigation - Permanently FIXED above Dish, Place, Year, Data Lab, About */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#080808]/95 backdrop-blur-md border-b border-white/5 w-full">
        <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Left: Brand mark back to home or refresh if already on home */}
          <button
            type="button"
            onClick={handleNavigateHome}
            className="flex items-center mt-0.5 group whitespace-nowrap shrink-0 text-left cursor-pointer"
            title="Home / Refresh"
            aria-label="23:12 Home"
          >
            <span className="relative block w-[66px] h-[34px] sm:w-[72px] sm:h-[36px] overflow-hidden mix-blend-lighten transition-opacity duration-200 group-hover:opacity-75">
              <img
                src="/assets/aistudio/2312_83351ffb.jpg"
                alt="23:12"
                className="absolute max-w-none w-[84px] h-[84px] -left-[15px] -top-[6px] sm:w-[92px] sm:h-[92px] sm:-left-[16px] sm:-top-[6px] block"
              />
            </span>
          </button>

          {/* Center + Right: Inline on Desktop / Landscape Tablet, Hamburger Menu on Mobile & Portrait Tablet */}
          {!useHamburgerHeader ? (
            <>
              {/* Center: Navigation Modes truly centered in viewport (Dish, Place, Year, Data Lab, About) */}
              <nav className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2.5 sm:gap-4">
                {/* 1. DISH */}
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('dish');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    viewMode === 'dish'
                      ? 'text-[#ffffff]'
                      : 'text-[#555555] hover:text-[#cccccc]'
                  }`}
                  title="Dish"
                  aria-label="Dish"
                >
                  <SolidPaellaDishIcon className="w-5 h-5" />
                </button>

                {/* 2. PLACE */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCityName(undefined);
                    setViewMode('place');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    viewMode === 'place'
                      ? 'text-[#ffffff]'
                      : 'text-[#555555] hover:text-[#cccccc]'
                  }`}
                  title="Place"
                  aria-label="Place"
                >
                  <SolidPlacePinIcon className="w-5 h-5" />
                </button>

                {/* 3. YEAR */}
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('year');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    viewMode === 'year'
                      ? 'text-[#ffffff]'
                      : 'text-[#555555] hover:text-[#cccccc]'
                  }`}
                  title="Year"
                  aria-label="Year"
                >
                  <SolidCalendarIcon className="w-5 h-5" />
                </button>

                {/* 4. DATA LAB */}
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('lab');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    viewMode === 'lab'
                      ? 'text-[#ffffff]'
                      : 'text-[#555555] hover:text-[#cccccc]'
                  }`}
                  title="Data Lab"
                  aria-label="Data Lab"
                >
                  <SolidLabIcon className="w-5 h-5" />
                </button>

                {/* 5. ABOUT */}
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('about');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    viewMode === 'about'
                      ? 'text-[#ffffff]'
                      : 'text-[#555555] hover:text-[#cccccc]'
                  }`}
                  title="About"
                  aria-label="About"
                >
                  <SolidHeartIcon className="w-5 h-5" />
                </button>
              </nav>

              {/* Right: Export / Import / Editor Sign In */}
              <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
                <button
                  type="button"
                  onClick={handleExportJson}
                  title={jsonActionLabel === 'exported' ? 'Exported dishes.json' : 'Export dishes.json'}
                  aria-label="Export JSON"
                  className={`inline-flex items-center justify-center p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    jsonActionLabel === 'exported'
                      ? 'text-[#ffffff]'
                      : 'text-[#888888] hover:text-[#ffffff]'
                  }`}
                >
                  <Download className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleImportClick}
                  title={
                    !isAuthenticated
                      ? 'Sign in to import dishes.json'
                      : jsonActionLabel === 'imported'
                        ? 'Imported dishes.json'
                        : jsonActionLabel === 'error'
                          ? 'Invalid JSON file'
                          : 'Import dishes.json'
                  }
                  aria-label="Import JSON"
                  className={`inline-flex items-center justify-center p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    jsonActionLabel === 'error'
                      ? 'text-red-400'
                      : jsonActionLabel === 'imported'
                        ? 'text-[#ffffff]'
                        : 'text-[#888888] hover:text-[#ffffff]'
                  }`}
                >
                  <Upload className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isAuthenticated) {
                      handleSignOut();
                    } else {
                      requestAuth();
                    }
                  }}
                  title={
                    isAuthenticated
                      ? `Signed in as ${authUser} · Click to sign out`
                      : 'Sign in to edit'
                  }
                  aria-label={isAuthenticated ? 'Sign out' : 'Sign in to edit'}
                  className={`inline-flex items-center justify-center p-1 bg-transparent border-0 transition-colors cursor-pointer ${
                    isAuthenticated
                      ? 'text-[#ffffff] hover:text-[#cccccc]'
                      : 'text-[#888888] hover:text-[#ffffff]'
                  }`}
                >
                  {isAuthenticated ? (
                    <LogOut className="w-5 h-5" />
                  ) : (
                    <Lock className="w-5 h-5" />
                  )}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex items-center justify-center p-2 -mr-1 rounded-lg text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJsonChange}
            className="hidden"
          />
        </div>
      </header>

      {/* Mobile & Portrait Tablet Hamburger Menu Drawer */}
      {useHamburgerHeader && mobileMenuOpen && (
        <>
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] animate-fadeIn"
            aria-hidden="true"
          />
          <div
            role="menu"
            aria-label="Site navigation"
            className="fixed top-14 right-4 sm:right-6 z-50 mt-2 w-56 rounded-2xl bg-[#101012]/98 backdrop-blur-md border border-white/15 shadow-2xl p-2 animate-slide-down"
          >
            <div className="space-y-0.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setViewMode('dish');
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                  viewMode === 'dish'
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-[#999999] hover:text-white hover:bg-white/5'
                }`}
              >
                <SolidPaellaDishIcon className="w-4 h-4 shrink-0" />
                <span>Dish</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSelectedCityName(undefined);
                  setViewMode('place');
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                  viewMode === 'place'
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-[#999999] hover:text-white hover:bg-white/5'
                }`}
              >
                <SolidPlacePinIcon className="w-4 h-4 shrink-0" />
                <span>Place</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setViewMode('year');
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                  viewMode === 'year'
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-[#999999] hover:text-white hover:bg-white/5'
                }`}
              >
                <SolidCalendarIcon className="w-4 h-4 shrink-0" />
                <span>Year</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setViewMode('lab');
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                  viewMode === 'lab'
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-[#999999] hover:text-white hover:bg-white/5'
                }`}
              >
                <SolidLabIcon className="w-4 h-4 shrink-0" />
                <span>Data Lab</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setViewMode('about');
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                  viewMode === 'about'
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-[#999999] hover:text-white hover:bg-white/5'
                }`}
              >
                <SolidHeartIcon className="w-4 h-4 shrink-0" />
                <span>About</span>
              </button>
            </div>

            <div className="my-1.5 border-t border-white/10" />

            <div className="space-y-0.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  handleExportJson();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-[#999999] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{jsonActionLabel === 'exported' ? 'Exported JSON' : 'Export JSON'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleImportClick();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-[#999999] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>
                  {jsonActionLabel === 'imported'
                    ? 'Imported JSON'
                    : jsonActionLabel === 'error'
                      ? 'Invalid JSON'
                      : 'Import JSON'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (isAuthenticated) {
                    handleSignOut();
                  } else {
                    requestAuth();
                  }
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                  isAuthenticated
                    ? 'text-white hover:bg-white/5'
                    : 'text-[#999999] hover:text-white hover:bg-white/5'
                }`}
              >
                {isAuthenticated ? (
                  <>
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span className="truncate">Sign out ({authUser})</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Sign in to edit</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Fixed Header Spacer */}
      <div className="h-14 w-full shrink-0" />

      {/* Main Viewport Container */}
      <main className="flex-1 w-full">
        {viewMode === 'home' && (
          <HomeView
            key={homeKey}
            onNavigate={(mode) => {
              setViewMode(mode);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {viewMode === 'year' && (
          <YearView
            dishes={dishes}
            onSelectDish={handleSelectDish}
            onAddNewAtDate={(d) => handleAddNewDish(d)}
          />
        )}

        {viewMode === 'dish' && <DishView dishes={dishes} />}

        {viewMode === 'place' && (
          <PlaceView
            dishes={dishes}
            selectedCityName={selectedCityName}
            selectedCookedAt={selectedCookedAt}
          />
        )}

        {viewMode === 'lab' && (
          <DataLabView
            dishes={dishes}
            isAuthenticated={isAuthenticated}
            onRequireAuth={requestAuth}
          />
        )}

        {viewMode === 'about' && <AboutView />}
      </main>

      {/* Modal for Dish Inspection & Editing */}
      <DishDetailModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setModalStartInEdit(false);
        }}
        dish={selectedDish}
        startInEditMode={modalStartInEdit}
        initialDate={initialModalDate}
        isAuthenticated={isAuthenticated}
        onRequireAuth={requestAuth}
        existingCuisines={existingCuisines}
        onSave={handleSaveDish}
        onDelete={handleDeleteDish}
        onNavigateToYear={handleNavigateToYear}
        onNavigateToPlace={handleNavigateToPlace}
      />

      {/* Editor Sign In Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => {
          pendingAuthCallbackRef.current = null;
          setLoginModalOpen(false);
        }}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
}
