export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';
export type SignalStatus = 'new' | 'acknowledged' | 'investigating' | 'escalated' | 'resolved';

export interface AnalystSite {
  id: string;
  code: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  health: number;
  rttMs: number;
  lossPct: number;
  jitterMs: number;
  activeSignals: number;
  status: 'degraded' | 'healthy' | 'warning';
}

export interface AnalystDevice {
  id: string;
  hostname: string;
  siteId: string;
  role: 'core-router' | 'edge-fw' | 'telemetry-agent' | 'sdwan-gw';
  ip: string;
  status: 'online' | 'degraded' | 'blind';
  cpuPct: number;
  memPct: number;
  lastSeen: string;
}

export interface AnalystSignal {
  id: string;
  title: string;
  summary: string;
  severity: SeverityLevel;
  type: 'bgp-flap' | 'packet-loss' | 'config-drift' | 'agent-blind' | 'latency-spike' | 'dns-anomaly';
  siteId: string;
  deviceId: string;
  status: SignalStatus;
  confidence: number;
  timestamp: string;
  relativeTime: string;
  investigationId?: string;
  metrics: { label: string; value: string }[];
}

export interface AnalystEvidence {
  id: string;
  title: string;
  type: 'pcap' | 'config-diff' | 'telemetry-snapshot' | 'bgp-rib' | 'agent-log';
  investigationId: string;
  collectedAt: string;
  collectedBy: string;
  sha256: string;
  verified: boolean;
  legalHold: boolean;
  size: string;
  summary: string;
  custodyChain: { actor: string; action: string; time: string }[];
}

export interface AnalystFinding {
  id: string;
  title: string;
  investigationId: string;
  confidence: number;
  severity: SeverityLevel;
  summary: string;
  linkedEvidenceIds: string[];
  createdAt: string;
}

export interface InvestigationTask {
  id: string;
  title: string;
  done: boolean;
  assignee: string;
}

export interface AnalystInvestigation {
  id: string;
  title: string;
  status: 'active' | 'triage' | 'monitoring' | 'closed';
  priority: SeverityLevel;
  lead: string;
  createdAt: string;
  updatedAt: string;
  sites: string[];
  signalIds: string[];
  evidenceIds: string[];
  incidentId?: string;
  hypothesis: string;
  notes: string;
  tasks: InvestigationTask[];
  timeline: { id: string; time: string; text: string; kind: 'signal' | 'evidence' | 'action' }[];
}

export interface AnalystReport {
  id: string;
  title: string;
  type: 'executive-brief' | 'technical-postmortem' | 'threat-advisory' | 'compliance-export';
  investigationId: string;
  author: string;
  createdAt: string;
  status: 'ready' | 'draft';
  summary: string;
  markdown: string;
}

export interface HistoricalPattern {
  id: string;
  title: string;
  category: string;
  occurrences: number;
  lastSeen: string;
  similarityPct: number;
  avgDurationMin: number;
  affectedSites: string[];
  signature: string;
  recommendedPlaybook: string;
}

export interface CorrelationNode {
  id: string;
  label: string;
  kind: 'config' | 'signal' | 'agent' | 'incident' | 'site';
  severity: SeverityLevel;
  x: number;
  y: number;
  timeOffset: string;
}

export interface CorrelationEdge {
  id: string;
  from: string;
  to: string;
  kind: 'causal' | 'temporal' | 'topology';
  label: string;
}

export const ANALYST_SITES: AnalystSite[] = [
  { id: 'site-nbo', code: 'NBO-01', name: 'Nairobi Core PoP', region: 'AF-EAST', lat: -1.2921, lon: 36.8219, health: 68, rttMs: 142, lossPct: 4.8, jitterMs: 18.4, activeSignals: 3, status: 'degraded' },
  { id: 'site-fra', code: 'FRA-01', name: 'Frankfurt Transit Hub', region: 'EU-CENTRAL', lat: 50.1109, lon: 8.6821, health: 89, rttMs: 38, lossPct: 0.4, jitterMs: 2.1, activeSignals: 1, status: 'warning' },
  { id: 'site-sin', code: 'SIN-01', name: 'Singapore Edge', region: 'AP-SOUTH', lat: 1.3521, lon: 103.8198, health: 98, rttMs: 24, lossPct: 0.0, jitterMs: 0.8, activeSignals: 0, status: 'healthy' },
  { id: 'site-iad', code: 'IAD-01', name: 'Ashburn US-East', region: 'US-EAST', lat: 39.0438, lon: -77.4874, health: 96, rttMs: 19, lossPct: 0.1, jitterMs: 1.0, activeSignals: 1, status: 'healthy' },
  { id: 'site-gru', code: 'GRU-01', name: 'Sao Paulo PoP', region: 'SA-EAST', lat: -23.5505, lon: -46.6333, health: 94, rttMs: 62, lossPct: 0.2, jitterMs: 3.4, activeSignals: 0, status: 'healthy' },
];

export const ANALYST_DEVICES: AnalystDevice[] = [
  { id: 'nbo-core-rtr-01', hostname: 'nbo-core-rtr-01.netverse.internal', siteId: 'site-nbo', role: 'core-router', ip: '10.42.0.1', status: 'degraded', cpuPct: 84, memPct: 71, lastSeen: '12s ago' },
  { id: 'agt-nbo-01', hostname: 'agt-nbo-01.telemetry', siteId: 'site-nbo', role: 'telemetry-agent', ip: '10.42.0.14', status: 'blind', cpuPct: 0, memPct: 0, lastSeen: '47m ago' },
  { id: 'fra-edge-fw-02', hostname: 'fra-edge-fw-02.netverse.internal', siteId: 'site-fra', role: 'edge-fw', ip: '10.18.4.2', status: 'online', cpuPct: 46, memPct: 58, lastSeen: '4s ago' },
  { id: 'sin-sdwan-01', hostname: 'sin-sdwan-01.netverse.internal', siteId: 'site-sin', role: 'sdwan-gw', ip: '10.88.1.5', status: 'online', cpuPct: 28, memPct: 41, lastSeen: '2s ago' },
];

export const INITIAL_SIGNALS: AnalystSignal[] = [
  {
    id: 'SIG-901',
    title: 'BGP Flap Burst · FRA-01 ⇄ NBO-01',
    summary: '14 BGP session resets in 30m on AS64512 peering; 4.8% packet loss observed on primary transit.',
    severity: 'critical',
    type: 'bgp-flap',
    siteId: 'site-nbo',
    deviceId: 'nbo-core-rtr-01',
    status: 'investigating',
    confidence: 0.94,
    timestamp: '2026-12-23T10:13:00Z',
    relativeTime: '52m ago',
    investigationId: 'INV-2026-041',
    metrics: [
      { label: 'Flaps / 30m', value: '14' },
      { label: 'Packet Loss', value: '4.8%' },
      { label: 'RTT Delta', value: '+104 ms' },
    ],
  },
  {
    id: 'SIG-902',
    title: 'Config Drift Detected · cfg-nbo-bgp-04',
    summary: 'Unauthorized route-map & MED change on nbo-core-rtr-01 preceded BGP instability by 10 minutes.',
    severity: 'high',
    type: 'config-drift',
    siteId: 'site-nbo',
    deviceId: 'nbo-core-rtr-01',
    status: 'acknowledged',
    confidence: 0.91,
    timestamp: '2026-12-23T10:03:00Z',
    relativeTime: '62m ago',
    investigationId: 'INV-2026-041',
    metrics: [
      { label: 'Diff Lines', value: '18' },
      { label: 'Actor', value: 'auto-sync-bot' },
    ],
  },
  {
    id: 'SIG-903',
    title: 'Telemetry Agent Heartbeat Blind · agt-nbo-01',
    summary: 'Probe agt-nbo-01 stopped emitting flow & synthetic RTT metrics 5m after BGP flap onset.',
    severity: 'high',
    type: 'agent-blind',
    siteId: 'site-nbo',
    deviceId: 'agt-nbo-01',
    status: 'new',
    confidence: 0.88,
    timestamp: '2026-12-23T10:18:00Z',
    relativeTime: '47m ago',
    investigationId: 'INV-2026-041',
    metrics: [
      { label: 'Silence', value: '47m' },
      { label: 'Last Sequence', value: '#884120' },
    ],
  },
  {
    id: 'SIG-904',
    title: 'Egress Latency Spike · FRA-01 Transit',
    summary: 'P95 RTT to EU-WEST peers elevated from 18ms to 54ms following reroute from NBO-01.',
    severity: 'medium',
    type: 'latency-spike',
    siteId: 'site-fra',
    deviceId: 'fra-edge-fw-02',
    status: 'new',
    confidence: 0.79,
    timestamp: '2026-12-23T10:34:00Z',
    relativeTime: '31m ago',
    metrics: [
      { label: 'P95 RTT', value: '54 ms' },
      { label: 'Baseline', value: '18 ms' },
    ],
  },
  {
    id: 'SIG-905',
    title: 'Recursive DNS NXDOMAIN Burst · IAD-01',
    summary: '3.2x baseline NXDOMAIN rate from internal subnet 10.24.8.0/24; likely misconfigured healthcheck.',
    severity: 'low',
    type: 'dns-anomaly',
    siteId: 'site-iad',
    deviceId: 'sin-sdwan-01',
    status: 'new',
    confidence: 0.67,
    timestamp: '2026-12-23T10:49:00Z',
    relativeTime: '16m ago',
    metrics: [
      { label: 'NXDOMAIN/s', value: '412' },
      { label: 'Baseline', value: '128' },
    ],
  },
];

export const INITIAL_EVIDENCE: AnalystEvidence[] = [
  {
    id: 'EV-101',
    title: 'nbo-core-rtr-01 Running Config Diff (cfg-nbo-bgp-04)',
    type: 'config-diff',
    investigationId: 'INV-2026-041',
    collectedAt: '2026-12-23T10:04:12Z',
    collectedBy: 'netverse-collector-01',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    verified: true,
    legalHold: true,
    size: '14.2 KB',
    summary: 'Captured 18-line BGP route-map modification altering MED and local-pref on AS64512.',
    custodyChain: [
      { actor: 'netverse-collector-01', action: 'Captured immutable snapshot', time: '10:04:12Z' },
      { actor: 'vault-seal-svc', action: 'Applied Legal Hold & SHA-256 seal', time: '10:04:15Z' },
      { actor: 'A. Vance (Analyst)', action: 'Verified hash & linked to INV-2026-041', time: '10:22:00Z' },
    ],
  },
  {
    id: 'EV-102',
    title: 'FRA-01 ⇄ NBO-01 BGP Keepalive & Update PCAP',
    type: 'pcap',
    investigationId: 'INV-2026-041',
    collectedAt: '2026-12-23T10:15:40Z',
    collectedBy: 'fra-tap-02',
    sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    verified: false,
    legalHold: true,
    size: '48.6 MB',
    summary: 'Packet capture showing 14 TCP RST / BGP Notification Cease events.',
    custodyChain: [
      { actor: 'fra-tap-02', action: 'Ring-buffer PCAP extracted', time: '10:15:40Z' },
      { actor: 'vault-seal-svc', action: 'Stored in read-only evidence vault', time: '10:15:44Z' },
    ],
  },
  {
    id: 'EV-103',
    title: 'agt-nbo-01 Pre-Blindness Telemetry Buffer',
    type: 'agent-log',
    investigationId: 'INV-2026-041',
    collectedAt: '2026-12-23T10:18:05Z',
    collectedBy: 'telemetry-ingest-eu',
    sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    verified: true,
    legalHold: false,
    size: '2.1 MB',
    summary: 'Final 180s of synthetic probe logs before agt-nbo-01 lost control-plane reachability.',
    custodyChain: [
      { actor: 'telemetry-ingest-eu', action: 'Flushed last-known buffer', time: '10:18:05Z' },
    ],
  },
];

export const INITIAL_FINDINGS: AnalystFinding[] = [
  {
    id: 'FND-301',
    title: 'Config Drift cfg-nbo-bgp-04 Directly Triggered BGP Flap Burst',
    investigationId: 'INV-2026-041',
    confidence: 0.94,
    severity: 'critical',
    summary: 'Temporal alignment (-62m config drift -> -52m BGP flap) and PCAP Notification codes confirm route-map policy mismatch.',
    linkedEvidenceIds: ['EV-101', 'EV-102'],
    createdAt: '2026-12-23T10:40:00Z',
  },
  {
    id: 'FND-302',
    title: 'Telemetry Blindness on agt-nbo-01 is a Secondary Symptom',
    investigationId: 'INV-2026-041',
    confidence: 0.87,
    severity: 'high',
    summary: 'Agent control-plane traffic traverses the same NBO-01 transit VRF affected by the BGP flap.',
    linkedEvidenceIds: ['EV-103'],
    createdAt: '2026-12-23T10:45:00Z',
  },
];

export const INITIAL_INVESTIGATIONS: AnalystInvestigation[] = [
  {
    id: 'INV-2026-041',
    title: 'FRA-01 ⇄ NBO-01 Anomaly & Config Drift Correlation',
    status: 'active',
    priority: 'critical',
    lead: 'A. Vance',
    createdAt: '2026-12-23T10:20:00Z',
    updatedAt: '5m ago',
    sites: ['site-nbo', 'site-fra'],
    signalIds: ['SIG-901', 'SIG-902', 'SIG-903'],
    evidenceIds: ['EV-101', 'EV-102', 'EV-103'],
    incidentId: 'INC-2026-4091',
    hypothesis: 'Automated config sync pushed an incompatible BGP route-map (cfg-nbo-bgp-04) to nbo-core-rtr-01, causing AS64512 session resets and isolating agt-nbo-01.',
    notes: 'Read-only analyst note: Confirmed with NetOps that INC-2026-4091 is open. Preparing rollback recommendation for cfg-nbo-bgp-04.',
    tasks: [
      { id: 't-1', title: 'Verify SHA-256 hash on EV-102 PCAP', done: false, assignee: 'A. Vance' },
      { id: 't-2', title: 'Correlate cfg-nbo-bgp-04 diff with SIG-901 onset', done: true, assignee: 'A. Vance' },
      { id: 't-3', title: 'Draft Executive Briefing for INC-2026-4091', done: false, assignee: 'A. Vance' },
    ],
    timeline: [
      { id: 'tl-1', time: '-62m', text: 'Config drift cfg-nbo-bgp-04 detected on nbo-core-rtr-01', kind: 'signal' },
      { id: 'tl-2', time: '-52m', text: 'BGP flap burst (14 flaps/30m) + 4.8% packet loss', kind: 'signal' },
      { id: 'tl-3', time: '-47m', text: 'Agent agt-nbo-01 heartbeat blind', kind: 'signal' },
      { id: 'tl-4', time: '-42m', text: 'EV-101 & EV-102 sealed under Legal Hold', kind: 'evidence' },
      { id: 'tl-5', time: '-25m', text: 'Linked to Incident INC-2026-4091', kind: 'action' },
    ],
  },
  {
    id: 'INV-2026-039',
    title: 'IAD-01 Recursive DNS NXDOMAIN Anomaly',
    status: 'triage',
    priority: 'low',
    lead: 'M. Chen',
    createdAt: '2026-12-23T09:10:00Z',
    updatedAt: '18m ago',
    sites: ['site-iad'],
    signalIds: ['SIG-905'],
    evidenceIds: [],
    hypothesis: 'Internal Kubernetes healthcheck misconfiguration generating bursty NXDOMAIN queries.',
    notes: 'Monitoring query volume; no customer impact observed.',
    tasks: [
      { id: 't-4', title: 'Identify top-talking pod IP in 10.24.8.0/24', done: false, assignee: 'M. Chen' },
    ],
    timeline: [
      { id: 'tl-6', time: '-16m', text: 'SIG-905 raised on IAD-01', kind: 'signal' },
    ],
  },
];

export const INITIAL_REPORTS: AnalystReport[] = [
  {
    id: 'REP-2026-11',
    title: 'Executive Brief: NBO-01 ⇄ FRA-01 BGP Instability',
    type: 'executive-brief',
    investigationId: 'INV-2026-041',
    author: 'A. Vance',
    createdAt: '2026-12-23T10:55:00Z',
    status: 'ready',
    summary: 'Root-cause correlation linking cfg-nbo-bgp-04 drift to 4.8% packet loss and telemetry blindness.',
    markdown: `# Executive Brief: NBO-01 ⇄ FRA-01 BGP Instability\n\n**Investigation:** INV-2026-041  \n**Incident:** INC-2026-4091  \n**Severity:** CRITICAL\n\n## Summary\nAt 10:03 UTC, an automated configuration drift (\`cfg-nbo-bgp-04\`) altered BGP route-map policies on \`nbo-core-rtr-01\`. Ten minutes later, 14 BGP session resets occurred between \`FRA-01\` and \`NBO-01\`, resulting in 4.8% packet loss and isolating telemetry agent \`agt-nbo-01\`.\n\n## Verified Evidence\n- **EV-101**: Running config diff (SHA-256 verified, Legal Hold)\n- **EV-102**: BGP Keepalive/Update PCAP (48.6 MB)\n- **EV-103**: Pre-blindness agent telemetry buffer\n\n## Recommendation\nRollback \`cfg-nbo-bgp-04\` via NetOps change control and verify \`agt-nbo-01\` heartbeat recovery.`,
  },
  {
    id: 'REP-2026-10',
    title: 'Weekly Threat & Anomaly Digest (W51)',
    type: 'threat-advisory',
    investigationId: 'INV-2026-039',
    author: 'M. Chen',
    createdAt: '2026-12-22T18:00:00Z',
    status: 'draft',
    summary: 'Summary of regional latency spikes, DNS anomalies, and peering stability across 5 PoPs.',
    markdown: `# Weekly Threat & Anomaly Digest (W51)\n\n- **Total Signals Triaged:** 42\n- **Critical Incidents:** 1 (INC-2026-4091)\n- **Top Pattern:** Automated config drift preceding BGP flaps.`,
  },
];

export const HISTORICAL_PATTERNS: HistoricalPattern[] = [
  {
    id: 'PAT-01',
    title: 'BGP Route-Map Drift -> Peering Flap Cascade',
    category: 'Control Plane',
    occurrences: 4,
    lastSeen: '14 days ago',
    similarityPct: 96,
    avgDurationMin: 48,
    affectedSites: ['site-nbo', 'site-fra'],
    signature: 'config-drift (+0m) -> bgp-flap (+8..12m) -> agent-blind (+15m)',
    recommendedPlaybook: 'PB-BGP-ROLLBACK-04',
  },
  {
    id: 'PAT-02',
    title: 'Trans-Regional Reroute Latency Surge',
    category: 'Data Plane',
    occurrences: 11,
    lastSeen: '3 days ago',
    similarityPct: 82,
    avgDurationMin: 27,
    affectedSites: ['site-fra', 'site-iad'],
    signature: 'bgp-flap -> latency-spike (+200% P95 RTT)',
    recommendedPlaybook: 'PB-TRAFFIC-ENG-02',
  },
  {
    id: 'PAT-03',
    title: 'K8s Healthcheck NXDOMAIN Storm',
    category: 'DNS / App',
    occurrences: 7,
    lastSeen: '6 days ago',
    similarityPct: 74,
    avgDurationMin: 15,
    affectedSites: ['site-iad', 'site-sin'],
    signature: 'dns-anomaly (>300 NXDOMAIN/s)',
    recommendedPlaybook: 'PB-DNS-RATE-LIMIT',
  },
];

export const INITIAL_CORRELATION_NODES: CorrelationNode[] = [
  { id: 'cfg-nbo-bgp-04', label: 'cfg-nbo-bgp-04', kind: 'config', severity: 'high', x: 110, y: 120, timeOffset: '-62m' },
  { id: 'SIG-901', label: 'SIG-901 BGP Flaps', kind: 'signal', severity: 'critical', x: 310, y: 75, timeOffset: '-52m' },
  { id: 'agt-nbo-01', label: 'agt-nbo-01 Blind', kind: 'agent', severity: 'high', x: 310, y: 185, timeOffset: '-47m' },
  { id: 'SIG-904', label: 'SIG-904 FRA Latency', kind: 'signal', severity: 'medium', x: 495, y: 185, timeOffset: '-31m' },
  { id: 'INC-2026-4091', label: 'INC-2026-4091', kind: 'incident', severity: 'critical', x: 520, y: 85, timeOffset: '-25m' },
];

export const INITIAL_CORRELATION_EDGES: CorrelationEdge[] = [
  { id: 'e1', from: 'cfg-nbo-bgp-04', to: 'SIG-901', kind: 'causal', label: 'triggers (+10m)' },
  { id: 'e2', from: 'cfg-nbo-bgp-04', to: 'agt-nbo-01', kind: 'temporal', label: 'isolates (+15m)' },
  { id: 'e3', from: 'SIG-901', to: 'INC-2026-4091', kind: 'causal', label: 'escalates' },
  { id: 'e4', from: 'agt-nbo-01', to: 'INC-2026-4091', kind: 'topology', label: 'impacts' },
  { id: 'e5', from: 'SIG-901', to: 'SIG-904', kind: 'topology', label: 'reroutes' },
];
