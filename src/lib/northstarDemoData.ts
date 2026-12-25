import type { SharedIncident, IncidentTimelineEntry } from './sharedIncidentsApi';

const snapshotTime = Date.now();
const minutesAgo = (minutes: number) => new Date(snapshotTime - minutes * 60_000).toISOString();

const deviceRows = [
  ['dev-nbo-cr01', 'nbo-cr01.northstar.net', 'site-nbo', 'Core Router', '198.51.100.11', 'degraded', 142, 86],
  ['dev-nbo-sw02', 'nbo-sw02.northstar.net', 'site-nbo', 'Distribution Switch', '198.51.100.14', 'warning', 2, 62],
  ['dev-nbo-fw01', 'nbo-fw01.northstar.net', 'site-nbo', 'Edge Firewall', '198.51.100.18', 'healthy', 1, 41],
  ['dev-fra-cr01', 'fra-cr01.northstar.net', 'site-fra', 'Core Router', '203.0.113.10', 'healthy', 1, 38],
  ['dev-fra-fw01', 'fra-fw01.northstar.net', 'site-fra', 'Edge Firewall', '203.0.113.14', 'healthy', 1, 34],
  ['dev-lon-cr01', 'lon-cr01.northstar.net', 'site-lon', 'Core Router', '192.0.2.20', 'healthy', 14, 33],
  ['dev-lon-gw01', 'lon-gw01.northstar.net', 'site-lon', 'Peering Gateway', '192.0.2.24', 'healthy', 2, 29],
  ['dev-iad-cr01', 'iad-cr01.northstar.net', 'site-iad', 'Core Router', '198.51.100.51', 'healthy', 2, 44],
  ['dev-iad-gw01', 'iad-gw01.northstar.net', 'site-iad', 'Cloud Gateway', '198.51.100.55', 'healthy', 2, 37],
  ['dev-gru-er01', 'gru-er01.northstar.net', 'site-gru', 'Edge Router', '203.0.113.81', 'healthy', 118, 31],
  ['dev-sin-tr01', 'sin-tr01.northstar.net', 'site-sin', 'Transit Router', '192.0.2.91', 'warning', 168, 72],
  ['dev-sin-lb01', 'sin-lb01.northstar.net', 'site-sin', 'Load Balancer', '192.0.2.94', 'healthy', 1, 49],
] as const;

export const DEMO_DEVICES = deviceRows.map(([id, hostname, site_id, role, ip, status, latency_ms, cpu_pct], index) => ({
  id,
  hostname,
  site_id,
  role,
  ip,
  mac: `00:1a:2b:3c:4d:${String(index + 1).padStart(2, '0')}`,
  interface: index % 2 === 0 ? 'xe-0/0/1' : 'eth0',
  mtu: index % 2 === 0 ? 9000 : 1500,
  speed: index === 10 ? '100 Gbps' : '40 Gbps',
  latency_ms,
  status,
  cpu_pct,
  mem_pct: Math.min(cpu_pct - 8, 88),
  availability: status === 'degraded' ? 98.42 : status === 'warning' ? 99.48 : 99.97,
  rx_bytes: `${42 + index * 7}.2 GB`,
  tx_bytes: `${39 + index * 6}.8 GB`,
}));

export const DEMO_LINKS = [
  { id: 'lnk-fra-nbo', source_id: 'dev-fra-cr01', target_id: 'dev-nbo-cr01', link_type: 'PHYSICAL', bandwidth: '40 Gbps', latency_ms: 142, status: 'DEGRADED' },
  { id: 'lnk-nbo-sw', source_id: 'dev-nbo-cr01', target_id: 'dev-nbo-sw02', link_type: 'PHYSICAL', bandwidth: '20 Gbps', latency_ms: 2, status: 'DEGRADED' },
  { id: 'lnk-nbo-fw', source_id: 'dev-nbo-cr01', target_id: 'dev-nbo-fw01', link_type: 'PHYSICAL', bandwidth: '20 Gbps', latency_ms: 1, status: 'HEALTHY' },
  { id: 'lnk-sin-fra', source_id: 'dev-sin-tr01', target_id: 'dev-fra-cr01', link_type: 'PHYSICAL', bandwidth: '100 Gbps', latency_ms: 168, status: 'DEGRADED' },
  { id: 'lnk-sin-lb', source_id: 'dev-sin-tr01', target_id: 'dev-sin-lb01', link_type: 'PHYSICAL', bandwidth: '40 Gbps', latency_ms: 1, status: 'HEALTHY' },
  { id: 'lnk-fra-fw', source_id: 'dev-fra-cr01', target_id: 'dev-fra-fw01', link_type: 'PHYSICAL', bandwidth: '100 Gbps', latency_ms: 1, status: 'HEALTHY' },
  { id: 'lnk-lon-fra', source_id: 'dev-lon-cr01', target_id: 'dev-fra-cr01', link_type: 'PHYSICAL', bandwidth: '100 Gbps', latency_ms: 14, status: 'HEALTHY' },
  { id: 'lnk-iad-gru', source_id: 'dev-iad-cr01', target_id: 'dev-gru-er01', link_type: 'PHYSICAL', bandwidth: '40 Gbps', latency_ms: 118, status: 'HEALTHY' },
  { id: 'lnk-sin-nbo', source_id: 'dev-sin-tr01', target_id: 'dev-nbo-cr01', link_type: 'PHYSICAL', bandwidth: '20 Gbps', latency_ms: 114, status: 'HEALTHY' },
] as const;

const sensorRows = [
  ['agt-nbo-01', 'agt-nbo-01 (NetProbe)', 'agent', 'site-nbo', 'dev-nbo-cr01', 'DISCONNECTED', 'MISSING (47m)', 47, 0, 100],
  ['sen-nbo-flow01', 'sen-nbo-flow01 (Flow Collector)', 'sensor', 'site-nbo', 'dev-nbo-sw02', 'DEGRADED', 'DELAYED (42s)', 0.7, 78, 88],
  ['sen-sin-01', 'sen-sin-01 (Latency Probe)', 'sensor', 'site-sin', 'dev-sin-tr01', 'WARNING', 'OK (5s)', 0.08, 34, 25],
  ['sen-fra-01', 'sen-fra-01 (Optical Sensor)', 'sensor', 'site-fra', 'dev-fra-cr01', 'ONLINE', 'OK (3s)', 0.05, 28, 18],
  ['agt-fra-02', 'agt-fra-02 (NetProbe)', 'agent', 'site-fra', 'dev-fra-fw01', 'ONLINE', 'OK (4s)', 0.04, 31, 22],
  ['agt-iad-01', 'agt-iad-01 (Cloud Agent)', 'agent', 'site-iad', 'dev-iad-gw01', 'ONLINE', 'OK (2s)', 0.06, 36, 19],
  ['agt-gru-01', 'agt-gru-01 (NetProbe)', 'agent', 'site-gru', 'dev-gru-er01', 'ONLINE', 'OK (6s)', 0.03, 22, 12],
  ['agt-lon-01', 'agt-lon-01 (NetProbe)', 'agent', 'site-lon', 'dev-lon-cr01', 'ONLINE', 'OK (3s)', 0.05, 27, 16],
] as const;

export const DEMO_SENSORS = sensorRows.map(([id, name, kind, site_id, device_id, status, heartbeat, rate, cpu_pct, ring_buffer_pct], index) => ({
  id,
  name,
  kind,
  site_id,
  device_id,
  status,
  heartbeat,
  interface: index % 2 === 0 ? 'eth0' : 'eth1',
  collection_rate: `${rate}k eps`,
  drop_rate: index === 1 ? '12.4%' : index === 0 ? '100%' : '0.0%',
  cpu_pct,
  ring_buffer_pct,
  last_heartbeat: minutesAgo(index === 0 ? 47 : index === 1 ? 1 : 0),
  version: index < 2 ? '3.8.2' : '2.5.0',
  deployment: kind === 'agent' ? 'On-Prem VM / managed agent' : 'Hardware / container sensor',
}));

export const DEMO_OBSERVATIONS = [
  { id: 'obs-01', title: 'Packet loss spike (4.8%) on FRA-01 ⇄ NBO-01', summary: 'Sustained egress drops detected on the primary uplink.', protocol: 'Packet Loss', device_id: 'dev-nbo-cr01', observed_at: minutesAgo(52), severity: 'CRITICAL', value: '4.8%', baseline: '0.2%' },
  { id: 'obs-02', title: 'BGP session flap count elevated (14 flaps / 30m)', summary: 'Intermittent prefix withdrawals coinciding with config drift.', protocol: 'BGP Stability', device_id: 'dev-nbo-cr01', observed_at: minutesAgo(49), severity: 'CRITICAL', value: '14 flaps', baseline: '0 flaps' },
  { id: 'obs-03', title: 'Telemetry heartbeat missing from agt-nbo-01', summary: 'No heartbeat received for 47 minutes.', protocol: 'Heartbeat Gap', device_id: 'agt-nbo-01', observed_at: minutesAgo(47), severity: 'CRITICAL', value: '47 min', baseline: '<15 sec' },
  { id: 'obs-04', title: 'Switch buffer queue drops on nbo-sw02', summary: 'Downstream bursts waiting for the degraded core uplink.', protocol: 'Queue Drops', device_id: 'dev-nbo-sw02', observed_at: minutesAgo(31), severity: 'WARNING', value: '1.9%', baseline: '0.05%' },
  { id: 'obs-05', title: 'Elevated RTT & jitter on SIN-01 ⇄ FRA-01', summary: 'Transit demand is driving jitter warnings.', protocol: 'Latency RTT', device_id: 'dev-sin-tr01', observed_at: minutesAgo(28), severity: 'WARNING', value: '168 ms', baseline: '144 ms' },
  { id: 'obs-06', title: 'Flow collector buffer saturation (88%)', summary: 'Retransmission storms are increasing IPFIX volume.', protocol: 'Sensor Drop Rate', device_id: 'sen-nbo-flow01', observed_at: minutesAgo(14), severity: 'HIGH', value: '12.4%', baseline: '0.0%' },
] as const;

export const DEMO_ANOMALIES = [
  { id: 'anom-01', title: 'Core CPU elevated on nbo-cr01 (86%)', severity: 'HIGH', metric: 'CPU Utilization', deviation: '86% / 36% baseline', device_id: 'dev-nbo-cr01', detected_at: minutesAgo(18) },
  { id: 'anom-02', title: 'SIN transit utilization near capacity', severity: 'WARNING', metric: 'Link Utilization', deviation: '84% / 60% baseline', device_id: 'dev-sin-tr01', detected_at: minutesAgo(28) },
] as const;

export const DEMO_INCIDENTS: SharedIncident[] = [
  {
    id: 'INC-2026-4091',
    org_id: 'northstar-demo',
    title: 'Nairobi Core Uplink Packet Loss, BGP Instability & Lost Agent Telemetry',
    severity: 'CRITICAL',
    state: 'ACTIVE_RESPONSE',
    declared_by: 'NetVerse Alerting',
    assigned_to: 'M. Chen / Shared NOC Desk',
    affected_devices: ['dev-nbo-cr01', 'dev-nbo-sw02'],
    investigation_ids: ['inv-2026-021'],
    provenance: 'SIMULATION',
    declared_at: minutesAgo(50),
    updated_at: minutesAgo(9),
  },
  {
    id: 'INC-2026-4088',
    org_id: 'northstar-demo',
    title: 'APAC Transit Saturation & Elevated Latency on SIN-01 ⇄ FRA-01',
    severity: 'HIGH',
    state: 'MONITORING',
    declared_by: 'NetVerse Alerting',
    assigned_to: 'S. Patel / Shared NOC Desk',
    affected_devices: ['dev-sin-tr01'],
    investigation_ids: ['inv-2026-018'],
    provenance: 'SIMULATION',
    declared_at: minutesAgo(135),
    updated_at: minutesAgo(25),
  },
];

export const DEMO_INCIDENT_TIMELINES: Record<string, IncidentTimelineEntry[]> = {
  'INC-2026-4091': [
    { id: 'tl-4091-1', actor_id: 'M. Chen', actor_role: 'network_admin', action: 'INVESTIGATION_UPDATED', detail: 'Correlated BGP flap start with cfg-nbo-bgp-04 drift window.', timestamp: minutesAgo(9) },
    { id: 'tl-4091-2', actor_id: 'Shared NOC', actor_role: 'operations', action: 'BACKUP_PATH_VERIFIED', detail: 'Confirmed the SIN-01 ⇄ NBO-01 backup path remains available.', timestamp: minutesAgo(27) },
    { id: 'tl-4091-3', actor_id: 'NetVerse Alerting', actor_role: 'system', action: 'DECLARED', detail: 'Incident opened after packet loss exceeded the 3% threshold.', timestamp: minutesAgo(50) },
  ],
  'INC-2026-4088': [
    { id: 'tl-4088-1', actor_id: 'S. Patel', actor_role: 'network_admin', action: 'UPDATE_POSTED', detail: 'ECMP weighting proposal is queued for peer review.', timestamp: minutesAgo(25) },
    { id: 'tl-4088-2', actor_id: 'NetVerse Alerting', actor_role: 'system', action: 'DECLARED', detail: 'Latency exceeded the 160ms warning threshold.', timestamp: minutesAgo(135) },
  ],
};

export const DEMO_AUDIT = [
  { record_id: 'aud-01', actor_uid: 'M. Chen', action: 'Updated INC-2026-4091 investigation notes', target: 'INC-2026-4091', outcome: 'SUCCESS', is_simulation: true, evidence_ids: ['obs-01'], timestamp: minutesAgo(9), metadata: { category: 'incident' } },
  { record_id: 'aud-02', actor_uid: 'automation-sync', action: 'Configuration drift detected on cfg-nbo-bgp-04', target: 'cfg-nbo-bgp-04 (nbo-cr01)', outcome: 'WARNING', is_simulation: true, evidence_ids: ['obs-02'], timestamp: minutesAgo(62), metadata: { category: 'config' } },
  { record_id: 'aud-03', actor_uid: 'NetVerse Alerting', action: 'Marked agent agt-nbo-01 disconnected', target: 'agt-nbo-01', outcome: 'WARNING', is_simulation: true, evidence_ids: ['obs-03'], timestamp: minutesAgo(47), metadata: { category: 'sensor' } },
  { record_id: 'aud-04', actor_uid: 'NetVerse Alerting', action: 'Declared incident INC-2026-4091 (P1 Critical)', target: 'INC-2026-4091', outcome: 'SUCCESS', is_simulation: true, evidence_ids: ['obs-01'], timestamp: minutesAgo(50), metadata: { category: 'incident' } },
  { record_id: 'aud-05', actor_uid: 'S. Patel', action: 'Submitted draft cfg-sin-ecmp-02 for review', target: 'cfg-sin-ecmp-02', outcome: 'SUCCESS', is_simulation: true, evidence_ids: [], timestamp: minutesAgo(40), metadata: { category: 'config' } },
  { record_id: 'aud-06', actor_uid: 'S. Patel', action: 'Posted update to INC-2026-4088', target: 'INC-2026-4088', outcome: 'SUCCESS', is_simulation: true, evidence_ids: [], timestamp: minutesAgo(25), metadata: { category: 'incident' } },
  { record_id: 'aud-07', actor_uid: 'NetVerse Alerting', action: 'Sensor degradation flagged: sen-nbo-flow01', target: 'sen-nbo-flow01', outcome: 'WARNING', is_simulation: true, evidence_ids: ['obs-06'], timestamp: minutesAgo(14), metadata: { category: 'sensor' } },
  { record_id: 'aud-08', actor_uid: 'R. Alvarez', action: 'Restored baseline ACL cfg-iad-acl-03', target: 'cfg-iad-acl-03', outcome: 'SUCCESS', is_simulation: true, evidence_ids: [], timestamp: minutesAgo(360), metadata: { category: 'config' } },
] as const;

export const DEMO_COMMAND_SUMMARY = {
  kpis: {
    total_devices: DEMO_DEVICES.length,
    total_sensors: DEMO_SENSORS.length,
    degraded_sensors: DEMO_SENSORS.filter((sensor) => ['DEGRADED', 'DISCONNECTED', 'WARNING'].includes(sensor.status)).length,
    active_incidents: DEMO_INCIDENTS.length,
    audit_events: DEMO_AUDIT.length,
  },
  active_incidents: DEMO_INCIDENTS.map(({ id, title, severity, state }) => ({
    id,
    title,
    severity,
    status: state,
  })),
  recent_audit: DEMO_AUDIT.slice(0, 4).map(({ record_id, action, actor_uid, timestamp }) => ({
    id: record_id,
    action,
    actor: actor_uid,
    timestamp,
  })),
};
