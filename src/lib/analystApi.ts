import { apiClient, handleApiCall } from '@/lib/apiClient';

export interface ObservationItem {
  id: string;
  title?: string;
  summary?: string;
  severity?: string;
  site_id?: string;
  confidence?: number;
}

export async function listObservations(): Promise<ObservationItem[]> {
  return handleApiCall(apiClient.get<ObservationItem[]>('/analysis/observations'));
}

export async function acknowledgeObservations(ids: string[]): Promise<{ acknowledged: string[] }> {
  return handleApiCall(
    apiClient.post<{ acknowledged: string[] }>('/analysis/observations/acknowledge', { ids })
  );
}

export async function listInvestigations(): Promise<Array<Record<string, unknown>>> {
  const res = await handleApiCall(
    apiClient.get<Array<Record<string, unknown>>>('/analysis/investigations')
  );
  return res ?? [];
}

export async function listCorrelations(): Promise<Array<Record<string, unknown>>> {
  return handleApiCall(apiClient.get<Array<Record<string, unknown>>>('/analysis/correlations'));
}
