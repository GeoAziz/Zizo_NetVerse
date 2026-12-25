import { apiClient } from './apiClient';
import { ProvenanceState } from './constants';

export type IncidentLifecycleState =
  | 'DECLARED'
  | 'ACKNOWLEDGED'
  | 'ACTIVE_RESPONSE'
  | 'MONITORING'
  | 'RESOLVED'
  | 'CLOSED';

export interface SharedIncident {
  id: string;
  org_id: string;
  title: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  state: IncidentLifecycleState;
  declared_by: string;
  assigned_to?: string | null;
  affected_devices: string[];
  investigation_ids: string[];
  provenance: ProvenanceState;
  declared_at: string;
  updated_at: string;
}

export interface IncidentTimelineEntry {
  id: string;
  actor_id: string;
  actor_role: string;
  action: string;
  detail: string;
  timestamp: string;
}

export const sharedIncidentsApi = {
  list: () => apiClient.get<SharedIncident[]>('/shared-incidents/'),
  get: (id: string) => apiClient.get<SharedIncident>(`/shared-incidents/${id}`),
  transition: (id: string, target_state: IncidentLifecycleState, note: string) =>
    apiClient.post<SharedIncident>(`/shared-incidents/${id}/transition`, { target_state, note }),
  timeline: (id: string) => apiClient.get<IncidentTimelineEntry[]>(`/shared-incidents/${id}/timeline`),
};
