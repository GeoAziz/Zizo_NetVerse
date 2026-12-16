import * as THREE from 'three';

export type PocMode = 'threat' | 'netops' | 'incident';
export type ArcRendererType = 'line_segments' | 'instanced_tubes';

export interface PocEndpoint {
  id: number;
  lat: number | null;
  lon: number | null;
  position: THREE.Vector3 | null;
  severity: 'low' | 'medium' | 'high' | 'critical';
  protocol: 'TCP' | 'UDP' | 'DNS' | 'HTTPS';
  isIncident: boolean;
  clusterId: number;
}

export interface PocArc {
  id: number;
  srcIdx: number;
  dstIdx: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  protocol: 'TCP' | 'UDP' | 'DNS' | 'HTTPS';
  volume: number;
}

// Deterministic Mulberry32 PRNG
function createRng(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Generates deterministic fixtures with uniform spherical distribution,
 * dense clusters, short/long arcs, repeated flows, and missing-geo records.
 */
export function generatePocFixtures(count: number, radius = 10, seed = 42): {
  endpoints: PocEndpoint[];
  arcs: PocArc[];
  missingGeoCount: number;
} {
  const rng = createRng(seed);
  const severities: PocEndpoint['severity'][] = ['low', 'medium', 'high', 'critical'];
  const protocols: PocEndpoint['protocol'][] = ['TCP', 'UDP', 'DNS', 'HTTPS'];
  const endpoints: PocEndpoint[] = [];
  let missingGeoCount = 0;

  for (let i = 0; i < count; i++) {
    // 3% missing geolocation (preserved in data, omitted from 3D)
    if (i % 33 === 0) {
      missingGeoCount++;
      endpoints.push({
        id: i,
        lat: null,
        lon: null,
        position: null,
        severity: severities[i % 4],
        protocol: protocols[i % 4],
        isIncident: i % 20 === 0,
        clusterId: -1,
      });
      continue;
    }

    // Uniform spherical distribution: lat = asin(2u - 1)
    const u = rng();
    const v = rng();
    const lat = (Math.asin(2 * u - 1) * 180) / Math.PI;
    const lon = v * 360 - 180;

    endpoints.push({
      id: i,
      lat,
      lon,
      position: latLonToVec3(lat, lon, radius + 0.08),
      severity: severities[Math.floor(rng() * 4)],
      protocol: protocols[Math.floor(rng() * 4)],
      isIncident: i % 25 === 0,
      clusterId: i % 12,
    });
  }

  const validIndices = endpoints.filter((e) => e.position !== null).map((e) => e.id);
  const arcs: PocArc[] = [];
  for (let a = 0; a < count; a++) {
    const srcIdx = validIndices[a % validIndices.length];
    // Mix short (nearby index) and long (distant index) connections
    const offset = a % 2 === 0 ? 1 : Math.floor(validIndices.length / 3);
    const dstIdx = validIndices[(a + offset) % validIndices.length];
    arcs.push({
      id: a,
      srcIdx,
      dstIdx,
      severity: endpoints[srcIdx].severity,
      protocol: endpoints[srcIdx].protocol,
      volume: Math.floor(rng() * 1000) + 10,
    });
  }

  return { endpoints, arcs, missingGeoCount };
}
