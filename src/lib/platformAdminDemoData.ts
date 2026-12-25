export interface PlatformTenant {
  id: string;
  name: string;
  tier: string;
  region: string;
  status: 'active' | 'provisioning' | 'suspended';
  monthlySpend: number;
}

export interface JitSession {
  requestId: string;
  actor: string;
  scope: string;
  ttl: string;
  status: 'active' | 'pending' | 'revoked';
  ticketRef: string;
}

export interface BreakGlassEvent {
  id: string;
  actor: string;
  scopeTarget: string;
  ticketRef: string;
  status: 'active' | 'terminated';
  reviewStatus: 'Pending Review' | 'Reviewed';
}

export interface AuditBlock {
  seq: number;
  action: string;
  actor: string;
  target: string;
  prevHash: string;
  hash: string;
  tampered?: boolean;
}

export const INITIAL_TENANTS: PlatformTenant[] = [
  { id: 'TNT-ACME', name: 'Acme Global Networks', tier: 'Enterprise', region: 'AF-EAST', status: 'active', monthlySpend: 48000 },
  { id: 'TNT-NOVA', name: 'Nova FinTech Corp', tier: 'Strategic', region: 'EU-CENTRAL', status: 'active', monthlySpend: 72500 },
  { id: 'TNT-KAI', name: 'Kairos Logistics', tier: 'Standard', region: 'AP-SOUTH', status: 'provisioning', monthlySpend: 19200 },
];

export const INITIAL_JIT: JitSession[] = [
  { requestId: 'JIT-801', actor: 'E. Vance', scope: 'TNT-ACME / BGP Policy', ttl: '45m', status: 'active', ticketRef: 'CHG-4091' },
  { requestId: 'JIT-802', actor: 'K. Mensah', scope: 'HSM Key Rotation', ttl: '30m', status: 'pending', ticketRef: 'CHG-4095' },
];

export const INITIAL_BREAK_GLASS: BreakGlassEvent[] = [
  { id: 'BG-104', actor: 'On-Call SRE', scopeTarget: 'NBO-01 Core Plane', ticketRef: 'INC-2026-4091', status: 'active', reviewStatus: 'Pending Review' },
];

export const CRYPTO_KEYS = [
  { id: 'HSM-KEY-01', alias: 'root-signing-ca-2026', algo: 'ECDSA-P384', rotationDays: 42, status: 'healthy' },
  { id: 'HSM-KEY-02', alias: 'telemetry-ingest-hmac', algo: 'HMAC-SHA256', rotationDays: 12, status: 'rotate-soon' },
];

export const PLATFORM_SLOS = [
  { id: 'SVC-PAY', name: 'Global Settlement API', targetPct: 99.95, actualPct: 99.82, p95Ms: 142, errorBudgetPct: 28 },
  { id: 'SVC-TEL', name: 'Telemetry Stream Ingest', targetPct: 99.90, actualPct: 99.94, p95Ms: 38, errorBudgetPct: 84 },
];

export const INITIAL_FINOPS = [
  { id: 'FIN-01', title: 'Right-size idle EU-CENTRAL standby nodes', region: 'EU-CENTRAL', savings: 4200, carbonSaved: '1.4 tCO2', status: 'Pending' as const },
  { id: 'FIN-02', title: 'Commit 100G cross-connect 1yr reserved', region: 'AF-EAST', savings: 6800, carbonSaved: '2.1 tCO2', status: 'Applied' as const },
];

export const INITIAL_AUDIT_CHAIN: AuditBlock[] = [
  { seq: 1, action: 'TENANT_PROVISIONED', actor: 'Platform Admin', target: 'TNT-ACME', prevHash: '0000000000000000', hash: 'a94a8fe5ccb19ba6' },
  { seq: 2, action: 'JIT_GRANTED', actor: 'E. Vance', target: 'JIT-801', prevHash: 'a94a8fe5ccb19ba6', hash: '4b227777d4dd1fc6' },
  { seq: 3, action: 'BREAK_GLASS_OPENED', actor: 'On-Call SRE', target: 'BG-104', prevHash: '4b227777d4dd1fc6', hash: '9f86d081884c7d65' },
];

export const PLATFORM_JOURNEYS = [
  { id: 'J01', title: 'Tenant Onboarding & Policy Gate', status: 'Verified', evidenceCount: 4 },
  { id: 'J02', title: 'JIT Privileged Access & Revocation', status: 'Completed', evidenceCount: 3 },
  { id: 'J03', title: 'Break-Glass Emergency & Retro Review', status: 'In Progress', evidenceCount: 1 },
  { id: 'J04', title: 'SHA-256 Audit Chain Tamper Detection', status: 'Verified', evidenceCount: 2 },
];

export const PORTFOLIO_EXPERIENCES = [
  { id: 'EXP-01', name: 'Network Admin', route: '/admin/command', status: 'Production', slo: '99.95%' },
  { id: 'EXP-02', name: 'Network Analyst', route: '/analyst/intelligence-centre', status: 'Production', slo: '99.90%' },
  { id: 'EXP-03', name: 'Internal Viewer', route: '/viewer/home', status: 'Production', slo: '99.99%' },
  { id: 'EXP-04', name: 'Stakeholder', route: '/stakeholder/home', status: 'Production', slo: '99.95%' },
  { id: 'EXP-05', name: 'Public Guest', route: '/guest/explore', status: 'Production', slo: '99.90%' },
  { id: 'EXP-06', name: 'Platform Admin', route: '/platform-admin/command', status: 'Active Build', slo: '99.99%' },
];
