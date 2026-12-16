import type { InspectionEntity } from '@/components/shared/InspectionDrawer';

export interface ViewerAlertRecord {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  classification: string;
  source: string;
  target: string;
  feed: string;
  timestamp: string;
  status: 'open' | 'acknowledged' | 'resolved';
  provenance: 'simulated' | 'observed';
  summary: string;
}

export interface ViewerDeviceRecord {
  id: string;
  hostname: string;
  ip: string;
  segment: string;
  category: string;
  status: 'online' | 'idle' | 'alerting';
}

export interface ViewerIndicatorRecord {
  id: string;
  indicator: string;
  type: 'IP Address' | 'Domain' | 'File Hash';
  confidence: 'High' | 'Medium' | 'Low';
  feed: string;
  localMatch: boolean;
}

export interface ViewerFeedStatus {
  id: string;
  name: string;
  category: string;
  status: 'healthy' | 'degraded' | 'simulated';
  freshness: string;
  records: number;
}

export const VIEWER_DATASET_ID = 'ZNV-VIEWER-POC-001';

export const VIEWER_ALERTS: ViewerAlertRecord[] = [
  {
    id: 'ALT-101',
    severity: 'critical',
    title: 'Potential C2 Beaconing Pattern Detected',
    classification: 'Command & Control',
    source: '10.20.4.18 (WS-FIN-04)',
    target: '185.220.101.4:443',
    feed: 'ZNV-Heuristic-Core',
    timestamp: '2m ago',
    status: 'open',
    provenance: 'simulated',
    summary: 'Periodic 60s TLS heartbeat observed toward known Tor/exit relay range.',
  },
  {
    id: 'ALT-102',
    severity: 'high',
    title: 'Unusual Outbound DNS TXT Entropy',
    classification: 'Exfiltration / Tunneling',
    source: '10.20.2.42 (SRV-APP-02)',
    target: 'ns4.edge-sync-telemetry.net',
    feed: 'Passive-DNS-Sensor',
    timestamp: '14m ago',
    status: 'acknowledged',
    provenance: 'simulated',
    summary: 'High-entropy subdomain queries exceeding baseline p99 volume over 10-minute window.',
  },
  {
    id: 'ALT-103',
    severity: 'high',
    title: 'External Port Sweep Against Edge Gateway',
    classification: 'Reconnaissance',
    source: '91.240.118.172',
    target: '203.0.113.10 (GW-EDGE-01)',
    feed: 'Edge-FW-Telemetry',
    timestamp: '29m ago',
    status: 'open',
    provenance: 'simulated',
    summary: 'Sequential SYN probes across 42 TCP service ports blocked by perimeter policy.',
  },
  {
    id: 'ALT-104',
    severity: 'medium',
    title: 'SMB Lateral Enumeration Attempt',
    classification: 'Discovery',
    source: '10.20.4.31 (WS-ENG-11)',
    target: '10.20.1.10/24',
    feed: 'East-West-Flow',
    timestamp: '52m ago',
    status: 'acknowledged',
    provenance: 'simulated',
    summary: 'Unauthenticated SMB IPC$ share probes across internal server VLAN.',
  },
  {
    id: 'ALT-105',
    severity: 'low',
    title: 'New Endpoint Joined Guest Wireless VLAN',
    classification: 'Asset Inventory',
    source: '10.20.90.88',
    target: 'VLAN-90-GUEST',
    feed: 'DHCP-Passive-Watch',
    timestamp: '1h ago',
    status: 'resolved',
    provenance: 'simulated',
    summary: 'Unregistered MAC prefix observed on segmented guest network; isolated by default ACL.',
  },
];

export const VIEWER_DEVICES: ViewerDeviceRecord[] = [
  { id: 'DEV-01', hostname: 'GW-EDGE-01', ip: '203.0.113.10', segment: 'Perimeter', category: 'Firewall / Gateway', status: 'online' },
  { id: 'DEV-02', hostname: 'SRV-APP-02', ip: '10.20.2.42', segment: 'Prod-VLAN-20', category: 'Linux Server', status: 'alerting' },
  { id: 'DEV-03', hostname: 'WS-FIN-04', ip: '10.20.4.18', segment: 'Corp-VLAN-40', category: 'Workstation', status: 'alerting' },
  { id: 'DEV-04', hostname: 'WS-ENG-11', ip: '10.20.4.31', segment: 'Corp-VLAN-40', category: 'Workstation', status: 'online' },
  { id: 'DEV-05', hostname: 'DB-CORE-01', ip: '10.20.1.15', segment: 'Core-VLAN-10', category: 'Database Cluster', status: 'online' },
];

export const VIEWER_INDICATORS: ViewerIndicatorRecord[] = [
  { id: 'IOC-901', indicator: '185.220.101.4', type: 'IP Address', confidence: 'High', feed: 'Abuse.ch / Feodo', localMatch: true },
  { id: 'IOC-902', indicator: 'edge-sync-telemetry.net', type: 'Domain', confidence: 'High', feed: 'ZNV Threat Feed', localMatch: true },
  { id: 'IOC-903', indicator: '91.240.118.172', type: 'IP Address', confidence: 'Medium', feed: 'GreyNoise Mass-Scan', localMatch: true },
  { id: 'IOC-904', indicator: '44d88612fea8a8f36de82e1278abb02f', type: 'File Hash', confidence: 'Low', feed: 'MISP Community', localMatch: false },
];

export const VIEWER_FEEDS: ViewerFeedStatus[] = [
  { id: 'FD-1', name: 'Passive Flow Collector', category: 'East-West & North-South', status: 'simulated', freshness: '< 1m ago', records: 14820 },
  { id: 'FD-2', name: 'Threat Intel Aggregator', category: 'OSINT / Abuse.ch / MISP', status: 'healthy', freshness: '4m ago', records: 1240 },
  { id: 'FD-3', name: 'Passive DNS & TLS Metadata', category: 'Protocol Inspection', status: 'simulated', freshness: '1m ago', records: 6390 },
  { id: 'FD-4', name: 'Geo-IP & ASN Enrichment', category: 'Approximate MaxMind Demo', status: 'degraded', freshness: '18m ago', records: 842 },
];

export function alertToInspectionEntity(alert: ViewerAlertRecord): InspectionEntity {
  return {
    type: 'alert',
    id: alert.id,
    title: alert.title,
    provenance: alert.provenance,
    observedAt: alert.timestamp,
    attributes: {
      Severity: alert.severity.toUpperCase(),
      Status: alert.status,
      Classification: alert.classification,
      Source: alert.source,
      Target: alert.target,
      'Detection Feed': alert.feed,
      Summary: alert.summary,
      Dataset: VIEWER_DATASET_ID,
    },
  };
}

export function deviceToInspectionEntity(dev: ViewerDeviceRecord): InspectionEntity {
  return {
    type: 'device',
    id: dev.id,
    title: `${dev.hostname} (${dev.ip})`,
    provenance: 'simulated',
    observedAt: 'Active session',
    attributes: {
      Hostname: dev.hostname,
      'IP Address': dev.ip,
      Segment: dev.segment,
      Category: dev.category,
      Status: dev.status,
      Dataset: VIEWER_DATASET_ID,
    },
  };
}

export function indicatorToInspectionEntity(ioc: ViewerIndicatorRecord): InspectionEntity {
  return {
    type: 'endpoint',
    id: ioc.id,
    title: ioc.indicator,
    provenance: 'simulated',
    observedAt: 'Curated feed',
    attributes: {
      Indicator: ioc.indicator,
      Type: ioc.type,
      Confidence: ioc.confidence,
      'Source Feed': ioc.feed,
      'Observed Locally': ioc.localMatch ? 'Yes (Matched in POC)' : 'No local hits',
      Dataset: VIEWER_DATASET_ID,
    },
  };
}
