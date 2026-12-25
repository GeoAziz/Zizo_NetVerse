'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  StakeholderWorkflow,
  INITIAL_WORKFLOWS,
} from '@/lib/stakeholderDemoData';

export type StakeholderWorkspaceId =
  | 'home'
  | 'org'
  | 'engagements'
  | 'globe'
  | 'intel'
  | 'comms'
  | 'workflows'
  | 'services'
  | 'procurement'
  | 'commercial'
  | 'insurance'
  | 'knowledge'
  | 'ip'
  | 'risk'
  | 'ecosystem'
  | 'profile'
  | 'interoperability'
  | 'audit';

export interface StakeholderWorkspaceMeta {
  id: StakeholderWorkspaceId;
  group: 'Executive & Context' | 'Operations & Comms' | 'Commercial & Risk' | 'Ecosystem & Governance';
  label: string;
  path: string;
}

export const STAKEHOLDER_WORKSPACES: StakeholderWorkspaceMeta[] = [
  { id: 'home', group: 'Executive & Context', label: 'Executive Home', path: '/stakeholder/home' },
  { id: 'org', group: 'Executive & Context', label: 'Org Context', path: '/stakeholder/org' },
  { id: 'engagements', group: 'Executive & Context', label: 'Engagements', path: '/stakeholder/engagements' },
  { id: 'globe', group: 'Executive & Context', label: 'Global Footprint', path: '/stakeholder/globe' },
  { id: 'intel', group: 'Executive & Context', label: 'Intel Briefs', path: '/stakeholder/intel' },
  { id: 'comms', group: 'Operations & Comms', label: 'Comms & Advisories', path: '/stakeholder/comms' },
  { id: 'workflows', group: 'Operations & Comms', label: 'Approvals & Workflows', path: '/stakeholder/workflows' },
  { id: 'services', group: 'Operations & Comms', label: 'Service SLAs', path: '/stakeholder/services' },
  { id: 'procurement', group: 'Commercial & Risk', label: 'Procurement', path: '/stakeholder/procurement' },
  { id: 'commercial', group: 'Commercial & Risk', label: 'Commercial', path: '/stakeholder/commercial' },
  { id: 'insurance', group: 'Commercial & Risk', label: 'Cyber Insurance', path: '/stakeholder/insurance' },
  { id: 'knowledge', group: 'Commercial & Risk', label: 'Knowledge', path: '/stakeholder/knowledge' },
  { id: 'ip', group: 'Commercial & Risk', label: 'IP & Patents', path: '/stakeholder/ip' },
  { id: 'risk', group: 'Commercial & Risk', label: 'Risk Register', path: '/stakeholder/risk' },
  { id: 'ecosystem', group: 'Ecosystem & Governance', label: 'Ecosystem', path: '/stakeholder/ecosystem' },
  { id: 'profile', group: 'Ecosystem & Governance', label: 'Partner Profile', path: '/stakeholder/profile' },
  { id: 'interoperability', group: 'Ecosystem & Governance', label: 'Interoperability', path: '/stakeholder/interoperability' },
  { id: 'audit', group: 'Ecosystem & Governance', label: 'Audit Log', path: '/stakeholder/audit' },
];

export interface StakeholderEntity {
  type: string;
  id: string;
  label: string;
  data?: Record<string, unknown>;
}

interface StakeholderContextValue {
  activeWorkspace: StakeholderWorkspaceId;
  navigateTo: (ws: StakeholderWorkspaceId) => void;
  selectedEntity: StakeholderEntity | null;
  selectEntity: (entity: StakeholderEntity) => void;
  inspOpen: boolean;
  setInspOpen: (open: boolean) => void;
  workflows: StakeholderWorkflow[];
  approveWorkflow: (id: string) => void;
  toasts: { id: string; message: string }[];
  pushToast: (message: string) => void;
}

const StakeholderContext = createContext<StakeholderContextValue | undefined>(undefined);

export function StakeholderProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [selectedEntity, setSelectedEntity] = useState<StakeholderEntity | null>({
    type: 'engagement',
    id: 'ENG-2026-01',
    label: 'NBO-01 ⇄ FRA-01 Subsea & BGP Resilience',
    data: { severity: 'critical', slaCompliancePct: '98.4%', owner: 'A. Okafor' },
  });
  const [inspOpen, setInspOpen] = useState(true);
  const [workflows, setWorkflows] = useState<StakeholderWorkflow[]>(INITIAL_WORKFLOWS);
  const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

  const activeWorkspace: StakeholderWorkspaceId = React.useMemo(() => {
    const seg = pathname?.split('/').filter(Boolean)[1] as StakeholderWorkspaceId | undefined;
    if (seg && STAKEHOLDER_WORKSPACES.some((w) => w.id === seg)) return seg;
    return 'home';
  }, [pathname]);

  const pushToast = useCallback((message: string) => {
    const id = `st-${Date.now()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const navigateTo = useCallback(
    (ws: StakeholderWorkspaceId) => {
      const target = STAKEHOLDER_WORKSPACES.find((w) => w.id === ws);
      if (target) router.push(target.path);
    },
    [router]
  );

  const selectEntity = useCallback((entity: StakeholderEntity) => {
    setSelectedEntity(entity);
    setInspOpen(true);
  }, []);

  const approveWorkflow = useCallback(
    (id: string) => {
      setWorkflows((prev) => prev.map((w) => (w.id === id ? { ...w, status: 'approved' as const } : w)));
      pushToast(`Approved workflow ${id}`);
    },
    [pushToast]
  );

  return (
    <StakeholderContext.Provider
      value={{
        activeWorkspace,
        navigateTo,
        selectedEntity,
        selectEntity,
        inspOpen,
        setInspOpen,
        workflows,
        approveWorkflow,
        toasts,
        pushToast,
      }}
    >
      {children}
    </StakeholderContext.Provider>
  );
}

export function useStakeholder() {
  const ctx = useContext(StakeholderContext);
  if (!ctx) throw new Error('useStakeholder must be used within StakeholderProvider');
  return ctx;
}
