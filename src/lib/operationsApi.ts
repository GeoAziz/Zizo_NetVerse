import { apiClient } from './apiClient';
import { ProvenanceState } from './constants';

export interface DependencyHealth {
  name: string;
  status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE';
  latency_ms?: number;
  detail?: string;
}

export interface OperationsHealth {
  org_id: string;
  checked_at: string;
  provenance: ProvenanceState;
  core_stores: DependencyHealth[];
  sensors_online: number;
  sensors_total: number;
  collection_status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE';
}

export interface SensorSummary {
  id: string;
  org_id: string;
  name: string;
  interface: string;
  status: 'ONLINE' | 'DEGRADED' | 'RESTARTING' | 'OFFLINE';
  cpu_pct: number;
  ring_buffer_pct: number;
  provenance: ProvenanceState;
  last_heartbeat: string;
}

export interface CaptureState {
  org_id: string;
  running: boolean;
  interface: string;
  bpf_filter: string;
  pps: number;
  mbps: number;
  packets_captured: number;
  packets_dropped: number;
  provenance: ProvenanceState;
  updated_at: string;
}

export interface NetworkDevice {
  id: string;
  org_id: string;
  hostname: string;
  role: string;
  interface: string;
  ip: string;
  mac: string;
  mtu: number;
  speed: string;
  latency_ms: number;
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  rx_bytes: string;
  tx_bytes: string;
  provenance: ProvenanceState;
}

export interface NetworkLink {
  id: string;
  org_id: string;
  source_id: string;
  target_id: string;
  link_type: 'PHYSICAL' | 'LOGICAL' | 'SPAN';
  bandwidth: string;
  latency_ms: number;
  status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  provenance: ProvenanceState;
}

export interface DiagnosticResult {
  device_id: string;
  action: string;
  success: boolean;
  output: string;
  executed_at: string;
}

export const operationsApi = {
  getHealth: () => apiClient.get<OperationsHealth>('/operations/health').then((r) => r.data),
  listSensors: () => apiClient.get<SensorSummary[]>('/operations/sensors').then((r) => r.data),
  restartSensor: (id: string) => apiClient.post<SensorSummary>(`/operations/sensors/${id}/restart`, {}).then((r) => r.data),
  getCapture: () => apiClient.get<CaptureState>('/operations/capture').then((r) => r.data),
  startCapture: (iface: string, bpf_filter: string) =>
    apiClient.post<CaptureState>('/operations/capture/start', { interface: iface, bpf_filter }).then((r) => r.data),
  stopCapture: () => apiClient.post<CaptureState>('/operations/capture/stop', {}).then((r) => r.data),
  listDevices: () => apiClient.get<NetworkDevice[]>('/operations/devices').then((r) => r.data),
  pingDevice: (id: string) => apiClient.post<DiagnosticResult>(`/operations/devices/${id}/ping`, {}).then((r) => r.data),
  bounceDevice: (id: string) => apiClient.post<DiagnosticResult>(`/operations/devices/${id}/bounce`, {}).then((r) => r.data),
  listLinks: () => apiClient.get<NetworkLink[]>('/operations/links').then((r) => r.data),
};
