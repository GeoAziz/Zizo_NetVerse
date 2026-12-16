'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';
export type DensityMode = 'comfortable' | 'compact';

interface ViewerPreferences {
  theme: ThemeMode;
  density: DensityMode;
  highContrast: boolean;
  reducedMotion: boolean;
  strongFocus: boolean;
  isReducedMotion: boolean;
  setTheme: (t: ThemeMode) => void;
  setDensity: (d: DensityMode) => void;
  setHighContrast: (v: boolean) => void;
  setReducedMotion: (v: boolean) => void;
  setStrongFocus: (v: boolean) => void;
}

const STORAGE_KEY = 'znv_viewer_prefs_v1';
const ViewerPreferencesContext = createContext<ViewerPreferences | null>(null);

export function ViewerPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [density, setDensity] = useState<DensityMode>('comfortable');
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [strongFocus, setStrongFocus] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.theme === 'dark' || parsed.theme === 'light') setTheme(parsed.theme);
        if (parsed.density === 'comfortable' || parsed.density === 'compact') setDensity(parsed.density);
        if (typeof parsed.highContrast === 'boolean') setHighContrast(parsed.highContrast);
        if (typeof parsed.reducedMotion === 'boolean') setReducedMotion(parsed.reducedMotion);
        if (typeof parsed.strongFocus === 'boolean') setStrongFocus(parsed.strongFocus);
      }
    } catch {
      // ignore storage errors
    }
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setOsReducedMotion(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
      mq.addEventListener?.('change', onChange);
      setHydrated(true);
      return () => mq.removeEventListener?.('change', onChange);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-density', density);
    root.setAttribute('data-high-contrast', String(highContrast));
    root.setAttribute('data-reduced-motion', String(reducedMotion));
    root.setAttribute('data-strong-focus', String(strongFocus));
    if (hydrated) {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ theme, density, highContrast, reducedMotion, strongFocus })
        );
      } catch {
        // ignore storage errors
      }
    }
  }, [theme, density, highContrast, reducedMotion, strongFocus, hydrated]);

  return (
    <ViewerPreferencesContext.Provider
      value={{
        theme,
        density,
        highContrast,
        reducedMotion,
        strongFocus,
        isReducedMotion: reducedMotion || osReducedMotion,
        setTheme,
        setDensity,
        setHighContrast,
        setReducedMotion,
        setStrongFocus,
      }}
    >
      {children}
    </ViewerPreferencesContext.Provider>
  );
}

export function useViewerPreferences() {
  const ctx = useContext(ViewerPreferencesContext);
  if (!ctx) {
    throw new Error('useViewerPreferences must be used within ViewerPreferencesProvider');
  }
  return ctx;
}
