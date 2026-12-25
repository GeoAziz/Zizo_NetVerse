'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export type GuestWorkspaceId =
  | 'explore'
  | 'communities'
  | 'intelligence'
  | 'opportunities'
  | 'developers'
  | 'trust'
  | 'participate';

export interface GuestWorkspaceMeta {
  id: GuestWorkspaceId;
  label: string;
  path: string;
}

export const GUEST_WORKSPACES: GuestWorkspaceMeta[] = [
  { id: 'explore', label: 'Explore Globe', path: '/guest/explore' },
  { id: 'communities', label: 'Communities', path: '/guest/communities' },
  { id: 'intelligence', label: 'Open Intelligence', path: '/guest/intelligence' },
  { id: 'opportunities', label: 'Opportunities', path: '/guest/opportunities' },
  { id: 'developers', label: 'Developers & APIs', path: '/guest/developers' },
  { id: 'trust', label: 'Trust & Privacy', path: '/guest/trust' },
  { id: 'participate', label: 'Participate', path: '/guest/participate' },
];

export interface GuestEntity {
  type: string;
  id: string;
  label: string;
  data?: Record<string, unknown>;
}

interface GuestContextValue {
  activeWorkspace: GuestWorkspaceId;
  navigateTo: (ws: GuestWorkspaceId) => void;
  selectedEntity: GuestEntity | null;
  selectEntity: (entity: GuestEntity) => void;
  inspOpen: boolean;
  setInspOpen: (open: boolean) => void;
  followedTopics: string[];
  toggleTopic: (id: string) => void;
  unsubscribeAll: () => void;
  clearGuestData: () => void;
  toasts: { id: string; message: string }[];
  pushToast: (message: string) => void;
}

const GuestContext = createContext<GuestContextValue | undefined>(undefined);

export function GuestProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [selectedEntity, setSelectedEntity] = useState<GuestEntity | null>({
    type: 'region',
    id: 'AF-EAST',
    label: 'Africa East · NBO-01',
    data: { health: 'Degraded', pops: 1 },
  });
  const [inspOpen, setInspOpen] = useState(true);
  const [followedTopics, setFollowedTopics] = useState<string[]>(['top-bgp', 'top-grants']);
  const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

  const activeWorkspace: GuestWorkspaceId = React.useMemo(() => {
    const seg = pathname?.split('/').filter(Boolean)[1] as GuestWorkspaceId | undefined;
    if (seg && GUEST_WORKSPACES.some((w) => w.id === seg)) return seg;
    return 'explore';
  }, [pathname]);

  const pushToast = useCallback((message: string) => {
    const id = `gt-${Date.now()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const navigateTo = useCallback(
    (ws: GuestWorkspaceId) => {
      const target = GUEST_WORKSPACES.find((w) => w.id === ws);
      if (target) router.push(target.path);
    },
    [router]
  );

  const selectEntity = useCallback((entity: GuestEntity) => {
    setSelectedEntity(entity);
    setInspOpen(true);
  }, []);

  const toggleTopic = useCallback(
    (id: string) => {
      setFollowedTopics((prev) => {
        const exists = prev.includes(id);
        pushToast(exists ? 'Unsubscribed from topic' : 'Subscribed to topic');
        return exists ? prev.filter((x) => x !== id) : [...prev, id];
      });
    },
    [pushToast]
  );

  const unsubscribeAll = useCallback(() => {
    setFollowedTopics([]);
    pushToast('Unsubscribed from all topics');
  }, [pushToast]);

  const clearGuestData = useCallback(() => {
    setFollowedTopics([]);
    pushToast('All local guest session data cleared');
  }, [pushToast]);

  return (
    <GuestContext.Provider
      value={{
        activeWorkspace,
        navigateTo,
        selectedEntity,
        selectEntity,
        inspOpen,
        setInspOpen,
        followedTopics,
        toggleTopic,
        unsubscribeAll,
        clearGuestData,
        toasts,
        pushToast,
      }}
    >
      {children}
    </GuestContext.Provider>
  );
}

export function useGuest() {
  const ctx = useContext(GuestContext);
  if (!ctx) throw new Error('useGuest must be used within GuestProvider');
  return ctx;
}
