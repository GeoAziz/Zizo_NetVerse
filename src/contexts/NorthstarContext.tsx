'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export type NorthstarWorkspaceId =
  | 'command'
  | 'globe'
  | 'topology'
  | 'infrastructure'
  | 'sensors'
  | 'telemetry'
  | 'incidents'
  | 'config'
  | 'audit';

export interface WorkspaceMeta {
  id: NorthstarWorkspaceId;
  key: string;
  group: 'Operations' | 'Assets & Visibility' | 'Response & Control';
  label: string;
  description: string;
  path: string;
}

export const NORTHSTAR_WORKSPACES: WorkspaceMeta[] = [
  { id: 'command', key: 'c', group: 'Operations', label: 'Command Centre', description: 'Unified operational overview across network health, incidents, managed assets, and recent changes.', path: '/admin/command' },
  { id: 'globe', key: 'g', group: 'Operations', label: 'Global Network', description: 'Explore regional sites and inter-site connectivity on an interactive network map.', path: '/admin/globe' },
  { id: 'topology', key: 't', group: 'Operations', label: 'Topology', description: 'Trace device relationships and inspect the health of connected network links.', path: '/admin/topology' },
  { id: 'infrastructure', key: 'i', group: 'Assets & Visibility', label: 'Infrastructure', description: 'Review managed devices, platform details, link capacity, and operational health.', path: '/admin/infrastructure' },
  { id: 'sensors', key: 's', group: 'Assets & Visibility', label: 'Sensors & Agents', description: 'Monitor collection health, heartbeat freshness, and sensor resource utilization.', path: '/admin/sensors' },
  { id: 'telemetry', key: 'o', group: 'Assets & Visibility', label: 'Telemetry & Obs', description: 'Review performance trends, observations, and detected anomalies.', path: '/admin/telemetry' },
  { id: 'incidents', key: 'n', group: 'Response & Control', label: 'Incidents & Ops', description: 'Coordinate shared incident response and review affected entities and event history.', path: '/admin/incidents' },
  { id: 'config', key: 'f', group: 'Response & Control', label: 'Config & Governance', description: 'Review policy baselines, configuration drift, approvals, and audit traceability.', path: '/admin/config' },
  { id: 'audit', key: 'a', group: 'Response & Control', label: 'Activity & Audit', description: 'Traceable operational history across devices, sensors, incidents, and administration.', path: '/admin/audit' },
];

export type InspectorEntityType =
  | 'site'
  | 'device'
  | 'link'
  | 'sensor'
  | 'observation'
  | 'incident'
  | 'config'
  | 'audit';

export interface SelectedEntity {
  type: InspectorEntityType;
  id: string;
  label?: string;
  data?: Record<string, unknown>;
}

export type DensityMode = 'comfortable' | 'compact';

interface NorthstarContextValue {
  activeWorkspace: NorthstarWorkspaceId;
  navigateToWorkspace: (ws: NorthstarWorkspaceId) => void;
  focusSiteId: string;
  setFocusSiteId: (siteId: string) => void;
  selectedEntity: SelectedEntity | null;
  inspHistory: SelectedEntity[];
  selectEntity: (entity: SelectedEntity) => void;
  goBackInspector: () => void;
  inspOpen: boolean;
  setInspOpen: (open: boolean) => void;
  inspExpanded: boolean;
  setInspExpanded: (expanded: boolean) => void;
  navCollapsed: boolean;
  setNavCollapsed: (collapsed: boolean) => void;
  density: DensityMode;
  toggleDensity: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  notifOpen: boolean;
  setNotifOpen: (open: boolean) => void;
}

const NorthstarContext = createContext<NorthstarContextValue | undefined>(undefined);

export function NorthstarProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [focusSiteId, setFocusSiteId] = useState<string>('all');
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity | null>({
    type: 'site',
    id: 'site-nbo',
    label: 'Nairobi Regional Hub (NBO-01)',
    data: { code: 'NBO-01', region: 'Africa East', status: 'degraded', loss: '4.8%' },
  });
  const [inspHistory, setInspHistory] = useState<SelectedEntity[]>([]);
  const [inspOpen, setInspOpen] = useState<boolean>(true);
  const [inspExpanded, setInspExpanded] = useState<boolean>(false);
  const [navCollapsed, setNavCollapsed] = useState<boolean>(false);
  const [density, setDensity] = useState<DensityMode>('comfortable');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [aiOpen, setAiOpen] = useState<boolean>(false);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);

  const pendingGoRef = useRef<number | null>(null);

  const activeWorkspace: NorthstarWorkspaceId = React.useMemo(() => {
    const seg = pathname?.split('/').filter(Boolean)[1] as NorthstarWorkspaceId | undefined;
    if (seg && NORTHSTAR_WORKSPACES.some((w) => w.id === seg)) {
      return seg;
    }
    return 'command';
  }, [pathname]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('nv_density') as DensityMode | null;
      if (saved === 'compact' || saved === 'comfortable') {
        setDensity(saved);
        document.documentElement.dataset.density = saved;
      }
    } catch {
      // Ignore storage errors in SSR/restricted contexts
    }
  }, []);

  const toggleDensity = useCallback(() => {
    setDensity((prev) => {
      const next: DensityMode = prev === 'comfortable' ? 'compact' : 'comfortable';
      try {
        localStorage.setItem('nv_density', next);
        document.documentElement.dataset.density = next;
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const navigateToWorkspace = useCallback(
    (ws: NorthstarWorkspaceId) => {
      const target = NORTHSTAR_WORKSPACES.find((w) => w.id === ws);
      if (target) {
        router.push(target.path);
      }
    },
    [router]
  );

  const selectEntity = useCallback((entity: SelectedEntity) => {
    setSelectedEntity((prev) => {
      if (prev && (prev.id !== entity.id || prev.type !== entity.type)) {
        setInspHistory((hist) => [...hist.slice(-14), prev]);
      }
      return entity;
    });
    if (entity.type === 'site') {
      setFocusSiteId(entity.id);
    }
    setInspOpen(true);
  }, []);

  const goBackInspector = useCallback(() => {
    setInspHistory((hist) => {
      if (hist.length === 0) return hist;
      const prev = hist[hist.length - 1];
      setSelectedEntity(prev);
      return hist.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement)?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        setSearchOpen(false);
        setAiOpen(false);
        setNotifOpen(false);
        return;
      }

      if (isInput) return;

      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === '[') {
        e.preventDefault();
        setNavCollapsed((v) => !v);
        return;
      }
      if (e.key === ']') {
        e.preventDefault();
        setInspOpen((v) => !v);
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'g' && pendingGoRef.current === null) {
        pendingGoRef.current = window.setTimeout(() => {
          pendingGoRef.current = null;
        }, 900);
        return;
      }

      if (pendingGoRef.current !== null) {
        window.clearTimeout(pendingGoRef.current);
        pendingGoRef.current = null;
        const match = NORTHSTAR_WORKSPACES.find((w) => w.key === lower);
        if (match) {
          e.preventDefault();
          navigateToWorkspace(match.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigateToWorkspace]);

  return (
    <NorthstarContext.Provider
      value={{
        activeWorkspace,
        navigateToWorkspace,
        focusSiteId,
        setFocusSiteId,
        selectedEntity,
        inspHistory,
        selectEntity,
        goBackInspector,
        inspOpen,
        setInspOpen,
        inspExpanded,
        setInspExpanded,
        navCollapsed,
        setNavCollapsed,
        density,
        toggleDensity,
        searchOpen,
        setSearchOpen,
        aiOpen,
        setAiOpen,
        notifOpen,
        setNotifOpen,
      }}
    >
      {children}
    </NorthstarContext.Provider>
  );
}

export function useNorthstar() {
  const ctx = useContext(NorthstarContext);
  if (!ctx) {
    throw new Error('useNorthstar must be used within a NorthstarProvider');
  }
  return ctx;
}
