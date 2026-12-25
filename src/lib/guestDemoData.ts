export const GUEST_REGIONS = [
  { id: 'AF-EAST', name: 'Africa East', pops: 1, health: 'Degraded (NBO-01)', lat: -1.29, lon: 36.82 },
  { id: 'EU-CENTRAL', name: 'Europe Central', pops: 1, health: 'Healthy (FRA-01)', lat: 50.11, lon: 8.68 },
  { id: 'AP-SOUTH', name: 'Asia-Pacific South', pops: 1, health: 'Healthy (SIN-01)', lat: 1.35, lon: 103.82 },
  { id: 'US-EAST', name: 'North America East', pops: 1, health: 'Healthy (IAD-01)', lat: 38.9, lon: -77.04 },
  { id: 'SA-EAST', name: 'South America East', pops: 1, health: 'Maintenance (GRU-01)', lat: -23.55, lon: -46.63 },
];

export const GUEST_COMMUNITIES = [
  { id: 'COM-01', name: 'AF-EAST Peering Forum', members: 142, region: 'Africa East', topic: 'BGP & IXP Resilience' },
  { id: 'COM-02', name: 'Open Telemetry Working Group', members: 89, region: 'Global', topic: 'gNMI & Synthetic Probes' },
  { id: 'COM-03', name: 'Subsea Cable & Latency Guild', members: 64, region: 'Global', topic: 'Optical Diversity' },
];

export const GUEST_ADVISORIES = [
  { id: 'PUB-ADV-01', title: 'AF-EAST Transit Degradation', severity: 'high', region: 'AF-EAST', summary: 'Elevated packet loss (4.8%) on NBO-01 primary peering.' },
  { id: 'PUB-ADV-02', title: 'GRU-01 Scheduled Optical Maintenance', severity: 'low', region: 'SA-EAST', summary: 'Planned subsea fiber splice; traffic rerouted via IAD-01.' },
];

export const GUEST_OPPORTUNITIES = [
  { id: 'OPP-01', title: 'Subsea Fiber Diversity Grant — Mombasa/Nairobi', type: 'Grant', deadline: '2027-01-15', budget: '$250,000' },
  { id: 'OPP-02', title: 'Open-Source BGP Anomaly Dataset Challenge', type: 'RFP', deadline: '2027-02-01', budget: '$50,000' },
];

export const GUEST_PUBLIC_APIS = [
  { id: 'api-status', name: 'Public PoP Status API', method: 'GET', path: '/api/v1/guest/explore', rateLimit: '60 req/min', sample: '{ "regions": ["AF-EAST", "EU-CENTRAL"], "publicPoPs": 5 }' },
  { id: 'api-advisories', name: 'Open Advisories Feed', method: 'GET', path: '/api/v1/guest/intelligence', rateLimit: '120 req/min', sample: '{ "advisories": [{ "id": "PUB-ADV-01", "severity": "high" }] }' },
  { id: 'api-opps', name: 'Opportunities & Grants API', method: 'GET', path: '/api/v1/guest/opportunities', rateLimit: '60 req/min', sample: '[{ "id": "OPP-01", "type": "Grant", "budget": "$250,000" }]' },
];

export const GUEST_TOPICS = [
  { id: 'top-bgp', label: 'BGP & Peering Advisories' },
  { id: 'top-subsea', label: 'Subsea Cable Maintenance' },
  { id: 'top-grants', label: 'Open Grants & RFPs' },
  { id: 'top-api', label: 'Developer API Changelog' },
];
