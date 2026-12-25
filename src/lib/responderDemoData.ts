export interface ResponderIncident {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'triaging' | 'mitigating' | 'monitoring' | 'resolved';
  commander: string;
  site: string;
  majorMode: boolean;
  startedAt: string;
  impact: string;
}

export interface ResponderPlaybook {
  id: string;
  title: string;
  category: string;
  steps: { id: string; label: string; done: boolean }[];
}

export const INITIAL_RESPONDER_INCIDENTS: ResponderIncident[] = [
  {
    id: 'INC-2026-4091',
    title: 'NBO-01 ⇄ FRA-01 BGP Peering Instability',
    severity: 'critical',
    status: 'mitigating',
    commander: 'R. Osei',
    site: 'NBO-01',
    majorMode: true,
    startedAt: '10:13Z',
    impact: '4.8% packet loss on AF-EAST primary transit; agt-nbo-01 blind.',
  },
  {
    id: 'INC-2026-4088',
    title: 'GRU-01 Subsea Fiber Reroute Latency',
    severity: 'medium',
    status: 'monitoring',
    commander: 'L. Silva',
    site: 'GRU-01',
    majorMode: false,
    startedAt: '08:00Z',
    impact: '+18ms RTT via IAD-01 backup path.',
  },
];

export const INITIAL_PLAYBOOKS: ResponderPlaybook[] = [
  {
    id: 'PB-BGP-04',
    title: 'BGP Route-Map Drift Rollback & Peer Reset',
    category: 'Control Plane',
    steps: [
      { id: 's1', label: 'Verify cfg-nbo-bgp-04 diff against golden baseline', done: true },
      { id: 's2', label: 'Drain primary transit gracefully via local-pref', done: true },
      { id: 's3', label: 'Apply rollback commit & verify BGP Established', done: false },
      { id: 's4', label: 'Confirm agt-nbo-01 telemetry heartbeat recovery', done: false },
    ],
  },
  {
    id: 'PB-DR-02',
    title: 'Failover NBO-01 Transit to Secondary Carrier',
    category: 'Traffic Engineering',
    steps: [
      { id: 's5', label: 'Validate secondary carrier capacity headroom', done: false },
      { id: 's6', label: 'Shift egress route-map weight to secondary IX', done: false },
      { id: 's7', label: 'Verify packet loss < 0.1% for 10m', done: false },
    ],
  },
];

export const RESPONDER_HANDOVERS = [
  { id: 'HO-12', from: 'EMEA Shift (A. Vance)', to: 'US-East Shift (R. Osei)', time: '10:30Z', status: 'Active', summary: 'INC-2026-4091 in Major Incident Mode; PB-BGP-04 2/4 steps complete.' },
];

export const RESPONDER_TIMELINE = [
  { time: '10:03Z', actor: 'Collector', text: 'Config drift cfg-nbo-bgp-04 detected on nbo-core-rtr-01' },
  { time: '10:13Z', actor: 'Telemetry', text: '14 BGP resets + 4.8% packet loss on FRA-01 ⇄ NBO-01' },
  { time: '10:25Z', actor: 'R. Osei', text: 'Declared Major Incident INC-2026-4091; initiated PB-BGP-04' },
];

export const RESPONDER_COMMS = [
  { id: 'MSG-01', channel: 'War Room #inc-4091', author: 'R. Osei', time: '10:32Z', text: 'Drained primary transit; preparing rollback commit.' },
  { id: 'MSG-02', channel: 'Stakeholder Bridge', author: 'Comms Lead', time: '10:36Z', text: 'Published status advisory PUB-ADV-01 to Internal Viewer & Guest.' },
];
