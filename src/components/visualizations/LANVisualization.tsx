'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { CanvasVisibilityController } from './CanvasVisibilityController';
import { getWebSocketClient, DeviceUpdate, ConnectionUpdate, MessageHandler } from '@/lib/websocketClient';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useViewerPreferences } from '@/contexts/ViewerPreferencesContext';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

export type LANLayoutMode = 'force' | 'hierarchical' | 'topdown';
export type LANFilterMode = 'all' | 'threats' | 'active';
export type LANNodeTypeFilter = 'all' | 'router' | 'server' | 'endpoint';

export interface LANConnectionMeta extends ConnectionUpdate {
  protocol: string;
}

export interface LANGraphSummary {
  devices: Map<string, DeviceUpdate>;
  connections: LANConnectionMeta[];
  threatDevices: DeviceUpdate[];
}

interface DeviceNodeData {
  id: string;
  position: THREE.Vector3;
  data: DeviceUpdate;
}

interface ConnectionData {
  key: string;
  source: string;
  target: string;
  data: LANConnectionMeta;
}

const PROTOCOLS = ['TCP/443 (HTTPS)', 'DNS/53', 'SMB/445', 'SSH/22', 'TLSv1.3', 'gRPC/8443'];

export function isThreatDevice(d: DeviceUpdate): boolean {
  return d.threat_level === 'critical' || d.threat_level === 'high' || d.status === 'suspicious';
}

export function getNodeColor(status: string, threatLevel: string): string {
  if (threatLevel === 'critical' || status === 'suspicious') return '#ef4444'; // Red = Critical/Threat
  if (threatLevel === 'high') return '#f97316'; // Orange = High Load / Risk
  if (threatLevel === 'medium') return '#eab308'; // Yellow = Elevated
  if (status === 'offline') return '#64748b'; // Slate = Offline
  return '#10b981'; // Emerald = Healthy/Normal
}

/**
 * Computes well-spaced, non-overlapping 3D positions for each layout mode.
 */
function computeLayoutPositions(
  list: DeviceUpdate[],
  layoutMode: LANLayoutMode
): Map<string, THREE.Vector3> {
  const result = new Map<string, THREE.Vector3>();
  if (list.length === 0) return result;

  if (layoutMode === 'hierarchical') {
    const tier0 = list.filter((d) => d.type === 'router');
    const tier1 = list.filter((d) => d.type === 'server');
    const tier2 = list.filter((d) => d.type !== 'router' && d.type !== 'server');

    const placeRow = (items: DeviceUpdate[], y: number, spanX: number, zJitter: number) => {
      const count = items.length;
      items.forEach((d, idx) => {
        const x = count <= 1 ? 0 : -spanX / 2 + (idx / (count - 1)) * spanX;
        const z = count <= 1 ? 0 : ((idx % 2 === 0 ? 1 : -1) * zJitter * ((idx % 3) + 1)) / 3;
        result.set(d.id, new THREE.Vector3(x, y, z));
      });
    };

    placeRow(tier0, 3.0, 4.0, 0.5);
    placeRow(tier1, 0.3, 8.5, 1.4);
    placeRow(tier2, -2.6, 12.5, 2.0);
    return result;
  }

  if (layoutMode === 'topdown') {
    const routers = list.filter((d) => d.type === 'router');
    const inner = list.filter((d) => d.type === 'server');
    const outer = list.filter((d) => d.type !== 'router' && d.type !== 'server');

    routers.forEach((d, i) => {
      const angle = (i / Math.max(1, routers.length)) * Math.PI * 2;
      const r = routers.length === 1 ? 0 : 1.4;
      result.set(d.id, new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r));
    });
    inner.forEach((d, i) => {
      const angle = (i / Math.max(1, inner.length)) * Math.PI * 2 + 0.3;
      result.set(d.id, new THREE.Vector3(Math.cos(angle) * 3.8, 0, Math.sin(angle) * 3.8));
    });
    outer.forEach((d, i) => {
      const angle = (i / Math.max(1, outer.length)) * Math.PI * 2;
      result.set(d.id, new THREE.Vector3(Math.cos(angle) * 6.8, 0, Math.sin(angle) * 6.8));
    });
    return result;
  }

  // Default: 'force' (well-spaced 3D spatial cloud around core router)
  list.forEach((d, idx) => {
    if (d.type === 'router' && idx === 0) {
      result.set(d.id, new THREE.Vector3(0, 0.4, 0));
      return;
    }
    const ringRadius = d.type === 'router' ? 2.4 : d.type === 'server' ? 4.2 : 6.8;
    const goldenAngle = idx * 2.39996323;
    const ySpread = d.type === 'router' ? 1.0 : ((idx % 5) - 2) * 0.85;
    const x = Math.cos(goldenAngle) * ringRadius;
    const z = Math.sin(goldenAngle) * ringRadius;
    result.set(d.id, new THREE.Vector3(x, ySpread, z));
  });

  return result;
}

/**
 * 3D Device Node Component (~60% smaller radii so nodes never blob together)
 */
function DeviceNodeMesh({
  device,
  isSelected,
  isHovered,
  isDimmed,
  showLabels,
  reducedMotion,
  onHoverChange,
  onClick,
}: {
  device: DeviceNodeData;
  isSelected: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  showLabels: boolean;
  reducedMotion: boolean;
  onHoverChange: (hovered: boolean) => void;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const targetVec = useMemo(() => new THREE.Vector3(), []);

  const color = getNodeColor(device.data.status, device.data.threat_level);
  const baseRadius = device.data.type === 'router' ? 0.21 : device.data.type === 'server' ? 0.18 : 0.15;

  useFrame(() => {
    if (!meshRef.current) return;
    const s = isHovered || isSelected ? 1.32 : 1.0;
    targetVec.set(s, s, s);
    meshRef.current.scale.lerp(targetVec, 0.15);
    if (!reducedMotion && ringRef.current) {
      ringRef.current.rotation.z += 0.008;
      ringRef.current.rotation.x += 0.004;
    }
  });

  const opacity = isDimmed ? 0.18 : 1;

  return (
    <group position={[device.position.x, device.position.y, device.position.z]}>
      {/* Core sphere */}
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerEnter={(e) => {
          e.stopPropagation();
          onHoverChange(true);
        }}
        onPointerLeave={(e) => {
          e.stopPropagation();
          onHoverChange(false);
        }}
      >
        <sphereGeometry args={[baseRadius, 24, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isDimmed ? 0.15 : isHovered || isSelected ? 0.9 : 0.55}
          transparent
          opacity={opacity}
        />
      </mesh>

      {/* Subtle calibrated ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[baseRadius * 1.48, 0.015, 12, 32]} />
        <meshStandardMaterial
          color={isSelected ? '#22d3ee' : color}
          emissive={isSelected ? '#22d3ee' : color}
          emissiveIntensity={0.4}
          transparent
          opacity={isDimmed ? 0.08 : isHovered || isSelected ? 0.85 : 0.45}
        />
      </mesh>

      {/* Soft aura */}
      {(isHovered || isSelected || isThreatDevice(device.data)) && !isDimmed && (
        <mesh>
          <sphereGeometry args={[baseRadius * 1.95, 16, 16]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            transparent
            opacity={isHovered || isSelected ? 0.24 : 0.11}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Persistent compact label when Show IP/Hostname Labels is active */}
      {showLabels && !isHovered && !isDimmed && (
        <Html
          position={[0, baseRadius + 0.22, 0]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded bg-slate-950/85 border border-slate-700/70 px-1.5 py-0.5 text-[10px] font-mono text-slate-200 shadow">
            {device.data.name} · <span className="text-cyan-300">{device.data.ip}</span>
          </div>
        </Html>
      )}

      {/* Rich Floating Hover Tooltip */}
      {isHovered && (
        <Html
          position={[0, baseRadius + 0.32, 0]}
          center
          style={{ pointerEvents: 'none', zIndex: 40 }}
        >
          <div className="w-52 rounded-md border border-cyan-500/50 bg-slate-950/95 p-2.5 text-left text-[11px] shadow-xl backdrop-blur">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1 mb-1.5">
              <span className="font-semibold text-slate-100 truncate">{device.data.name}</span>
              <span
                className="rounded px-1.5 py-0.2 font-mono text-[9px] uppercase"
                style={{ backgroundColor: `${color}25`, color }}
              >
                {device.data.threat_level}
              </span>
            </div>
            <div className="space-y-0.5 font-mono text-[10px] text-slate-300">
              <div>IP: <span className="text-cyan-300">{device.data.ip}</span></div>
              <div>MAC: <span className="text-slate-200">{device.data.mac}</span></div>
              <div>Role: <span className="uppercase">{device.data.type}</span> · <span className="uppercase text-emerald-300">{device.data.status}</span></div>
              <div>
                Flow: ↓{Math.round(device.data.traffic_in)} / ↑{Math.round(device.data.traffic_out)} Mbps
              </div>
            </div>
            <div className="mt-1.5 text-[9px] text-cyan-400">Click node to open Inspector →</div>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * 3D Edge / Connection Component with hover/click inspection & ref-driven packet animation
 */
function ConnectionEdge({
  connKey,
  source,
  target,
  data,
  isHighlighted,
  isDimmed,
  isInspected,
  reducedMotion,
  onInspectEdge,
}: {
  connKey: string;
  source: DeviceNodeData;
  target: DeviceNodeData;
  data: LANConnectionMeta;
  isHighlighted: boolean;
  isDimmed: boolean;
  isInspected: boolean;
  reducedMotion: boolean;
  onInspectEdge: (key: string | null) => void;
}) {
  const packetRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(Math.random());
  const [hovered, setHovered] = useState(false);

  useFrame(() => {
    if (!packetRef.current || reducedMotion || data.status === 'idle') return;
    const speed = data.status === 'suspicious' ? 0.011 : 0.006;
    progressRef.current = (progressRef.current + speed) % 1;
    packetRef.current.position.lerpVectors(source.position, target.position, progressRef.current);
  });

  const color =
    data.status === 'suspicious'
      ? '#ef4444'
      : data.status === 'idle'
        ? '#64748b'
        : '#06b6d4';

  const active = hovered || isInspected || isHighlighted;
  const midpoint = useMemo(
    () => new THREE.Vector3().addVectors(source.position, target.position).multiplyScalar(0.5),
    [source.position, target.position]
  );

  // Invisible hit-cylinder orientation & length for easy pointer hover/click on thin 3D lines
  const { length, quaternion } = useMemo(() => {
    const dir = new THREE.Vector3().subVectors(target.position, source.position);
    const len = dir.length();
    const quat = new THREE.Quaternion();
    if (len > 0.0001) {
      quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    }
    return { length: len, quaternion: quat };
  }, [source.position, target.position]);

  return (
    <group>
      <Line
        points={[
          [source.position.x, source.position.y, source.position.z],
          [target.position.x, target.position.y, target.position.z],
        ]}
        color={color}
        lineWidth={active ? 2.4 : 1.2}
        transparent
        opacity={isDimmed ? 0.1 : active ? 0.95 : 0.45}
      />

      {/* Pointer hit target along edge */}
      <mesh
        position={[midpoint.x, midpoint.y, midpoint.z]}
        quaternion={quaternion}
        onPointerEnter={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerLeave={(e) => {
          e.stopPropagation();
          setHovered(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onInspectEdge(isInspected ? null : connKey);
        }}
      >
        <cylinderGeometry args={[0.12, 0.12, Math.max(0.1, length - 0.35), 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Directional packet particle */}
      {data.status !== 'idle' && !isDimmed && (
        <mesh ref={packetRef} position={[source.position.x, source.position.y, source.position.z]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} />
        </mesh>
      )}

      {/* Edge Tooltip on hover or click */}
      {(hovered || isInspected) && (
        <Html position={[midpoint.x, midpoint.y + 0.2, midpoint.z]} center style={{ pointerEvents: 'none', zIndex: 35 }}>
          <div className="whitespace-nowrap rounded-md border border-cyan-500/50 bg-slate-950/95 px-2.5 py-1.5 font-mono text-[10px] text-slate-200 shadow-lg">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-cyan-300">{data.protocol}</span>
              <span className="text-slate-400">·</span>
              <span>{Math.round(data.bandwidth)} Mbps</span>
            </div>
            <div className="text-slate-400">
              {source.data.name} → {target.data.name} ({Math.round(data.packets)} pkts/s)
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Scene Component with calibrated fitToScreen & OrbitControls target sync
 */
function LANScene({
  devices,
  connections,
  layoutMode,
  filterMode,
  nodeTypeFilter,
  showLabels,
  resetCounter,
  reducedMotion,
  selectedDevice,
  orbitRef,
  onSelectDevice,
}: {
  devices: Map<string, DeviceNodeData>;
  connections: Map<string, ConnectionData>;
  layoutMode: LANLayoutMode;
  filterMode: LANFilterMode;
  nodeTypeFilter: LANNodeTypeFilter;
  showLabels: boolean;
  resetCounter: number;
  reducedMotion: boolean;
  selectedDevice?: string;
  orbitRef: React.MutableRefObject<any>;
  onSelectDevice: (id: string) => void;
}) {
  const { camera } = useThree();
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [inspectedEdgeKey, setInspectedEdgeKey] = useState<string | null>(null);

  // Fit all nodes comfortably inside viewport whenever layout, devices, or reset changes
  useEffect(() => {
    if (devices.size === 0) return;
    const positions = Array.from(devices.values()).map((d) => d.position);
    const box = new THREE.Box3();
    positions.forEach((p) => box.expandByPoint(p));

    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(4.5, sphere.radius);

    if (camera instanceof THREE.PerspectiveCamera) {
      const fovRad = (camera.fov * Math.PI) / 180;
      const fitDist = (radius / Math.sin(fovRad / 2)) * 1.18;

      if (layoutMode === 'topdown') {
        camera.position.set(center.x, center.y + fitDist, center.z + 0.01);
      } else if (layoutMode === 'hierarchical') {
        camera.position.set(center.x, center.y + fitDist * 0.22, center.z + fitDist * 0.96);
      } else {
        camera.position.set(
          center.x + fitDist * 0.35,
          center.y + fitDist * 0.38,
          center.z + fitDist * 0.86
        );
      }
      camera.lookAt(center);
      camera.updateProjectionMatrix();

      if (orbitRef.current) {
        orbitRef.current.target.copy(center);
        orbitRef.current.update();
      }
    }
  }, [devices, layoutMode, resetCounter, camera, orbitRef]);

  // Neighbors of hovered node for hover spotlighting
  const hoveredNeighborSet = useMemo(() => {
    if (!hoveredNodeId) return null;
    const set = new Set<string>([hoveredNodeId]);
    connections.forEach((c) => {
      if (c.source === hoveredNodeId) set.add(c.target);
      if (c.target === hoveredNodeId) set.add(c.source);
    });
    return set;
  }, [hoveredNodeId, connections]);

  // Active traffic node set for 'active' filter
  const activeTrafficNodeSet = useMemo(() => {
    const set = new Set<string>();
    connections.forEach((c) => {
      if (c.data.status === 'active' || c.data.status === 'suspicious') {
        set.add(c.source);
        set.add(c.target);
      }
    });
    return set;
  }, [connections]);

  const matchesNodeType = (d: DeviceUpdate): boolean => {
    if (nodeTypeFilter === 'all') return true;
    if (nodeTypeFilter === 'router') return d.type === 'router';
    if (nodeTypeFilter === 'server') return d.type === 'server';
    return d.type !== 'router' && d.type !== 'server';
  };

  const isNodeDimmed = (d: DeviceNodeData): boolean => {
    if (hoveredNeighborSet && !hoveredNeighborSet.has(d.id)) return true;
    if (!matchesNodeType(d.data)) return true;
    if (filterMode === 'threats' && !isThreatDevice(d.data)) return true;
    if (filterMode === 'active' && !activeTrafficNodeSet.has(d.id)) return true;
    return false;
  };

  const isEdgeDimmed = (c: ConnectionData, src: DeviceNodeData, dst: DeviceNodeData): boolean => {
    if (hoveredNodeId && c.source !== hoveredNodeId && c.target !== hoveredNodeId) return true;
    if (!matchesNodeType(src.data) && !matchesNodeType(dst.data)) return true;
    if (filterMode === 'threats' && !isThreatDevice(src.data) && !isThreatDevice(dst.data) && c.data.status !== 'suspicious') {
      return true;
    }
    if (filterMode === 'active' && c.data.status === 'idle') return true;
    return false;
  };

  return (
    <group>
      {/* Subtle reference floor grid */}
      <gridHelper
        args={[22, 22, '#1e293b', '#0f172a']}
        position={[0, layoutMode === 'topdown' ? -0.4 : -3.4, 0]}
      />

      {/* Connections */}
      {Array.from(connections.values()).map((conn) => {
        const source = devices.get(conn.source);
        const target = devices.get(conn.target);
        if (!source || !target) return null;
        const highlighted =
          hoveredNodeId !== null && (conn.source === hoveredNodeId || conn.target === hoveredNodeId);
        return (
          <ConnectionEdge
            key={conn.key}
            connKey={conn.key}
            source={source}
            target={target}
            data={conn.data}
            isHighlighted={highlighted}
            isDimmed={isEdgeDimmed(conn, source, target)}
            isInspected={inspectedEdgeKey === conn.key}
            reducedMotion={reducedMotion}
            onInspectEdge={setInspectedEdgeKey}
          />
        );
      })}

      {/* Device Nodes */}
      {Array.from(devices.values()).map((device) => (
        <DeviceNodeMesh
          key={device.id}
          device={device}
          isSelected={selectedDevice === device.id}
          isHovered={hoveredNodeId === device.id}
          isDimmed={isNodeDimmed(device)}
          showLabels={showLabels}
          reducedMotion={reducedMotion}
          onHoverChange={(h) => setHoveredNodeId((prev) => (h ? device.id : prev === device.id ? null : prev))}
          onClick={() => onSelectDevice(device.id)}
        />
      ))}
    </group>
  );
}

/**
 * LAN View 3D Visualization Component
 */
export default function LANVisualization({
  layoutMode = 'force',
  filterMode = 'all',
  nodeTypeFilter = 'all',
  showLabels = true,
  resetCounter = 0,
  selectedDeviceId,
  onDeviceSelect,
  onGraphStatsChange,
  onCanvasReady,
}: {
  layoutMode?: LANLayoutMode;
  filterMode?: LANFilterMode;
  nodeTypeFilter?: LANNodeTypeFilter;
  showLabels?: boolean;
  resetCounter?: number;
  selectedDeviceId?: string | null;
  onDeviceSelect?: (device: DeviceUpdate) => void;
  onGraphStatsChange?: (summary: LANGraphSummary) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}) {
  const { role } = useAuth();
  const { isReducedMotion } = useViewerPreferences();

  const [rawDevices, setRawDevices] = useState<Map<string, DeviceUpdate>>(new Map());
  const [connections, setConnections] = useState<Map<string, ConnectionData>>(new Map());
  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const wsRef = useRef<ReturnType<typeof getWebSocketClient> | null>(null);
  const unsubscribersRef = useRef<Array<() => void>>([]);
  const orbitRef = useRef<any>(null);

  const activeSelectedId = selectedDeviceId !== undefined ? selectedDeviceId : internalSelected;

  // Deterministic, realistic enterprise LAN topology mock generator
  const generateMockData = () => {
    const mockSpecs: Array<{
      id: string;
      name: string;
      ip: string;
      mac: string;
      type: DeviceUpdate['type'];
      status: DeviceUpdate['status'];
      threat_level: DeviceUpdate['threat_level'];
      inMbps: number;
      outMbps: number;
    }> = [
      { id: 'dev-gw-01', name: 'GW-CORE-01', ip: '10.20.0.1', mac: '00:1B:44:10:00:01', type: 'router', status: 'online', threat_level: 'low', inMbps: 840, outMbps: 790 },
      { id: 'dev-srv-01', name: 'SRV-AUTH-AD', ip: '10.20.1.10', mac: '00:1B:44:11:20:10', type: 'server', status: 'online', threat_level: 'low', inMbps: 310, outMbps: 295 },
      { id: 'dev-srv-02', name: 'SRV-APP-02', ip: '10.20.2.42', mac: '00:1B:44:11:20:42', type: 'server', status: 'suspicious', threat_level: 'high', inMbps: 420, outMbps: 690 },
      { id: 'dev-srv-03', name: 'DB-CORE-01', ip: '10.20.1.15', mac: '00:1B:44:11:20:15', type: 'server', status: 'online', threat_level: 'medium', inMbps: 520, outMbps: 480 },
      { id: 'dev-ws-01', name: 'WS-FIN-04', ip: '10.20.4.18', mac: '00:1B:44:11:3A:B7', type: 'pc', status: 'suspicious', threat_level: 'critical', inMbps: 185, outMbps: 540 },
      { id: 'dev-ws-02', name: 'WS-ENG-11', ip: '10.20.4.31', mac: '00:1B:44:11:3A:C2', type: 'pc', status: 'online', threat_level: 'medium', inMbps: 210, outMbps: 175 },
      { id: 'dev-ws-03', name: 'WS-SOC-02', ip: '10.20.4.09', mac: '00:1B:44:11:3A:09', type: 'pc', status: 'online', threat_level: 'low', inMbps: 140, outMbps: 95 },
      { id: 'dev-ws-04', name: 'WS-HR-07', ip: '10.20.4.55', mac: '00:1B:44:11:3A:55', type: 'pc', status: 'online', threat_level: 'low', inMbps: 82, outMbps: 64 },
      { id: 'dev-mob-01', name: 'MOB-EXEC-03', ip: '10.20.60.14', mac: '00:1B:44:60:14:9A', type: 'mobile', status: 'online', threat_level: 'low', inMbps: 48, outMbps: 32 },
      { id: 'dev-iot-01', name: 'IOT-CAM-N2', ip: '10.20.80.22', mac: '00:1B:44:80:22:E1', type: 'iot', status: 'online', threat_level: 'high', inMbps: 15, outMbps: 118 },
      { id: 'dev-iot-02', name: 'IOT-BADGE-01', ip: '10.20.80.30', mac: '00:1B:44:80:30:F4', type: 'iot', status: 'offline', threat_level: 'low', inMbps: 0, outMbps: 0 },
    ];

    const nextDevices = new Map<string, DeviceUpdate>();
    mockSpecs.forEach((s) => {
      nextDevices.set(s.id, {
        id: s.id,
        name: s.name,
        ip: s.ip,
        mac: s.mac,
        status: s.status,
        type: s.type,
        traffic_in: s.inMbps,
        traffic_out: s.outMbps,
        threat_level: s.threat_level,
      });
    });

    const edgeSpecs: Array<[string, string, ConnectionUpdate['status'], string, number, number]> = [
      ['dev-gw-01', 'dev-srv-01', 'active', 'TLSv1.3', 310, 2400],
      ['dev-gw-01', 'dev-srv-02', 'suspicious', 'DNS/53 (TXT)', 460, 5100],
      ['dev-gw-01', 'dev-srv-03', 'active', 'TCP/443 (HTTPS)', 490, 3800],
      ['dev-srv-01', 'dev-ws-01', 'suspicious', 'SMB/445', 240, 2900],
      ['dev-srv-02', 'dev-ws-02', 'active', 'gRPC/8443', 195, 1650],
      ['dev-srv-03', 'dev-ws-03', 'active', 'TCP/5432', 145, 1120],
      ['dev-srv-01', 'dev-ws-04', 'active', 'TCP/443 (HTTPS)', 78, 620],
      ['dev-gw-01', 'dev-mob-01', 'active', 'QUIC/443', 46, 410],
      ['dev-gw-01', 'dev-iot-01', 'suspicious', 'RTSP/554', 118, 1890],
      ['dev-srv-02', 'dev-iot-02', 'idle', 'MQTT/8883', 0, 0],
      ['dev-ws-01', 'dev-srv-03', 'suspicious', 'SMB/445', 180, 2240],
      ['dev-ws-02', 'dev-ws-03', 'active', 'SSH/22', 54, 480],
    ];

    const nextConns = new Map<string, ConnectionData>();
    edgeSpecs.forEach(([src, dst, status, protocol, bw, pkts]) => {
      const key = `${src}-${dst}`;
      nextConns.set(key, {
        key,
        source: src,
        target: dst,
        data: {
          source_id: src,
          target_id: dst,
          bandwidth: bw,
          packets: pkts,
          status,
          protocol,
        },
      });
    });

    setRawDevices(nextDevices);
    setConnections(nextConns);
  };

  useEffect(() => {
    wsRef.current = getWebSocketClient();
    let settled = false;

    const fallbackToMock = () => {
      if (settled) return;
      settled = true;
      setIsLoading(false);
      generateMockData();
    };

    if (role === 'viewer') {
      fallbackToMock();
      return;
    }

    if (!wsRef.current.isConnected()) {
      setIsLoading(true);
      const timeoutId = setTimeout(fallbackToMock, 1200);

      wsRef.current
        .connect()
        .then(() => {
          clearTimeout(timeoutId);
          settled = true;

          const unsubDevice = wsRef.current!.subscribe('device_update', ((message) => {
            const device = message.data as DeviceUpdate;
            setRawDevices((prev) => {
              const next = new Map(prev);
              next.set(device.id, device);
              return next;
            });
          }) as MessageHandler);

          const unsubConn = wsRef.current!.subscribe('connection_update', ((message) => {
            const connection = message.data as ConnectionUpdate;
            setConnections((prev) => {
              const next = new Map(prev);
              const key = `${connection.source_id}-${connection.target_id}`;
              next.set(key, {
                key,
                source: connection.source_id,
                target: connection.target_id,
                data: {
                  ...connection,
                  protocol: PROTOCOLS[next.size % PROTOCOLS.length],
                },
              });
              return next;
            });
          }) as MessageHandler);

          unsubscribersRef.current = [unsubDevice, unsubConn];
          setIsLoading(false);

          // If connected to WS but no live nodes arrive immediately, seed mock baseline so canvas isn't blank
          setTimeout(() => {
            setRawDevices((curr) => {
              if (curr.size === 0) generateMockData();
              return curr;
            });
          }, 800);
        })
        .catch(() => {
          clearTimeout(timeoutId);
          fallbackToMock();
        });
    } else {
      fallbackToMock();
    }

    return () => {
      unsubscribersRef.current.forEach((unsub) => unsub());
    };
  }, [role]);

  // Sync live + mock telemetry counts directly up to LANViewContainer
  useEffect(() => {
    if (!onGraphStatsChange) return;
    const connList = Array.from(connections.values()).map((c) => c.data);
    const threatDevices = Array.from(rawDevices.values()).filter(isThreatDevice);
    onGraphStatsChange({
      devices: rawDevices,
      connections: connList,
      threatDevices,
    });
  }, [rawDevices, connections, onGraphStatsChange]);

  // Compute 3D node positions for the active layout mode
  const positionedDevices = useMemo(() => {
    const list = Array.from(rawDevices.values());
    const posMap = computeLayoutPositions(list, layoutMode);
    const map = new Map<string, DeviceNodeData>();
    list.forEach((d) => {
      const p =
        layoutMode === 'force' && d.position
          ? new THREE.Vector3(d.position.x, d.position.y, d.position.z)
          : posMap.get(d.id) || new THREE.Vector3(0, 0, 0);
      map.set(d.id, { id: d.id, position: p, data: d });
    });
    return map;
  }, [rawDevices, layoutMode]);

  const handleDeviceSelect = (id: string) => {
    setInternalSelected(id);
    const device = rawDevices.get(id);
    if (device && onDeviceSelect) {
      onDeviceSelect(device);
    }
  };

  if (isLoading && rawDevices.size === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-black/50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading 3D LAN topology...</p>
        </div>
      </div>
    );
  }

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const ctrl = orbitRef.current;
    if (!ctrl) return;
    const step = 0.12;
    if (e.key === 'ArrowLeft') { e.preventDefault(); ctrl.setAzimuthalAngle(ctrl.getAzimuthalAngle() - step); ctrl.update(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); ctrl.setAzimuthalAngle(ctrl.getAzimuthalAngle() + step); ctrl.update(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ctrl.setPolarAngle(Math.max(0.2, ctrl.getPolarAngle() - step)); ctrl.update(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); ctrl.setPolarAngle(Math.min(Math.PI - 0.2, ctrl.getPolarAngle() + step)); ctrl.update(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); ctrl.object.position.multiplyScalar(0.88); ctrl.update(); }
    else if (e.key === '-') { e.preventDefault(); ctrl.object.position.multiplyScalar(1.12); ctrl.update(); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); ctrl.reset(); }
  };

  return (
    <WebGLErrorBoundary title="LAN 3D Topology">
      <div
        className="w-full h-full min-h-[520px] relative focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-md"
        tabIndex={0}
        role="application"
        aria-label="Interactive 3D LAN topology. Use arrow keys to rotate, plus and minus to zoom, R to reset."
        onKeyDown={handleStageKeyDown}
      >
        <Canvas
          className="w-full h-full"
          style={{ width: '100%', height: '100%' }}
          onCreated={({ gl }) => onCanvasReady?.(gl.domElement)}
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
          }}
        >
          <CanvasVisibilityController />
          <PerspectiveCamera makeDefault position={[8, 7, 15]} fov={46} />
          <OrbitControls
            ref={orbitRef}
            autoRotate={!isReducedMotion && layoutMode !== 'topdown'}
            autoRotateSpeed={0.32}
            enableRotate
            enableZoom
            enablePan
          />

          {/* Balanced studio lighting */}
          <ambientLight intensity={0.65} />
          <directionalLight position={[12, 16, 12]} intensity={1.15} />
          <pointLight position={[-12, 8, -12]} intensity={0.45} color="#38bdf8" />
          <pointLight position={[12, -6, 12]} intensity={0.35} color="#a78bfa" />

          <LANScene
            devices={positionedDevices}
            connections={connections}
            layoutMode={layoutMode}
            filterMode={filterMode}
            nodeTypeFilter={nodeTypeFilter}
            showLabels={showLabels}
            resetCounter={resetCounter}
            reducedMotion={isReducedMotion}
            selectedDevice={activeSelectedId || undefined}
            orbitRef={orbitRef}
            onSelectDevice={handleDeviceSelect}
          />

          <color attach="background" args={['#060b14']} />
          <fog attach="fog" args={['#060b14', 18, 46]} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
