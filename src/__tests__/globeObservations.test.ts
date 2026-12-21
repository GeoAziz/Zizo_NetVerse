import {
  adaptDeviceObservation,
  adaptNetworkLogObservation,
  adaptThreatObservation,
} from '@/lib/globeObservations';

describe('canonical globe observation adapters', () => {
  it('normalizes live threat payloads and rejects invalid coordinates', () => {
    const observation = adaptThreatObservation({
      id: 'threat-1',
      type: 'scan',
      severity: 'high',
      source_ip: '192.0.2.10',
      source_lat: 95,
      source_lon: -122,
      target_ip: '198.51.100.20',
      target_lat: 37,
      target_lon: -122,
      timestamp: 1_800_000_000,
    });

    expect(observation).toMatchObject({
      id: 'threat-1',
      kind: 'threat',
      source: 'live-stream',
      sourceIp: '192.0.2.10',
      sourceLat: null,
      sourceLon: -122,
      targetIp: '198.51.100.20',
      targetLat: 37,
    });
    expect(observation?.observedAt).toBe(new Date(1_800_000_000_000).toISOString());
  });

  it('adapts historical logs without inventing geographic evidence', () => {
    const observation = adaptNetworkLogObservation({
      id: 'log-1',
      timestamp: '2026-01-01T00:00:00Z',
      protocol: 'TCP',
      source_ip: '10.0.0.2',
      source_port: 1234,
      dest_ip: '10.0.0.3',
      dest_port: 443,
      action: 'allow',
      bytes_sent: 50,
      bytes_received: 100,
    });

    expect(observation).toMatchObject({
      id: 'log-1',
      kind: 'network',
      source: 'historical-log',
      sourceLat: null,
      sourceLon: null,
      targetLat: null,
      targetLon: null,
    });
    expect(observation.evidence.dest_port).toBe(443);
  });

  it('adapts registry records using backend device identity fields', () => {
    const observation = adaptDeviceObservation({
      device_id: 'device-1',
      primary_mac: '00:11:22:33:44:55',
      known_ips: ['192.168.1.10'],
      hostname: 'gateway',
      first_seen: '2026-01-01T00:00:00Z',
      last_seen: '2026-01-02T00:00:00Z',
    } as never);

    expect(observation).toMatchObject({
      id: 'device-1',
      kind: 'device',
      source: 'device-registry',
      label: 'gateway',
      sourceIp: '192.168.1.10',
      sourceLat: null,
    });
  });

  it('ignores malformed threat messages without a stable identifier', () => {
    expect(adaptThreatObservation({ type: 'scan', source_ip: '192.0.2.1' })).toBeNull();
  });
});
