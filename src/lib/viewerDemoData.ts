export type TrustLevel = 'verified' | 'official' | 'community';

export interface ViewerSite {
  id: string;
  code: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  status: 'healthy' | 'degraded' | 'maintenance';
  uptimePct: number;
  rttMs: number;
  lossPct: number;
  trust: TrustLevel;
}

export interface ViewerService {
  id: string;
  name: string;
  category: string;
  status: 'operational' | 'degraded' | 'maintenance';
  slaPct: number;
  owner: string;
  trust: TrustLevel;
  description: string;
}

export interface ViewerIncident {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'investigating' | 'monitoring' | 'resolved';
  region: string;
  startedAt: string;
  summary: string;
  impactedServices: string[];
  timeline: { time: string; note: string }[];
}

export interface ViewerArticle {
  id: string;
  title: string;
  category: string;
  author: string;
  updatedAt: string;
  trust: TrustLevel;
  summary: string;
  content: string;
}

export interface ViewerReport {
  id: string;
  title: string;
  type: string;
  author: string;
  publishedAt: string;
  trust: TrustLevel;
  summary: string;
  markdown: string;
}

export interface ViewerAdvisory {
  id: string;
  title: string;
  region: string;
  window: string;
  status: 'active' | 'scheduled' | 'completed';
  impact: string;
}

export interface ViewerContribution {
  id: string;
  title: string;
  targetId: string;
  author: string;
  createdAt: string;
  status: 'approved' | 'pending';
  note: string;
}

export interface ViewerSubscription {
  id: string;
  name: string;
  kind: 'site' | 'service' | 'incident';
  channel: 'email' | 'slack' | 'in-app';
  enabled: boolean;
}

export const VIEWER_SITES: ViewerSite[] = [
  { id: 'site-nbo', code: 'NBO-01', name: 'Nairobi Regional Hub', region: 'AF-EAST', lat: -1.29, lon: 36.82, status: 'degraded', uptimePct: 98.4, rttMs: 142, lossPct: 4.8, trust: 'verified' },
  { id: 'site-fra', code: 'FRA-01', name: 'Frankfurt Core', region: 'EU-CENTRAL', lat: 50.11, lon: 8.68, status: 'healthy', uptimePct: 99.98, rttMs: 38, lossPct: 0.01, trust: 'official' },
  { id: 'site-sin', code: 'SIN-01', name: 'Singapore Edge', region: 'AP-SOUTH', lat: 1.35, lon: 103.82, status: 'healthy', uptimePct: 99.99, rttMs: 24, lossPct: 0.0, trust: 'official' },
  { id: 'site-iad', code: 'IAD-01', name: 'Virginia Core', region: 'US-EAST', lat: 38.9, lon: -77.04, status: 'healthy', uptimePct: 99.95, rttMs: 19, lossPct: 0.01, trust: 'official' },
  { id: 'site-gru', code: 'GRU-01', name: 'São Paulo Edge', region: 'SA-EAST', lat: -23.55, lon: -46.63, status: 'maintenance', uptimePct: 99.5, rttMs: 62, lossPct: 0.04, trust: 'verified' },
];

export const VIEWER_SERVICES: ViewerService[] = [
  { id: 'SVC-BGP', name: 'Global BGP Transit', category: 'Core Routing', status: 'degraded', slaPct: 99.9, owner: 'NetOps Core', trust: 'official', description: 'Inter-PoP BGP peering and route-reflector mesh.' },
  { id: 'SVC-DNS', name: 'Anycast Recursive DNS', category: 'Edge Services', status: 'operational', slaPct: 99.99, owner: 'Edge Platform', trust: 'official', description: 'Low-latency anycast DNS resolution across all PoPs.' },
  { id: 'SVC-TEL', name: 'Telemetry Ingest Pipeline', category: 'Observability', status: 'degraded', slaPct: 99.5, owner: 'Observability', trust: 'verified', description: 'Streaming flow, synthetic RTT, and SNMP/gNMI collection.' },
  { id: 'SVC-SDW', name: 'SD-WAN Control Plane', category: 'WAN Fabric', status: 'operational', slaPct: 99.95, owner: 'WAN Eng', trust: 'official', description: 'Overlay tunnel orchestration and policy distribution.' },
];

export const VIEWER_INCIDENTS: ViewerIncident[] = [
  {
    id: 'INC-2026-4091',
    title: 'NBO-01 ⇄ FRA-01 BGP Peering Instability',
    severity: 'critical',
    status: 'investigating',
    region: 'AF-EAST / EU-CENTRAL',
    startedAt: '2026-12-23T10:13:00Z',
    summary: 'Automated config drift triggered 14 BGP session resets and 4.8% packet loss on primary transit.',
    impactedServices: ['Global BGP Transit', 'Telemetry Ingest Pipeline'],
    timeline: [
      { time: '10:03Z', note: 'Config drift cfg-nbo-bgp-04 detected on nbo-core-rtr-01' },
      { time: '10:13Z', note: 'BGP flap burst observed; packet loss elevated to 4.8%' },
      { time: '10:25Z', note: 'Incident INC-2026-4091 opened; NetOps & Analyst teams engaged' },
    ],
  },
  {
    id: 'INC-2026-4088',
    title: 'GRU-01 Scheduled Optical Maintenance',
    severity: 'low',
    status: 'monitoring',
    region: 'SA-EAST',
    startedAt: '2026-12-23T08:00:00Z',
    summary: 'Planned subsea fiber splice; traffic rerouted via IAD-01 with +18ms RTT.',
    impactedServices: ['SD-WAN Control Plane'],
    timeline: [
      { time: '08:00Z', note: 'Maintenance window started' },
      { time: '08:15Z', note: 'Traffic drained cleanly to backup path' },
    ],
  },
];

export const VIEWER_ARTICLES: ViewerArticle[] = [
  {
    id: 'KB-104',
    title: 'Reading BGP Flap & Route-Map Drift Advisories',
    category: 'Operations Guide',
    author: 'NetOps Architecture',
    updatedAt: '2026-12-18',
    trust: 'official',
    summary: 'How to interpret BGP session reset bursts and correlate them with configuration drift.',
    content: 'When a BGP peer experiences >5 resets in 15 minutes, check recent route-map or MED changes first. Internal Viewers can track live impact in the Incidents workspace and subscribe to site-level advisories.',
  },
  {
    id: 'KB-098',
    title: 'Understanding SLA / SLO Health & Trust Badges',
    category: 'Platform Reference',
    author: 'SRE Governance',
    updatedAt: '2026-12-10',
    trust: 'verified',
    summary: 'Definitions for Official, Verified, and Community-contributed operational artifacts.',
    content: 'Official artifacts are published directly by NetOps/SRE teams. Verified artifacts are peer-reviewed. Community artifacts are internal annotations contributed by engineers.',
  },
];

export const VIEWER_REPORTS: ViewerReport[] = [
  {
    id: 'REP-2026-11',
    title: 'Executive Brief: NBO-01 ⇄ FRA-01 BGP Instability',
    type: 'Executive Brief',
    author: 'A. Vance',
    publishedAt: '2026-12-23',
    trust: 'official',
    summary: 'Root-cause summary of INC-2026-4091 and mitigation status.',
    markdown: '# Executive Brief: NBO-01 ⇄ FRA-01 BGP Instability\n\n**Incident:** INC-2026-4091\n**Status:** Investigating\n\nAutomated config drift (`cfg-nbo-bgp-04`) caused 14 BGP resets between NBO-01 and FRA-01. Rollback is in progress.',
  },
  {
    id: 'REP-2026-10',
    title: 'Q4 Global Backbone Reliability Summary',
    type: 'Quarterly Review',
    author: 'SRE Governance',
    publishedAt: '2026-12-20',
    trust: 'verified',
    summary: '99.96% aggregate availability across 5 core PoPs.',
    markdown: '# Q4 Global Backbone Reliability Summary\n\n- **Aggregate Availability:** 99.96%\n- **Mean Time to Detect:** 2.4m\n- **Top Region:** AP-SOUTH (99.99%)',
  },
];

export const VIEWER_ADVISORIES: ViewerAdvisory[] = [
  { id: 'ADV-01', title: 'AF-EAST Transit Degradation', region: 'AF-EAST', window: 'Active Now', status: 'active', impact: '4.8% packet loss on NBO-01 primary peering' },
  { id: 'ADV-02', title: 'GRU-01 Subsea Fiber Maintenance', region: 'SA-EAST', window: 'Today 08:00–14:00Z', status: 'active', impact: '+18ms RTT via IAD-01 backup' },
  { id: 'ADV-03', title: 'SIN-01 Core OS Patching', region: 'AP-SOUTH', window: '2026-12-25 02:00Z', status: 'scheduled', impact: 'Zero-downtime hitlessISSU expected' },
];

export const VIEWER_GRAPH_NODES = [
  { id: 'site-nbo', label: 'NBO-01', kind: 'site', x: 140, y: 120 },
  { id: 'site-fra', label: 'FRA-01', kind: 'site', x: 340, y: 70 },
  { id: 'SVC-BGP', label: 'Global BGP Transit', kind: 'service', x: 340, y: 185 },
  { id: 'INC-2026-4091', label: 'INC-2026-4091', kind: 'incident', x: 540, y: 120 },
];

export const VIEWER_GRAPH_EDGES = [
  { from: 'site-nbo', to: 'site-fra', label: '4.8% loss' },
  { from: 'site-nbo', to: 'SVC-BGP', label: 'hosts' },
  { from: 'SVC-BGP', to: 'INC-2026-4091', label: 'impacted by' },
  { from: 'site-fra', to: 'INC-2026-4091', label: 'peering' },
];

export const INITIAL_CONTRIBUTIONS: ViewerContribution[] = [
  { id: 'CON-01', title: 'Note on NBO-01 Backup Path', targetId: 'site-nbo', author: 'J. Doe (Viewer)', createdAt: '10:35Z', status: 'approved', note: 'Confirmed secondary MPLS path is carrying customer traffic cleanly.' },
];

export const INITIAL_SUBSCRIPTIONS: ViewerSubscription[] = [
  { id: 'sub-1', name: 'NBO-01 Nairobi Regional Hub', kind: 'site', channel: 'slack', enabled: true },
  { id: 'sub-2', name: 'Global BGP Transit', kind: 'service', channel: 'email', enabled: true },
  { id: 'sub-3', name: 'Critical Incidents (All Regions)', kind: 'incident', channel: 'in-app', enabled: true },
];
