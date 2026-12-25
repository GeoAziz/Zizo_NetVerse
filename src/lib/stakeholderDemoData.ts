export interface StakeholderEngagement {
  id: string;
  title: string;
  status: 'active' | 'on-track' | 'at-risk';
  severity: 'critical' | 'high' | 'medium' | 'low';
  owner: string;
  region: string;
  rttMs: number[];
  slaCompliancePct: number;
}

export interface StakeholderWorkflow {
  id: string;
  title: string;
  stage: string;
  status: 'pending' | 'approved';
  requestedBy: string;
  due: string;
}

export const STAKEHOLDER_ORG = {
  orgId: 'ORG-ACME-GLOBAL',
  name: 'Acme Global Networks',
  tier: 'Enterprise Strategic Partner',
  primaryRegion: 'AF-EAST / EU-CENTRAL',
  accountLead: 'E. Vance',
  slaTarget: '99.95%',
};

export const INITIAL_ENGAGEMENTS: StakeholderEngagement[] = [
  {
    id: 'ENG-2026-01',
    title: 'NBO-01 ⇄ FRA-01 Subsea & BGP Resilience',
    status: 'at-risk',
    severity: 'critical',
    owner: 'A. Okafor',
    region: 'AF-EAST',
    rttMs: [38, 41, 142, 138, 129, 142],
    slaCompliancePct: 98.4,
  },
  {
    id: 'ENG-2026-02',
    title: 'APAC Edge Anycast Expansion (SIN-01)',
    status: 'on-track',
    severity: 'low',
    owner: 'M. Chen',
    region: 'AP-SOUTH',
    rttMs: [24, 23, 25, 24, 24, 23],
    slaCompliancePct: 99.99,
  },
];

export const INITIAL_WORKFLOWS: StakeholderWorkflow[] = [
  {
    id: 'WF-101',
    title: 'Approve Emergency BGP Rollback Brief (INC-2026-4091)',
    stage: 'Executive Sign-Off',
    status: 'pending',
    requestedBy: 'NetOps Command',
    due: 'Today 14:00Z',
  },
  {
    id: 'WF-102',
    title: 'Q1 Subsea Capacity Renewal — EU-CENTRAL',
    stage: 'Commercial Review',
    status: 'approved',
    requestedBy: 'Procurement',
    due: '2026-12-30',
  },
];

export const STAKEHOLDER_SERVICES = [
  { id: 'SVC-BGP', name: 'Global BGP Transit', slaPct: 99.9, actualPct: 98.4, status: 'degraded' },
  { id: 'SVC-DNS', name: 'Anycast Recursive DNS', slaPct: 99.99, actualPct: 99.99, status: 'operational' },
  { id: 'SVC-SDW', name: 'SD-WAN Control Plane', slaPct: 99.95, actualPct: 99.96, status: 'operational' },
];

export const STAKEHOLDER_PROCUREMENT = [
  { id: 'PO-8841', vendor: 'Equinix FRA5', item: '100G Cross-Connect', amount: '$48,000', status: 'active' },
  { id: 'PO-8849', vendor: 'Liquid Intelligent', item: 'NBO-01 Diverse Fiber', amount: '$112,000', status: 'pending' },
];

export const STAKEHOLDER_RISKS = [
  { id: 'RSK-01', title: 'Single-carrier dependency on NBO-01 primary transit', level: 'high', mitigation: 'PO-8849 diverse fiber' },
  { id: 'RSK-02', title: 'Automated config-sync drift window', level: 'medium', mitigation: 'Pre-commit BGP policy gate' },
];

export const STAKEHOLDER_AUDIT = [
  { id: 'AUD-901', actor: 'E. Vance', action: 'Reviewed ENG-2026-01 SLA impact', time: '10:42Z' },
  { id: 'AUD-902', actor: 'M. Chen', action: 'Approved WF-102 Q1 Subsea Capacity Renewal', time: '09:15Z' },
];
