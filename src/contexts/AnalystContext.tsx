'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  AnalystSignal,
  AnalystInvestigation,
  AnalystEvidence,
  AnalystFinding,
  AnalystReport,
  SeverityLevel,
  INITIAL_SIGNALS,
  INITIAL_INVESTIGATIONS,
  INITIAL_EVIDENCE,
  INITIAL_FINDINGS,
  INITIAL_REPORTS,
} from '@/lib/analystDemoData';

export type AnalystWorkspaceId =
  | 'intelligence-centre'
  | 'signal-explorer'
  | 'network-analysis'
  | 'correlation-studio'
  | 'investigations'
  | 'investigation-workspace'
  | 'evidence'
  | 'historical'
  | 'reports'
  | 'global-network'
  | 'topology'
  | 'incidents'
  | 'audit';

export interface AnalystWorkspaceMeta {
  id: AnalystWorkspaceId;
  key: string;
  group: 'Intelligence' | 'Investigations' | 'Evidence & Knowledge' | 'Shared Operational Context';
  label: string;
  path: string;
}

export const ANALYST_WORKSPACES: AnalystWorkspaceMeta[] = [
  { id: 'intelligence-centre', key: 'i', group: 'Intelligence', label: 'Intelligence Centre', path: '/analyst/intelligence-centre' },
  { id: 'signal-explorer', key: 's', group: 'Intelligence', label: 'Signal Explorer', path: '/analyst/signal-explorer' },
  { id: 'network-analysis', key: 'n', group: 'Intelligence', label: 'Network Analysis', path: '/analyst/network-analysis' },
  { id: 'correlation-studio', key: 'c', group: 'Intelligence', label: 'Correlation Studio', path: '/analyst/correlation-studio' },
  { id: 'investigations', key: 'p', group: 'Investigations', label: 'Investigations', path: '/analyst/investigations' },
  { id: 'investigation-workspace', key: 'w', group: 'Investigations', label: 'Investigation Workspace', path: '/analyst/investigation-workspace' },
  { id: 'evidence', key: 'e', group: 'Evidence & Knowledge', label: 'Evidence & Findings', path: '/analyst/evidence' },
  { id: 'historical', key: 'h', group: 'Evidence & Knowledge', label: 'Historical Intelligence', path: '/analyst/historical' },
  { id: 'reports', key: 'r', group: 'Evidence & Knowledge', label: 'Reports & Products', path: '/analyst/reports' },
  { id: 'global-network', key: 'g', group: 'Shared Operational Context', label: 'Global Network', path: '/analyst/global-network' },
  { id: 'topology', key: 't', group: 'Shared Operational Context', label: 'Topology & Context', path: '/analyst/topology' },
  { id: 'incidents', key: 'x', group: 'Shared Operational Context', label: 'Incidents & Collab', path: '/analyst/incidents' },
  { id: 'audit', key: 'a', group: 'Shared Operational Context', label: 'Activity & Audit', path: '/analyst/audit' },
];

export interface AnalystEntity {
  type: 'signal' | 'investigation' | 'evidence' | 'finding' | 'site' | 'device' | 'incident' | 'report';
  id: string;
  label?: string;
  data?: Record<string, unknown>;
}

export interface AnalystToast {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface AnalystContextValue {
  activeWorkspace: AnalystWorkspaceId;
  navigateToWorkspace: (ws: AnalystWorkspaceId) => void;
  activeInvId: string | null;
  setActiveInvId: (id: string | null) => void;
  focusSiteId: string;
  setFocusSiteId: (siteId: string) => void;
  selectedEntity: AnalystEntity | null;
  pinnedEntity: AnalystEntity | null;
  selectEntity: (entity: AnalystEntity) => void;
  pinEntity: (entity: AnalystEntity | null) => void;
  inspOpen: boolean;
  setInspOpen: (open: boolean) => void;
  inspExpanded: boolean;
  setInspExpanded: (expanded: boolean) => void;
  navCollapsed: boolean;
  setNavCollapsed: (collapsed: boolean) => void;
  density: 'comfortable' | 'compact';
  toggleDensity: () => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  // Stateful data & mutations
  signals: AnalystSignal[];
  investigations: AnalystInvestigation[];
  evidence: AnalystEvidence[];
  findings: AnalystFinding[];
  reports: AnalystReport[];
  toasts: AnalystToast[];
  pushToast: (message: string, onUndo?: () => void, undoLabel?: string) => void;
  dismissToast: (id: string) => void;
  acknowledgeSignals: (ids: string[]) => void;
  escalateSignals: (ids: string[]) => void;
  linkSignalsToInvestigation: (ids: string[], invId: string) => void;
  toggleInvestigationTask: (invId: string, taskId: string) => void;
  updateInvestigationNotes: (invId: string, notes: string) => void;
  verifyEvidenceHash: (evId: string) => void;
  createInvestigation: (title: string, priority: SeverityLevel, hypothesis: string) => void;
}

const AnalystContext = createContext<AnalystContextValue | undefined>(undefined);

export function AnalystProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [activeInvId, setActiveInvId] = useState<string | null>('INV-2026-041');
  const [focusSiteId, setFocusSiteId] = useState<string>('all');
  const [selectedEntity, setSelectedEntity] = useState<AnalystEntity | null>({
    type: 'signal',
    id: 'SIG-901',
    label: 'BGP Flap Burst · FRA-01 ⇄ NBO-01',
    data: { severity: 'critical', site: 'site-nbo', confidence: '0.94' },
  });
  const [pinnedEntity, setPinnedEntity] = useState<AnalystEntity | null>(null);
  const [inspOpen, setInspOpen] = useState<boolean>(true);
  const [inspExpanded, setInspExpanded] = useState<boolean>(false);
  const [navCollapsed, setNavCollapsed] = useState<boolean>(false);
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [aiOpen, setAiOpen] = useState<boolean>(false);

  const [signals, setSignals] = useState<AnalystSignal[]>(INITIAL_SIGNALS);
  const [investigations, setInvestigations] = useState<AnalystInvestigation[]>(INITIAL_INVESTIGATIONS);
  const [evidence, setEvidence] = useState<AnalystEvidence[]>(INITIAL_EVIDENCE);
  const [findings] = useState<AnalystFinding[]>(INITIAL_FINDINGS);
  const [reports] = useState<AnalystReport[]>(INITIAL_REPORTS);
  const [toasts, setToasts] = useState<AnalystToast[]>([]);

  const pendingGoRef = useRef<number | null>(null);

  const activeWorkspace: AnalystWorkspaceId = React.useMemo(() => {
    const seg = pathname?.split('/').filter(Boolean)[1] as AnalystWorkspaceId | undefined;
    if (seg && ANALYST_WORKSPACES.some((w) => w.id === seg)) return seg;
    return 'intelligence-centre';
  }, [pathname]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message: string, onUndo?: () => void, undoLabel = 'Undo') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, onUndo, undoLabel }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const toggleDensity = useCallback(() => {
    setDensity((prev) => {
      const next = prev === 'comfortable' ? 'compact' : 'comfortable';
      try {
        document.documentElement.dataset.density = next;
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const navigateToWorkspace = useCallback(
    (ws: AnalystWorkspaceId) => {
      const target = ANALYST_WORKSPACES.find((w) => w.id === ws);
      if (target) router.push(target.path);
    },
    [router]
  );

  const selectEntity = useCallback((entity: AnalystEntity) => {
    setSelectedEntity(entity);
    setInspOpen(true);
  }, []);

  const pinEntity = useCallback((entity: AnalystEntity | null) => {
    setPinnedEntity(entity);
    if (entity) setInspOpen(true);
  }, []);

  const acknowledgeSignals = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setSignals((prev) => {
        const snapshot = prev;
        const next = prev.map((s) => (ids.includes(s.id) ? { ...s, status: 'acknowledged' as const } : s));
        pushToast(`${ids.length} signal${ids.length > 1 ? 's' : ''} acknowledged`, () => setSignals(snapshot));
        return next;
      });
    },
    [pushToast]
  );

  const escalateSignals = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setSignals((prev) => {
        const snapshot = prev;
        const next = prev.map((s) => (ids.includes(s.id) ? { ...s, status: 'escalated' as const } : s));
        pushToast(`${ids.length} signal${ids.length > 1 ? 's' : ''} escalated`, () => setSignals(snapshot));
        return next;
      });
    },
    [pushToast]
  );

  const linkSignalsToInvestigation = useCallback(
    (ids: string[], invId: string) => {
      if (ids.length === 0) return;
      setSignals((prev) => prev.map((s) => (ids.includes(s.id) ? { ...s, investigationId: invId, status: 'investigating' as const } : s)));
      setInvestigations((prev) =>
        prev.map((inv) =>
          inv.id === invId
            ? { ...inv, signalIds: Array.from(new Set([...inv.signalIds, ...ids])), updatedAt: 'just now' }
            : inv
        )
      );
      pushToast(`Linked ${ids.length} signal${ids.length > 1 ? 's' : ''} to ${invId}`);
    },
    [pushToast]
  );

  const toggleInvestigationTask = useCallback((invId: string, taskId: string) => {
    setInvestigations((prev) =>
      prev.map((inv) =>
        inv.id === invId
          ? {
              ...inv,
              tasks: inv.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
              updatedAt: 'just now',
            }
          : inv
      )
    );
  }, []);

  const updateInvestigationNotes = useCallback((invId: string, notes: string) => {
    setInvestigations((prev) =>
      prev.map((inv) => (inv.id === invId ? { ...inv, notes, updatedAt: 'just now' } : inv))
    );
  }, []);

  const verifyEvidenceHash = useCallback(
    (evId: string) => {
      setEvidence((prev) => prev.map((e) => (e.id === evId ? { ...e, verified: true } : e)));
      pushToast(`SHA-256 integrity verified for ${evId}`);
    },
    [pushToast]
  );

  const createInvestigation = useCallback(
    (title: string, priority: SeverityLevel, hypothesis: string) => {
      const id = `INV-2026-0${42 + investigations.length}`;
      const newInv: AnalystInvestigation = {
        id,
        title,
        status: 'active',
        priority,
        lead: 'A. Vance',
        createdAt: new Date().toISOString(),
        updatedAt: 'just now',
        sites: ['site-nbo'],
        signalIds: [],
        evidenceIds: [],
        hypothesis,
        notes: '',
        tasks: [{ id: `t-${Date.now()}`, title: 'Initial triage & evidence collection', done: false, assignee: 'A. Vance' }],
        timeline: [{ id: `tl-${Date.now()}`, time: 'now', text: `Investigation ${id} opened`, kind: 'action' }],
      };
      setInvestigations((prev) => [newInv, ...prev]);
      setActiveInvId(id);
      pushToast(`Created investigation ${id}`);
    },
    [investigations.length, pushToast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      if (e.key === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        pendingGoRef.current = Date.now();
        return;
      }

      if (pendingGoRef.current && Date.now() - pendingGoRef.current < 1200) {
        const ws = ANALYST_WORKSPACES.find((w) => w.key === e.key.toLowerCase());
        if (ws) {
          e.preventDefault();
          navigateToWorkspace(ws.id);
        }
        pendingGoRef.current = null;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigateToWorkspace]);

  return (
    <AnalystContext.Provider
      value={{
        activeWorkspace,
        navigateToWorkspace,
        activeInvId,
        setActiveInvId,
        focusSiteId,
        setFocusSiteId,
        selectedEntity,
        pinnedEntity,
        selectEntity,
        pinEntity,
        inspOpen,
        setInspOpen,
        inspExpanded,
        setInspExpanded,
        navCollapsed,
        setNavCollapsed,
        density,
        toggleDensity,
        aiOpen,
        setAiOpen,
        signals,
        investigations,
        evidence,
        findings,
        reports,
        toasts,
        pushToast,
        dismissToast,
        acknowledgeSignals,
        escalateSignals,
        linkSignalsToInvestigation,
        toggleInvestigationTask,
        updateInvestigationNotes,
        verifyEvidenceHash,
        createInvestigation,
      }}
    >
      {children}
    </AnalystContext.Provider>
  );
}

export function useAnalyst() {
  const ctx = useContext(AnalystContext);
  if (!ctx) throw new Error('useAnalyst must be used within AnalystProvider');
  return ctx;
}
