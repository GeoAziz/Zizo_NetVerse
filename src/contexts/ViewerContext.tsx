'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  ViewerContribution,
  ViewerSubscription,
  INITIAL_CONTRIBUTIONS,
  INITIAL_SUBSCRIPTIONS,
} from '@/lib/viewerDemoData';

export type ViewerWorkspaceId =
  | 'home'
  | 'explore'
  | 'globe'
  | 'incidents'
  | 'knowledge'
  | 'reports'
  | 'awareness'
  | 'graph'
  | 'workspace'
  | 'contributions'
  | 'subscriptions';

export interface ViewerWorkspaceMeta {
  id: ViewerWorkspaceId;
  group: 'Overview' | 'Intelligence & Assets' | 'Personal';
  label: string;
  path: string;
}

export const VIEWER_WORKSPACES: ViewerWorkspaceMeta[] = [
  { id: 'home', group: 'Overview', label: 'Home', path: '/viewer/home' },
  { id: 'explore', group: 'Overview', label: 'Explore Catalog', path: '/viewer/explore' },
  { id: 'globe', group: 'Overview', label: 'Globe Explorer', path: '/viewer/globe' },
  { id: 'incidents', group: 'Intelligence & Assets', label: 'Incidents', path: '/viewer/incidents' },
  { id: 'knowledge', group: 'Intelligence & Assets', label: 'Knowledge Base', path: '/viewer/knowledge' },
  { id: 'reports', group: 'Intelligence & Assets', label: 'Reports', path: '/viewer/reports' },
  { id: 'awareness', group: 'Intelligence & Assets', label: 'Awareness & SLAs', path: '/viewer/awareness' },
  { id: 'graph', group: 'Intelligence & Assets', label: 'Knowledge Graph', path: '/viewer/graph' },
  { id: 'workspace', group: 'Personal', label: 'My Workspace', path: '/viewer/workspace' },
  { id: 'contributions', group: 'Personal', label: 'Contributions', path: '/viewer/contributions' },
  { id: 'subscriptions', group: 'Personal', label: 'Subscriptions', path: '/viewer/subscriptions' },
];

export interface ViewerEntity {
  type: 'site' | 'service' | 'incident' | 'article' | 'report';
  id: string;
  label: string;
  data?: Record<string, unknown>;
}

interface ViewerContextValue {
  activeWorkspace: ViewerWorkspaceId;
  navigateTo: (ws: ViewerWorkspaceId) => void;
  selectedEntity: ViewerEntity | null;
  selectEntity: (entity: ViewerEntity) => void;
  inspOpen: boolean;
  setInspOpen: (open: boolean) => void;
  bookmarks: string[];
  toggleBookmark: (id: string) => void;
  contributions: ViewerContribution[];
  addContribution: (title: string, targetId: string, note: string) => void;
  subscriptions: ViewerSubscription[];
  toggleSubscription: (id: string) => void;
  toasts: { id: string; message: string }[];
  pushToast: (message: string) => void;
}

const ViewerContext = createContext<ViewerContextValue | undefined>(undefined);

export function ViewerProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [selectedEntity, setSelectedEntity] = useState<ViewerEntity | null>({
    type: 'incident',
    id: 'INC-2026-4091',
    label: 'NBO-01 ⇄ FRA-01 BGP Peering Instability',
    data: { severity: 'critical', status: 'investigating', region: 'AF-EAST / EU-CENTRAL' },
  });
  const [inspOpen, setInspOpen] = useState(true);
  const [bookmarks, setBookmarks] = useState<string[]>(['INC-2026-4091', 'KB-104', 'REP-2026-11']);
  const [contributions, setContributions] = useState<ViewerContribution[]>(INITIAL_CONTRIBUTIONS);
  const [subscriptions, setSubscriptions] = useState<ViewerSubscription[]>(INITIAL_SUBSCRIPTIONS);
  const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

  const activeWorkspace: ViewerWorkspaceId = React.useMemo(() => {
    const seg = pathname?.split('/').filter(Boolean)[1] as ViewerWorkspaceId | undefined;
    if (seg && VIEWER_WORKSPACES.some((w) => w.id === seg)) return seg;
    return 'home';
  }, [pathname]);

  const pushToast = useCallback((message: string) => {
    const id = `vt-${Date.now()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const navigateTo = useCallback(
    (ws: ViewerWorkspaceId) => {
      const target = VIEWER_WORKSPACES.find((w) => w.id === ws);
      if (target) router.push(target.path);
    },
    [router]
  );

  const selectEntity = useCallback((entity: ViewerEntity) => {
    setSelectedEntity(entity);
    setInspOpen(true);
  }, []);

  const toggleBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => {
        const exists = prev.includes(id);
        pushToast(exists ? `Removed ${id} from bookmarks` : `Bookmarked ${id}`);
        return exists ? prev.filter((x) => x !== id) : [...prev, id];
      });
    },
    [pushToast]
  );

  const addContribution = useCallback(
    (title: string, targetId: string, note: string) => {
      const item: ViewerContribution = {
        id: `CON-0${contributions.length + 2}`,
        title,
        targetId,
        author: 'Internal Viewer',
        createdAt: 'just now',
        status: 'pending',
        note,
      };
      setContributions((prev) => [item, ...prev]);
      pushToast(`Submitted contribution ${item.id}`);
    },
    [contributions.length, pushToast]
  );

  const toggleSubscription = useCallback(
    (id: string) => {
      setSubscriptions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
      );
      pushToast('Updated subscription preference');
    },
    [pushToast]
  );

  return (
    <ViewerContext.Provider
      value={{
        activeWorkspace,
        navigateTo,
        selectedEntity,
        selectEntity,
        inspOpen,
        setInspOpen,
        bookmarks,
        toggleBookmark,
        contributions,
        addContribution,
        subscriptions,
        toggleSubscription,
        toasts,
        pushToast,
      }}
    >
      {children}
    </ViewerContext.Provider>
  );
}

export function useViewer() {
  const ctx = useContext(ViewerContext);
  if (!ctx) throw new Error('useViewer must be used within ViewerProvider');
  return ctx;
}
