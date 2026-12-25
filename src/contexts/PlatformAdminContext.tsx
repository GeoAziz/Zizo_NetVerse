'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  PlatformTenant,
  JitSession,
  BreakGlassEvent,
  AuditBlock,
  INITIAL_TENANTS,
  INITIAL_JIT,
  INITIAL_BREAK_GLASS,
  INITIAL_FINOPS,
  INITIAL_AUDIT_CHAIN,
} from '@/lib/platformAdminDemoData';

export type PlatformAdminWorkspaceId =
  | 'command'
  | 'observability'
  | 'governance'
  | 'portfolio'
  | 'globe'
  | 'tenants'
  | 'identity'
  | 'workforce'
  | 'support'
  | 'soc'
  | 'crypto'
  | 'trust-safety'
  | 'infrastructure'
  | 'slos'
  | 'config'
  | 'releases'
  | 'resilience'
  | 'data-gov'
  | 'integrations'
  | 'sbom'
  | 'vendors'
  | 'incidents'
  | 'compliance'
  | 'commercial'
  | 'finops'
  | 'journeys';

export interface PlatformAdminWorkspaceMeta {
  id: PlatformAdminWorkspaceId;
  group:
    | 'Command & Intelligence'
    | 'Tenants & Identity'
    | 'Security & Trust'
    | 'Infrastructure & Delivery'
    | 'Data & Ecosystem'
    | 'Governance & Commercial'
    | 'Acceptance & Assurance';
  label: string;
  path: string;
}

export const PLATFORM_ADMIN_WORKSPACES: PlatformAdminWorkspaceMeta[] = [
  { id: 'command', group: 'Command & Intelligence', label: 'Command Centre', path: '/platform-admin/command' },
  { id: 'observability', group: 'Command & Intelligence', label: 'Observability & Topo', path: '/platform-admin/observability' },
  { id: 'governance', group: 'Command & Intelligence', label: 'Exec Governance', path: '/platform-admin/governance' },
  { id: 'portfolio', group: 'Command & Intelligence', label: 'Product Portfolio', path: '/platform-admin/portfolio' },
  { id: 'globe', group: 'Command & Intelligence', label: 'NetVerse Globe', path: '/platform-admin/globe' },
  { id: 'tenants', group: 'Tenants & Identity', label: 'Tenant Lifecycle', path: '/platform-admin/tenants' },
  { id: 'identity', group: 'Tenants & Identity', label: 'Identity, JIT & BG', path: '/platform-admin/identity' },
  { id: 'workforce', group: 'Tenants & Identity', label: 'Workforce & SoD', path: '/platform-admin/workforce' },
  { id: 'support', group: 'Tenants & Identity', label: 'Tenant Support', path: '/platform-admin/support' },
  { id: 'soc', group: 'Security & Trust', label: 'Security Ops (SOC)', path: '/platform-admin/soc' },
  { id: 'crypto', group: 'Security & Trust', label: 'Crypto & HSM Keys', path: '/platform-admin/crypto' },
  { id: 'trust-safety', group: 'Security & Trust', label: 'Trust & Safety', path: '/platform-admin/trust-safety' },
  { id: 'infrastructure', group: 'Infrastructure & Delivery', label: 'Infrastructure', path: '/platform-admin/infrastructure' },
  { id: 'slos', group: 'Infrastructure & Delivery', label: 'Service SLOs', path: '/platform-admin/slos' },
  { id: 'config', group: 'Infrastructure & Delivery', label: 'Config Governance', path: '/platform-admin/config' },
  { id: 'releases', group: 'Infrastructure & Delivery', label: 'Releases & CI/CD', path: '/platform-admin/releases' },
  { id: 'resilience', group: 'Infrastructure & Delivery', label: 'Resilience & DR', path: '/platform-admin/resilience' },
  { id: 'data-gov', group: 'Data & Ecosystem', label: 'Data Governance', path: '/platform-admin/data-gov' },
  { id: 'integrations', group: 'Data & Ecosystem', label: 'Integrations & APIs', path: '/platform-admin/integrations' },
  { id: 'sbom', group: 'Data & Ecosystem', label: 'Software & SBOM', path: '/platform-admin/sbom' },
  { id: 'vendors', group: 'Data & Ecosystem', label: 'Vendor Assurance', path: '/platform-admin/vendors' },
  { id: 'incidents', group: 'Governance & Commercial', label: 'Incident Command', path: '/platform-admin/incidents' },
  { id: 'compliance', group: 'Governance & Commercial', label: 'Compliance & Audit', path: '/platform-admin/compliance' },
  { id: 'commercial', group: 'Governance & Commercial', label: 'Commercial & Invoices', path: '/platform-admin/commercial' },
  { id: 'finops', group: 'Governance & Commercial', label: 'FinOps & Carbon', path: '/platform-admin/finops' },
  { id: 'journeys', group: 'Acceptance & Assurance', label: 'Journeys & QA', path: '/platform-admin/journeys' },
];

export interface PlatformEntity {
  type: string;
  id: string;
  label: string;
  data?: Record<string, unknown>;
}

interface PlatformAdminContextValue {
  activeWorkspace: PlatformAdminWorkspaceId;
  navigateTo: (ws: PlatformAdminWorkspaceId) => void;
  selectedEntity: PlatformEntity | null;
  selectEntity: (entity: PlatformEntity) => void;
  inspOpen: boolean;
  setInspOpen: (open: boolean) => void;
  tenants: PlatformTenant[];
  registerTenant: (name: string, tier: string, region: string) => void;
  jitSessions: JitSession[];
  revokeJit: (reqId: string) => void;
  breakGlass: BreakGlassEvent[];
  terminateBreakGlass: (id: string) => void;
  finops: Array<{ id: string; title: string; region: string; savings: number; carbonSaved: string; status: 'Pending' | 'Applied' }>;
  applyFinops: (id: string) => void;
  auditChain: AuditBlock[];
  tamperBlock: (seq: number) => void;
  resetAuditChain: () => void;
  toasts: { id: string; message: string }[];
  pushToast: (message: string) => void;
}

const PlatformAdminContext = createContext<PlatformAdminContextValue | undefined>(undefined);

export function PlatformAdminProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [selectedEntity, setSelectedEntity] = useState<PlatformEntity | null>({
    type: 'tenant',
    id: 'TNT-ACME',
    label: 'Acme Global Networks',
    data: { tier: 'Enterprise', region: 'AF-EAST', monthlySpend: '$48,000' },
  });
  const [inspOpen, setInspOpen] = useState(true);
  const [tenants, setTenants] = useState<PlatformTenant[]>(INITIAL_TENANTS);
  const [jitSessions, setJitSessions] = useState<JitSession[]>(INITIAL_JIT);
  const [breakGlass, setBreakGlass] = useState<BreakGlassEvent[]>(INITIAL_BREAK_GLASS);
  const [finops, setFinops] = useState<Array<{ id: string; title: string; region: string; savings: number; carbonSaved: string; status: 'Pending' | 'Applied' }>>(INITIAL_FINOPS);
  const [auditChain, setAuditChain] = useState<AuditBlock[]>(INITIAL_AUDIT_CHAIN);
  const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

  const activeWorkspace: PlatformAdminWorkspaceId = React.useMemo(() => {
    const seg = pathname?.split('/').filter(Boolean)[1] as PlatformAdminWorkspaceId | undefined;
    if (seg && PLATFORM_ADMIN_WORKSPACES.some((w) => w.id === seg)) return seg;
    return 'command';
  }, [pathname]);

  const pushToast = useCallback((message: string) => {
    const id = `pt-${Date.now()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const navigateTo = useCallback(
    (ws: PlatformAdminWorkspaceId) => {
      const target = PLATFORM_ADMIN_WORKSPACES.find((w) => w.id === ws);
      if (target) router.push(target.path);
    },
    [router]
  );

  const selectEntity = useCallback((entity: PlatformEntity) => {
    setSelectedEntity(entity);
    setInspOpen(true);
  }, []);

  const registerTenant = useCallback(
    (name: string, tier: string, region: string) => {
      const id = `TNT-${100 + tenants.length}`;
      setTenants((prev) => [{ id, name, tier, region, status: 'provisioning', monthlySpend: 15000 }, ...prev]);
      pushToast(`Registered tenant ${id} (${name})`);
    },
    [tenants.length, pushToast]
  );

  const revokeJit = useCallback(
    (reqId: string) => {
      setJitSessions((prev) => prev.map((j) => (j.requestId === reqId ? { ...j, status: 'revoked' as const } : j)));
      pushToast(`JIT session ${reqId} revoked immediately`);
    },
    [pushToast]
  );

  const terminateBreakGlass = useCallback(
    (id: string) => {
      setBreakGlass((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'terminated' as const } : b)));
      pushToast(`Break-Glass ${id} terminated; retrospective review queued`);
    },
    [pushToast]
  );

  const applyFinops = useCallback(
    (id: string) => {
      setFinops((prev) => prev.map((f) => (f.id === id ? { ...f, status: 'Applied' as const } : f)));
      pushToast(`FinOps recommendation ${id} applied`);
    },
    [pushToast]
  );

  const tamperBlock = useCallback(
    (seq: number) => {
      setAuditChain((prev) =>
        prev.map((b) => (b.seq === seq ? { ...b, hash: 'deadbeef00000000', tampered: true } : b))
      );
      pushToast(`Simulated tamper injected at block #${seq}`);
    },
    [pushToast]
  );

  const resetAuditChain = useCallback(() => {
    setAuditChain(INITIAL_AUDIT_CHAIN);
    pushToast('Audit chain restored & SHA-256 verified');
  }, [pushToast]);

  return (
    <PlatformAdminContext.Provider
      value={{
        activeWorkspace,
        navigateTo,
        selectedEntity,
        selectEntity,
        inspOpen,
        setInspOpen,
        tenants,
        registerTenant,
        jitSessions,
        revokeJit,
        breakGlass,
        terminateBreakGlass,
        finops,
        applyFinops,
        auditChain,
        tamperBlock,
        resetAuditChain,
        toasts,
        pushToast,
      }}
    >
      {children}
    </PlatformAdminContext.Provider>
  );
}

export function usePlatformAdmin() {
  const ctx = useContext(PlatformAdminContext);
  if (!ctx) throw new Error('usePlatformAdmin must be used within PlatformAdminProvider');
  return ctx;
}
