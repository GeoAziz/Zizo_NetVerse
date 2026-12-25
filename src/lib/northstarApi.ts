import { apiClient } from '@/lib/apiClient';

export interface CommandSummaryResponse {
  org_id: string;
  site_id: string;
  kpis: {
    total_devices: number;
    total_sensors: number;
    degraded_sensors: number;
    active_incidents: number;
    audit_events: number;
  };
  active_incidents: Array<{
    id: string;
    title: string;
    severity: string;
    status: string;
  }>;
  recent_audit: Array<{
    id: string;
    action: string;
    actor: string;
    timestamp: string;
  }>;
}

export interface SearchResultGroup {
  id: string;
  label: string;
  type: 'device' | 'sensor' | 'incident' | 'audit';
}

export interface GlobalSearchResponse {
  devices: SearchResultGroup[];
  sensors: SearchResultGroup[];
  incidents: SearchResultGroup[];
  audit: SearchResultGroup[];
}

export async function getCommandSummary(siteId?: string): Promise<CommandSummaryResponse> {
  const params = siteId && siteId !== 'all' ? { site_id: siteId } : {};
  const { data } = await apiClient.get<CommandSummaryResponse>('/command/summary', { params });
  return data;
}

export async function globalSearch(q: string): Promise<GlobalSearchResponse> {
  const { data } = await apiClient.get<GlobalSearchResponse>('/search', { params: { q } });
  return data;
}

export async function listOperationsDevices(siteId?: string): Promise<Array<Record<string, unknown>>> {
  const params = siteId && siteId !== 'all' ? { site_id: siteId } : {};
  const { data } = await apiClient.get<Array<Record<string, unknown>>>('/operations/devices', { params });
  return data ?? [];
}

export async function listOperationsSensors(siteId?: string): Promise<Array<Record<string, unknown>>> {
  const params = siteId && siteId !== 'all' ? { site_id: siteId } : {};
  const { data } = await apiClient.get<Array<Record<string, unknown>>>('/operations/sensors', { params });
  return data ?? [];
}

export async function listOperationsLinks(): Promise<Array<Record<string, unknown>>> {
  const { data } = await apiClient.get<Array<Record<string, unknown>>>('/operations/links');
  return data ?? [];
}

export async function listAnalysisObservations(): Promise<Array<Record<string, unknown>>> {
  const { data } = await apiClient.get<Array<Record<string, unknown>>>('/analysis/observations');
  return data ?? [];
}

export async function listAnalysisAnomalies(): Promise<Array<Record<string, unknown>>> {
  const { data } = await apiClient.get<Array<Record<string, unknown>>>('/analysis/anomalies');
  return data ?? [];
}
