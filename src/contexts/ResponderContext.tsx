'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  ResponderIncident,
  ResponderPlaybook,
  INITIAL_RESPONDER_INCIDENTS,
  INITIAL_PLAYBOOKS,
} from '@/lib/responderDemoData';

export type ResponderWorkspaceId =
  | 'command'
  | 'portfolio'
  | 'intake'
  | 'globe'
  | 'incident'
  | 'coordination'
  | 'playbooks'
  | 'handovers'
  | 'investigation'
  | 'evidence'
  | 'timeline'
  | 'comms'
  | 'external'
  | 'recovery'
  | 'closure'
  | 'pir'
  | 'reports'
  | 'analytics'
  | 'audit';

export interface ResponderWorkspaceMeta {
  id: ResponderWorkspaceId;
  group: 'Command & Triage' | 'Response & Coordination' | 'Forensics & Comms' | 'Recovery & Learning';
  label: string;
  path: string;
}

export const RESPONDER_WORKSPACES: ResponderWorkspaceMeta[] = [
  { id: 'command', group: 'Command & Triage', label: 'Command Centre', path: '/responder/command' },
  { id: 'portfolio', group: 'Command & Triage', label: 'Incident Portfolio', path: '/responder/portfolio' },
  { id: 'intake', group: 'Command & Triage', label: 'Declare / Intake', path: '/responder/intake' },
  { id: 'globe', group: 'Command & Triage', label: 'Global Impact', path: '/responder/globe' },
  { id: 'incident', group: 'Response & Coordination', label: 'Active Incident', path: '/responder/incident' },
  { id: 'coordination', group: 'Response & Coordination', label: 'War Room & Roles', path: '/responder/coordination' },
  { id: 'playbooks', group: 'Response & Coordination', label: 'Playbooks', path: '/responder/playbooks' },
  { id: 'handovers', group: 'Response & Coordination', label: 'Shift Handovers', path: '/responder/handovers' },
  { id: 'investigation', group: 'Forensics & Comms', label: 'Root-Cause Sync', path: '/responder/investigation' },
  { id: 'evidence', group: 'Forensics & Comms', label: 'Evidence Vault', path: '/responder/evidence' },
  { id: 'timeline', group: 'Forensics & Comms', label: 'Incident Timeline', path: '/responder/timeline' },
  { id: 'comms', group: 'Forensics & Comms', label: 'Internal Comms', path: '/responder/comms' },
  { id: 'external', group: 'Forensics & Comms', label: 'External Advisories', path: '/responder/external' },
  { id: 'recovery', group: 'Recovery & Learning', label: 'Service Recovery', path: '/responder/recovery' },
  { id: 'closure', group: 'Recovery & Learning', label: 'Closure Gate', path: '/responder/closure' },
  { id: 'pir', group: 'Recovery & Learning', label: 'Post-Incident (PIR)', path: '/responder/pir' },
  { id: 'reports', group: 'Recovery & Learning', label: 'Incident Reports', path: '/responder/reports' },
  { id: 'analytics', group: 'Recovery & Learning', label: 'MTTR Analytics', path: '/responder/analytics' },
  { id: 'audit', group: 'Recovery & Learning', label: 'Response Audit', path: '/responder/audit' },
];

export interface ResponderEntity {
  type: string;
  id: string;
  label: string;
  data?: Record<string, unknown>;
}

interface ResponderContextValue {
  activeWorkspace: ResponderWorkspaceId;
  navigateTo: (ws: ResponderWorkspaceId) => void;
  majorMode: boolean;
  setMajorMode: (v: boolean) => void;
  incidents: ResponderIncident[];
  activeIncidentId: string;
  setActiveIncidentId: (id: string) => void;
  declareIncident: (title: string, severity: ResponderIncident['severity'], site: string) => void;
  resolveIncident: (id: string) => void;
  playbooks: ResponderPlaybook[];
  togglePlaybookStep: (pbId: string, stepId: string) => void;
  selectedEntity: ResponderEntity | null;
  selectEntity: (entity: ResponderEntity) => void;
  inspOpen: boolean;
  setInspOpen: (open: boolean) => void;
  toasts: { id: string; message: string }[];
  pushToast: (message: string) => void;
}

const ResponderContext = createContext<ResponderContextValue | undefined>(undefined);

export function ResponderProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [majorMode, setMajorMode] = useState(true);
  const [incidents, setIncidents] = useState<ResponderIncident[]>(INITIAL_RESPONDER_INCIDENTS);
  const [activeIncidentId, setActiveIncidentId] = useState('INC-2026-4091');
  const [playbooks, setPlaybooks] = useState<ResponderPlaybook[]>(INITIAL_PLAYBOOKS);
  const [selectedEntity, setSelectedEntity] = useState<ResponderEntity | null>({
    type: 'incident',
    id: 'INC-2026-4091',
    label: 'NBO-01 ⇄ FRA-01 BGP Peering Instability',
    data: { severity: 'critical', commander: 'R. Osei', status: 'mitigating' },
  });
  const [inspOpen, setInspOpen] = useState(true);
  const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

  const activeWorkspace: ResponderWorkspaceId = React.useMemo(() => {
    const seg = pathname?.split('/').filter(Boolean)[1] as ResponderWorkspaceId | undefined;
    if (seg && RESPONDER_WORKSPACES.some((w) => w.id === seg)) return seg;
    return 'command';
  }, [pathname]);

  const pushToast = useCallback((message: string) => {
    const id = `rt-${Date.now()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const navigateTo = useCallback(
    (ws: ResponderWorkspaceId) => {
      const target = RESPONDER_WORKSPACES.find((w) => w.id === ws);
      if (target) router.push(target.path);
    },
    [router]
  );

  const selectEntity = useCallback((entity: ResponderEntity) => {
    setSelectedEntity(entity);
    setInspOpen(true);
  }, []);

  const declareIncident = useCallback(
    (title: string, severity: ResponderIncident['severity'], site: string) => {
      const id = `INC-2026-${4092 + incidents.length}`;
      const item: ResponderIncident = {
        id,
        title,
        severity,
        status: 'triaging',
        commander: 'On-Call Responder',
        site,
        majorMode: severity === 'critical',
        startedAt: 'just now',
        impact: `Declared on ${site}`,
      };
      setIncidents((prev) => [item, ...prev]);
      setActiveIncidentId(id);
      if (severity === 'critical') setMajorMode(true);
      pushToast(`Declared ${id} (${severity.toUpperCase()})`);
    },
    [incidents.length, pushToast]
  );

  const resolveIncident = useCallback(
    (id: string) => {
      setIncidents((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'resolved' as const, majorMode: false } : i)));
      pushToast(`Marked ${id} as resolved`);
    },
    [pushToast]
  );

  const togglePlaybookStep = useCallback(
    (pbId: string, stepId: string) => {
      setPlaybooks((prev) =>
        prev.map((pb) =>
          pb.id === pbId
            ? { ...pb, steps: pb.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) }
            : pb
        )
      );
      pushToast(`Updated playbook ${pbId}`);
    },
    [pushToast]
  );

  return (
    <ResponderContext.Provider
      value={{
        activeWorkspace,
        navigateTo,
        majorMode,
        setMajorMode,
        incidents,
        activeIncidentId,
        setActiveIncidentId,
        declareIncident,
        resolveIncident,
        playbooks,
        togglePlaybookStep,
        selectedEntity,
        selectEntity,
        inspOpen,
        setInspOpen,
        toasts,
        pushToast,
      }}
    >
      {children}
    </ResponderContext.Provider>
  );
}

export function useResponder() {
  const ctx = useContext(ResponderContext);
  if (!ctx) throw new Error('useResponder must be used within ResponderProvider');
  return ctx;
}
