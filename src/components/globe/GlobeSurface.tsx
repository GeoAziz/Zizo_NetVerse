'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CanvasVisibilityController } from '@/components/visualizations/CanvasVisibilityController';
import type { GlobeObservation } from '@/lib/globeObservations';
import { WorkstationMode } from './GlobeWorkstationProvider';

export type ViewProjection = 'globe' | 'flat';

export interface GlobeSurfaceHandle {
  exportImage: () => string | null;
}

interface GlobeSurfaceProps {
  events: GlobeObservation[];
  routeHops?: RouteHop[];
  mode: WorkstationMode;
  viewProjection: ViewProjection;
  selectedId: string | null;
  selectedHopId?: string | null;
  onSelect: (id: string | null) => void;
  onSelectHop?: (id: string | null) => void;
}

export interface RouteHop {
  id: string;
  hopNumber: number;
  ip: string | null;
  hostname: string | null;
  latitude: number | null;
  longitude: number | null;
  rttsMs: number[];
  packetLoss: number;
  status: string;
  confidence: string;
  geoRepresentation: string;
}

const RADIUS = 10;

function latLonToVec3(lat: number, lon: number, r: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

function getSeverityHex(severity: string | null | undefined, isSelected: boolean): number {
  if (isSelected) return 0xffffff;
  switch (severity) {
    case 'critical':
      return 0xef4444;
    case 'high':
      return 0xf97316;
    case 'medium':
      return 0xeab308;
    default:
      return 0x06b6d4;
  }
}

function R3FScene({
  events,
  routeHops,
  selectedId,
  selectedHopId,
  onSelect,
  onSelectHop,
  glRef,
}: {
  events: GlobeObservation[];
  routeHops: RouteHop[];
  selectedId: string | null;
  selectedHopId: string | null;
  onSelect: (id: string | null) => void;
  onSelectHop?: (id: string | null) => void;
  glRef: React.MutableRefObject<THREE.WebGLRenderer | null>;
}) {
  const { gl } = useThree();
  glRef.current = gl;

  const markerRef = useRef<THREE.InstancedMesh>(null);
  const geoEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          typeof e.sourceLat === 'number' &&
          typeof e.sourceLon === 'number'
      ),
    [events]
  );
  const mappedHops = useMemo(
    () => routeHops.filter((hop) => hop.latitude !== null && hop.longitude !== null),
    [routeHops]
  );

  const markerGeo = useMemo(() => new THREE.SphereGeometry(0.16, 10, 10), []);
  const markerMat = useMemo(() => new THREE.MeshBasicMaterial(), []);

  useEffect(() => {
    const mesh = markerRef.current;
    if (!mesh || geoEvents.length === 0) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    geoEvents.forEach((ev, i) => {
      const pos = latLonToVec3(ev.sourceLat!, ev.sourceLon!, RADIUS + 0.1);
      dummy.position.copy(pos);
      dummy.scale.setScalar(ev.id === selectedId ? 1.8 : 1.0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.setHex(getSeverityHex(ev.severity, ev.id === selectedId));
      mesh.setColorAt(i, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [geoEvents, selectedId]);

  const arcGeo = useMemo(() => {
    const validArcs = geoEvents.filter(
      (e) => typeof e.targetLat === 'number' && typeof e.targetLon === 'number'
    );
    const segments = 12;
    const positions = new Float32Array(validArcs.length * segments * 2 * 3);
    const colors = new Float32Array(validArcs.length * segments * 2 * 3);
    let idx = 0;

    validArcs.forEach((ev) => {
      const p1 = latLonToVec3(ev.sourceLat!, ev.sourceLon!, RADIUS + 0.1);
      const p2 = latLonToVec3(ev.targetLat!, ev.targetLon!, RADIUS + 0.1);
      const mid = p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + 2.2);
      const pts = new THREE.QuadraticBezierCurve3(p1, mid, p2).getPoints(segments);
      const c = new THREE.Color(getSeverityHex(ev.severity, ev.id === selectedId));
      for (let s = 0; s < segments; s++) {
        positions[idx * 3] = pts[s].x;
        positions[idx * 3 + 1] = pts[s].y;
        positions[idx * 3 + 2] = pts[s].z;
        colors[idx * 3] = c.r;
        colors[idx * 3 + 1] = c.g;
        colors[idx * 3 + 2] = c.b;
        idx++;
        positions[idx * 3] = pts[s + 1].x;
        positions[idx * 3 + 1] = pts[s + 1].y;
        positions[idx * 3 + 2] = pts[s + 1].z;
        colors[idx * 3] = c.r;
        colors[idx * 3 + 1] = c.g;
        colors[idx * 3 + 2] = c.b;
        idx++;
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [geoEvents, selectedId]);

  const routeGeo = useMemo(() => {
    const points = mappedHops.map((hop) =>
      latLonToVec3(hop.latitude!, hop.longitude!, RADIUS + 0.18)
    );
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return geometry;
  }, [mappedHops]);

  useEffect(() => {
    return () => {
      markerGeo.dispose();
      markerMat.dispose();
      arcGeo.dispose();
      routeGeo.dispose();
    };
  }, [markerGeo, markerMat, arcGeo, routeGeo]);

  return (
    <>
      <OrbitControls enableDamping dampingFactor={0.08} minDistance={13} maxDistance={45} />
      <mesh onClick={() => onSelect(null)}>
        <sphereGeometry args={[RADIUS, 48, 48]} />
        <meshBasicMaterial color="#0b132b" wireframe transparent opacity={0.35} />
      </mesh>
      {geoEvents.length > 0 && (
        <instancedMesh
          ref={markerRef}
          args={[markerGeo, markerMat, geoEvents.length]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.instanceId !== undefined && geoEvents[e.instanceId]) {
              onSelect(geoEvents[e.instanceId].id);
            }
          }}
        />
      )}
      {geoEvents.length > 0 && (
        <lineSegments geometry={arcGeo}>
          <lineBasicMaterial vertexColors transparent opacity={0.55} />
        </lineSegments>
      )}
      {mappedHops.length > 1 && (
        <lineSegments geometry={routeGeo}>
          <lineBasicMaterial color="#a78bfa" transparent opacity={0.8} />
        </lineSegments>
      )}
      {mappedHops.map((hop) => {
        const position = latLonToVec3(hop.latitude!, hop.longitude!, RADIUS + 0.22);
        return (
          <mesh
            key={hop.id}
            position={position}
            onClick={(event) => {
              event.stopPropagation();
              onSelectHop?.(hop.id);
            }}
          >
            <sphereGeometry args={[hop.id === selectedHopId ? 0.24 : 0.14, 12, 12]} />
            <meshBasicMaterial color={hop.id === selectedHopId ? '#ffffff' : '#a78bfa'} />
          </mesh>
        );
      })}
    </>
  );
}

export const GlobeSurface = forwardRef<GlobeSurfaceHandle, GlobeSurfaceProps>(
  function GlobeSurface(
    { events, routeHops = [], viewProjection, selectedId, selectedHopId = null, onSelect, onSelectHop },
    ref
  ) {
    const glRef = useRef<THREE.WebGLRenderer | null>(null);

    useImperativeHandle(ref, () => ({
      exportImage: () => {
        if (viewProjection !== 'globe' || !glRef.current) return null;
        return glRef.current.domElement.toDataURL('image/png');
      },
    }));

    if (viewProjection === 'flat') {
      return (
        <div className="h-full w-full overflow-auto bg-[#050911] p-4 text-xs">
          <div className="mb-2 text-slate-400 font-semibold">
            2D Tabular View ({events.length} observations)
          </div>
          <table className="w-full text-left border-collapse font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500">
                <th className="py-1.5 pr-3">Observed</th>
                <th className="py-1.5 pr-3">Source</th>
                <th className="py-1.5 pr-3">Target</th>
                <th className="py-1.5 pr-3">Kind</th>
                <th className="py-1.5">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr
                  key={ev.id}
                  onClick={() => onSelect(ev.id)}
                  className={`border-b border-slate-900 cursor-pointer hover:bg-slate-900/60 ${
                    selectedId === ev.id ? 'bg-cyan-500/15' : ''
                  }`}
                >
                  <td className="py-1.5 pr-3 text-slate-400">{ev.observedAt ?? 'Unknown time'}</td>
                  <td className="py-1.5 pr-3 text-cyan-300">{ev.sourceIp ?? '—'}</td>
                  <td className="py-1.5 pr-3 text-slate-300">{ev.targetIp ?? '—'}</td>
                  <td className="py-1.5 pr-3 uppercase">{ev.kind}</td>
                  <td className="py-1.5 text-slate-400">{ev.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    return (
      <Canvas
        camera={{ position: [0, 8, 28], fov: 45 }}
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true }}
      >
        <CanvasVisibilityController />
        <R3FScene
          events={events}
          routeHops={routeHops}
          selectedId={selectedId}
          selectedHopId={selectedHopId}
          onSelect={onSelect}
          onSelectHop={onSelectHop}
          glRef={glRef}
        />
      </Canvas>
    );
  }
);
