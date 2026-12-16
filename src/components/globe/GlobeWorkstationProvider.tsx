'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export type WorkstationMode = 'threat' | 'netops' | 'incident';

export interface PanelPrefs {
  leftOpen: boolean;
  rightOpen: boolean;
  bottomOpen: boolean;
  leftWidth: number;
  rightWidth: number;
}

interface WorkstationContextValue {
  mode: WorkstationMode;
  setMode: (mode: WorkstationMode) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  severityFilter: string;
  setSeverityFilter: (sev: string) => void;
  panels: PanelPrefs;
  togglePanel: (panel: 'leftOpen' | 'rightOpen' | 'bottomOpen') => void;
  focusMode: boolean;
  toggleFocusMode: () => void;
}

const DEFAULT_PANELS: PanelPrefs = {
  leftOpen: true,
  rightOpen: true,
  bottomOpen: false,
  leftWidth: 316,
  rightWidth: 356,
};

const STORAGE_KEY = 'zn_globe_ui_v1';
const WorkstationContext = createContext<WorkstationContextValue | null>(null);

export function GlobeWorkstationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Precedence: URL Query Params > Session > LocalStorage > Defaults
  const urlMode = searchParams.get('mode') as WorkstationMode | null;
  const [mode, setModeState] = useState<WorkstationMode>(
    urlMode && ['threat', 'netops', 'incident'].includes(urlMode) ? urlMode : 'threat'
  );
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('incidentId'));
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [panels, setPanels] = useState<PanelPrefs>(DEFAULT_PANELS);
  const [focusMode, setFocusMode] = useState(false);
  const [preFocusPanels, setPreFocusPanels] = useState<PanelPrefs | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setPanels({ ...DEFAULT_PANELS, ...JSON.parse(saved) });
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistPanels = useCallback((next: PanelPrefs) => {
    setPanels(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const setMode = useCallback(
    (nextMode: WorkstationMode) => {
      setModeState(nextMode);
      setSelectedId(null);
      const params = new URLSearchParams(searchParams.toString());
      params.set('mode', nextMode);
      router.replace(`/threat-map?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const togglePanel = useCallback(
    (key: 'leftOpen' | 'rightOpen' | 'bottomOpen') => {
      persistPanels({ ...panels, [key]: !panels[key] });
    },
    [panels, persistPanels]
  );

  const toggleFocusMode = useCallback(() => {
    if (!focusMode) {
      setPreFocusPanels(panels);
      setPanels({ ...panels, leftOpen: false, rightOpen: false, bottomOpen: false });
      setFocusMode(true);
    } else {
      setPanels(preFocusPanels ?? DEFAULT_PANELS);
      setFocusMode(false);
    }
  }, [focusMode, panels, preFocusPanels]);

  return (
    <WorkstationContext.Provider
      value={{
        mode,
        setMode,
        selectedId,
        setSelectedId,
        severityFilter,
        setSeverityFilter,
        panels,
        togglePanel,
        focusMode,
        toggleFocusMode,
      }}
    >
      {children}
    </WorkstationContext.Provider>
  );
}

export function useGlobeWorkstation() {
  const ctx = useContext(WorkstationContext);
  if (!ctx) throw new Error('useGlobeWorkstation must be used within GlobeWorkstationProvider');
  return ctx;
}
