'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ArcRendererType, PocArc, PocEndpoint, PocMode } from './pocFixtures';

export interface PocBenchmarkStats {
  avgFps: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  droppedFrames: number;
  drawCalls: number;
  geometries: number;
  textures: number;
  jsHeapMB: number | null;
}

interface GlobeSceneProps {
  endpoints: PocEndpoint[];
  arcs: PocArc[];
  mode: PocMode;
  arcRenderer: ArcRendererType;
  severityFilter: string;
  selectedId: number | null;
  onSelectEndpoint: (id: number | null) => void;
  continuousUpdates: boolean;
  onStats: (stats: PocBenchmarkStats) => void;
}

const RADIUS = 10;

function getModeColor(ep: PocEndpoint, mode: PocMode, isSelected: boolean): number {
  if (isSelected) return 0xffffff;
  if (mode === 'incident') return ep.isIncident ? 0xa855f7 : 0x334155;
  if (mode === 'netops') {
    return ep.protocol === 'HTTPS' ? 0x38bdf8 : ep.protocol === 'DNS' ? 0x22c55e : 0x0ea5e9;
  }
  return ep.severity === 'critical'
    ? 0xef4444
    : ep.severity === 'high'
    ? 0xf97316
    : ep.severity === 'medium'
    ? 0xeab308
    : 0x06b6d4;
}

function GlobeScene({
  endpoints,
  arcs,
  mode,
  arcRenderer,
  severityFilter,
  selectedId,
  onSelectEndpoint,
  continuousUpdates,
  onStats,
}: GlobeSceneProps) {
  const { gl } = useThree();
  const markerRef = useRef<THREE.InstancedMesh>(null);
  const frameTimesRef = useRef<number[]>([]);
  const tickRef = useRef(0);

  const markerGeo = useMemo(() => new THREE.SphereGeometry(0.11, 8, 8), []);
  const markerMat = useMemo(() => new THREE.MeshBasicMaterial(), []);

  // Update marker transforms & colors without recreating geometry
  useEffect(() => {
    const mesh = markerRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    endpoints.forEach((ep, i) => {
      const visible =
        ep.position !== null &&
        (severityFilter === 'all' || ep.severity === severityFilter) &&
        (mode !== 'incident' || ep.isIncident || ep.id === selectedId);

      if (!visible || !ep.position) {
        dummy.position.set(0, 0, 0);
        dummy.scale.setScalar(0);
      } else {
        dummy.position.copy(ep.position);
        dummy.scale.setScalar(ep.id === selectedId ? 2.0 : 1.0);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.setHex(getModeColor(ep, mode, ep.id === selectedId));
      mesh.setColorAt(i, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [endpoints, mode, severityFilter, selectedId]);

  // LineSegments arc geometry
  const lineGeo = useMemo(() => {
    const segments = 12;
    const positions = new Float32Array(arcs.length * segments * 2 * 3);
    const colors = new Float32Array(arcs.length * segments * 2 * 3);
    let idx = 0;

    arcs.forEach((arc) => {
      const p1 = endpoints[arc.srcIdx]?.position;
      const p2 = endpoints[arc.dstIdx]?.position;
      if (!p1 || !p2) return;
      const mid = p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + 2.2);
      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const pts = curve.getPoints(segments);
      const c = new THREE.Color(arc.severity === 'critical' ? 0xef4444 : 0x38bdf8);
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
  }, [arcs, endpoints]);

  // Dispose geometries/materials on unmount
  useEffect(() => {
    return () => {
      markerGeo.dispose();
      markerMat.dispose();
      lineGeo.dispose();
    };
  }, [markerGeo, markerMat, lineGeo]);

  useFrame((_, delta) => {
    const dtMs = delta * 1000;
    tickRef.current++;
    if (tickRef.current > 10) {
      frameTimesRef.current.push(dtMs);
      if (frameTimesRef.current.length > 300) frameTimesRef.current.shift();
    }

    if (continuousUpdates && markerRef.current && endpoints.length > 0) {
      const color = new THREE.Color();
      const idx = tickRef.current % endpoints.length;
      color.setHex(tickRef.current % 2 === 0 ? 0x38bdf8 : 0xef4444);
      markerRef.current.setColorAt(idx, color);
      if (markerRef.current.instanceColor) markerRef.current.instanceColor.needsUpdate = true;
    }

    if (tickRef.current % 60 === 0 && frameTimesRef.current.length > 0) {
      const sorted = [...frameTimesRef.current].sort((a, b) => a - b);
      const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
      const p50 = sorted[Math.floor(sorted.length * 0.5)];
      const p95 = sorted[Math.floor(sorted.length * 0.95)];
      const p99 = sorted[Math.floor(sorted.length * 0.99)];
      const max = sorted[sorted.length - 1];
      const dropped = sorted.filter((t) => t > 33.33).length;
      const perfMem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;

      onStats({
        avgFps: Number((1000 / avg).toFixed(1)),
        p50Ms: Number(p50.toFixed(2)),
        p95Ms: Number(p95.toFixed(2)),
        p99Ms: Number(p99.toFixed(2)),
        maxMs: Number(max.toFixed(2)),
        droppedFrames: dropped,
        drawCalls: gl.info.render.calls,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        jsHeapMB: perfMem ? Number((perfMem.usedJSHeapSize / 1048576).toFixed(1)) : null,
      });
    }
  });

  return (
    <>
      <OrbitControls enableDamping dampingFactor={0.08} minDistance={13} maxDistance={45} />
      <mesh onClick={() => onSelectEndpoint(null)}>
        <sphereGeometry args={[RADIUS, 48, 48]} />
        <meshBasicMaterial color="#0b132b" wireframe transparent opacity={0.35} />
      </mesh>
      <instancedMesh
        ref={markerRef}
        args={[markerGeo, markerMat, endpoints.length]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.instanceId !== undefined) onSelectEndpoint(e.instanceId);
        }}
      />
      {arcRenderer === 'line_segments' && (
        <lineSegments geometry={lineGeo}>
          <lineBasicMaterial vertexColors transparent opacity={0.5} />
        </lineSegments>
      )}
    </>
  );
}

export function GlobePocCanvas(props: GlobeSceneProps) {
  return (
    <Canvas camera={{ position: [0, 8, 28], fov: 45 }} dpr={[1, 2]}>
      <GlobeScene {...props} />
    </Canvas>
  );
}
