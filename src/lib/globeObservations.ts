import type { NetworkLog } from './logsApi';
import type { Device } from './deviceApi';
import type { ThreatEvent } from './websocketClient';

export type ObservationKind = 'threat' | 'network' | 'device';
export type ObservationSource = 'live-stream' | 'historical-log' | 'device-registry';

export interface GlobeObservation {
  id: string;
  kind: ObservationKind;
  source: ObservationSource;
  observedAt: string | null;
  label: string;
  severity: string | null;
  sourceIp: string | null;
  sourceCountry: string | null;
  sourceLat: number | null;
  sourceLon: number | null;
  targetIp: string | null;
  targetCountry: string | null;
  targetLat: number | null;
  targetLon: number | null;
  evidence: Record<string, unknown>;
}

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  return value && typeof value === 'object' ? value as UnknownRecord : {};
}

function stringValue(...values: unknown[]): string | null {
  const found = values.find((value) => typeof value === 'string' && value.trim().length > 0);
  return typeof found === 'string' ? found : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function coordinate(value: unknown, min: number, max: number): number | null {
  const parsed = numberValue(value);
  return parsed !== null && parsed >= min && parsed <= max ? parsed : null;
}

function observedTime(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      const date = new Date(value < 1e12 ? value * 1000 : value);
      if (!Number.isNaN(date.getTime())) return date.toISOString();
    }
    if (typeof value === 'string' && value.trim()) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) return date.toISOString();
    }
  }
  return null;
}

export function adaptThreatObservation(input: unknown, fallbackTimestamp?: number): GlobeObservation | null {
  const event = record(input);
  const data = record(event.data);
  const value = Object.keys(data).length ? data : event;
  const id = stringValue(value.id, value.event_id);
  if (!id) return null;

  return {
    id,
    kind: 'threat',
    source: 'live-stream',
    observedAt: observedTime(value.timestamp, event.timestamp, fallbackTimestamp),
    label: stringValue(value.description, value.type, value.event_type) ?? 'Threat observation',
    severity: stringValue(value.severity, value.threat_level),
    sourceIp: stringValue(value.source_ip, value.src_ip),
    sourceCountry: stringValue(value.source_country, value.source_country_code),
    sourceLat: coordinate(value.source_lat ?? value.src_lat, -90, 90),
    sourceLon: coordinate(value.source_lon ?? value.src_lon, -180, 180),
    targetIp: stringValue(value.target_ip, value.dest_ip, value.dst_ip),
    targetCountry: stringValue(value.target_country, value.dest_country),
    targetLat: coordinate(value.target_lat ?? value.dest_lat, -90, 90),
    targetLon: coordinate(value.target_lon ?? value.dest_lon, -180, 180),
    evidence: { ...value },
  };
}

export function adaptNetworkLogObservation(log: NetworkLog): GlobeObservation {
  const row = log as NetworkLog & UnknownRecord;
  return {
    id: String(row.id ?? `${row.timestamp ?? 'log'}-${row.source_ip ?? 'unknown'}-${row.dest_ip ?? 'unknown'}`),
    kind: 'network',
    source: 'historical-log',
    observedAt: observedTime(row.timestamp),
    label: `${String(row.protocol ?? 'Network')} traffic`,
    severity: null,
    sourceIp: stringValue(row.source_ip),
    sourceCountry: null,
    sourceLat: null,
    sourceLon: null,
    targetIp: stringValue(row.dest_ip),
    targetCountry: null,
    targetLat: null,
    targetLon: null,
    evidence: { ...row },
  };
}

export function adaptDeviceObservation(device: Device): GlobeObservation {
  const row = device as Device & UnknownRecord;
  return {
    id: String(row.device_id ?? row.id ?? row.primary_mac ?? row.mac ?? row.ip),
    kind: 'device',
    source: 'device-registry',
    observedAt: observedTime(row.last_seen, row.observed_at),
    label: stringValue(row.hostname, row.name, row.vendor) ?? 'Discovered device',
    severity: null,
    sourceIp: stringValue(
      row.ip,
      Array.isArray(row.known_ips) ? row.known_ips[0] : null
    ),
    sourceCountry: null,
    sourceLat: null,
    sourceLon: null,
    targetIp: null,
    targetCountry: null,
    targetLat: null,
    targetLon: null,
    evidence: { ...row },
  };
}

export function adaptThreatEvent(event: ThreatEvent, timestamp?: number): GlobeObservation | null {
  return adaptThreatObservation(event, timestamp);
}
