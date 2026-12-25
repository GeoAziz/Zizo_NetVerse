import { apiClient } from './apiClient';
import { ProvenanceState } from './constants';

export interface Observation {
  id: string;
  org_id: string;
  source: string;
  device_id: string;
  summary: string;
  protocol: string;
  observed_at: string;
  provenance: ProvenanceState;
}

export interface Anomaly {
  id: string;
  org_id: string;
  title: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  metric: string;
  deviation: string;
  device_id: string;
  detected_at: string;
  provenance: ProvenanceState;
}

export interface Investigation {
  id: string;
  org_id: string;
  title: string;
  scope: string;
  objective: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED';
  assigned_to: string;
  incident_id?: string | null;
  findings: string[];
  created_at: string;
  updated_at: string;
}

export interface EvidenceItem {
  id: string;
  org_id: string;
  investigation_id: string;
  source_ref: string;
  summary: string;
  submitted_by: string;
  collected_at: string;
  provenance: ProvenanceState;
}

export interface CorrelationRecord {
  id: string;
  org_id: string;
  source_ref: string;
  target_ref: string;
  method: 'DETERMINISTIC' | 'STATISTICAL' | 'AI_INFERRED';
  confidence: number;
  basis: string;
  provenance: ProvenanceState;
}

export interface FindingsBrief {
  org_id: string;
  generated_at: string;
  generated_by: string;
  open_investigations: number;
  active_anomalies: number;
  evidence_count: number;
  provenance: ProvenanceState;
  highlights: string[];
}

export const analysisApi = {
  listObservations: () => apiClient.get<Observation[]>('/analysis/observations').then((r) => r.data),
  listAnomalies: () => apiClient.get<Anomaly[]>('/analysis/anomalies').then((r) => r.data),
  listInvestigations: () => apiClient.get<Investigation[]>('/analysis/investigations').then((r) => r.data),
  createInvestigation: (title: string, scope: string, objective: string) =>
    apiClient.post<Investigation>('/analysis/investigations', { title, scope, objective }).then((r) => r.data),
  listEvidence: (invId: string) => apiClient.get<EvidenceItem[]>(`/analysis/investigations/${invId}/evidence`).then((r) => r.data),
  addEvidence: (invId: string, source_ref: string, summary: string) =>
    apiClient.post<EvidenceItem>(`/analysis/investigations/${invId}/evidence`, { source_ref, summary }).then((r) => r.data),
  listCorrelations: () => apiClient.get<CorrelationRecord[]>('/analysis/correlations').then((r) => r.data),
  exportBrief: () => apiClient.get<FindingsBrief>('/analysis/reports/brief').then((r) => r.data),
};
