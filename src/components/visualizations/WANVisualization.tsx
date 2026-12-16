'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls, PerspectiveCamera, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { getWebSocketClient, WANTraffic, MessageHandler } from '@/lib/websocketClient';
import { geoTo3D } from '@/lib/geoEnrichment';
import { Loader2 } from 'lucide-react';
import { HopVisualizationContainer } from './HopVisualizationComponent';
import type { HopVisualization } from '@/lib/hopTracingTypes';
import { useAuth } from '@/contexts/AuthContext';
import { useViewerPreferences } from '@/contexts/ViewerPreferencesContext';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

export type WANFlowSeverity = 'healthy' | 'high_latency' | 'threat';

export interface WANFlowRecord extends WANTraffic {
  source_city: string;
  dest_city: string;
  source_asn: string;
  dest_asn: string;
  latency_ms: number;
  mbps: number;
  severity: WANFlowSeverity;
}

export interface WANPopNode {
  id: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  asn: string;
  isThreatHotspot: boolean;
  flowCount: number;
}

export interface WANStatsSummary {
  flows: WANFlowRecord[];
  pops: WANPopNode[];
  activeTrafficCount: number;
  threatCount: number;
}

export interface WANLayerVisibility {
  healthy: boolean;
  high_latency: boolean;
  threat: boolean;
}

const GLOBE_RADIUS = 10;

export const WAN_SEVERITY_COLORS: Record<WANFlowSeverity, string> = {
  healthy: '#22d3ee', // Cyan
  high_latency: '#f59e0b', // Amber
  threat: '#ef4444', // Crimson
};

/**
 * Offline GeoJSON-style continent & island coastline polygons ([lon, lat])
 */
const GEO_LAND_POLYGONS: Array<{ name: string; pts: Array<[number, number]> }> = [
  { name: 'North America', pts: [[-168,65],[-162,70],[-136,69],[-122,70],[-95,69],[-82,63],[-92,60],[-90,56],[-80,52],[-76,62],[-65,60],[-56,52],[-60,46],[-67,45],[-70,42],[-75,36],[-81,31],[-80,25],[-83,29],[-90,29],[-97,26],[-96,19],[-90,21],[-87,21],[-84,11],[-78,8],[-83,9],[-92,14],[-105,20],[-110,24],[-114,31],[-117,32],[-122,38],[-124,48],[-132,54],[-140,60],[-152,60],[-161,58],[-166,62],[-168,65]] },
  { name: 'Greenland', pts: [[-52,60],[-42,60],[-34,68],[-20,74],[-18,81],[-38,83],[-62,81],[-70,76],[-56,69],[-52,60]] },
  { name: 'Cuba', pts: [[-85,22],[-79,23],[-74,20],[-78,20],[-85,22]] },
  { name: 'South America', pts: [[-78,9],[-72,12],[-62,10],[-50,1],[-35,-6],[-38,-14],[-40,-22],[-48,-28],[-54,-34],[-62,-40],[-67,-48],[-68,-55],[-74,-53],[-74,-42],[-71,-30],[-70,-18],[-77,-12],[-81,-5],[-79,2],[-78,9]] },
  { name: 'Great Britain', pts: [[-6,50],[-5,55],[-3,58],[0,57],[1,52],[-2,50],[-6,50]] },
  { name: 'Ireland', pts: [[-10,52],[-8,55],[-6,54],[-7,51],[-10,52]] },
  { name: 'Europe', pts: [[-9,37],[-9,43],[-2,43],[-4,48],[2,51],[8,54],[9,57],[12,56],[14,54],[20,54],[24,57],[28,60],[32,60],[30,50],[36,47],[29,45],[28,41],[24,38],[22,37],[19,40],[15,44],[12,44],[16,40],[12,38],[9,44],[4,43],[0,39],[-5,36],[-9,37]] },
  { name: 'Scandinavia', pts: [[5,60],[8,58],[11,59],[15,56],[18,59],[20,63],[24,66],[29,70],[20,70],[12,66],[7,63],[5,60]] },
  { name: 'Africa', pts: [[-17,15],[-16,21],[-12,28],[-6,36],[3,37],[11,37],[12,33],[24,32],[32,31],[38,21],[43,12],[51,12],[49,4],[41,-2],[40,-11],[35,-20],[32,-26],[28,-33],[18,-35],[15,-26],[12,-16],[12,-6],[9,4],[2,6],[-8,4],[-14,10],[-17,15]] },
  { name: 'Madagascar', pts: [[44,-25],[47,-25],[50,-15],[49,-12],[45,-16],[44,-25]] },
  { name: 'Eurasia', pts: [[28,41],[36,37],[35,31],[38,21],[43,13],[53,16],[60,22],[56,26],[50,29],[56,27],[62,25],[68,24],[73,19],[77,8],[81,16],[88,22],[92,21],[97,16],[100,13],[104,2],[104,10],[109,13],[107,21],[114,22],[120,25],[122,31],[120,36],[126,38],[129,35],[130,42],[136,45],[141,53],[138,58],[146,60],[162,55],[172,62],[178,66],[160,70],[135,72],[105,76],[85,73],[70,72],[58,69],[44,67],[34,69],[30,60],[32,53],[36,47],[40,44],[36,41],[28,41]] },
  { name: 'Japan', pts: [[130,32],[134,34],[140,36],[142,41],[145,44],[141,45],[139,39],[136,36],[131,34],[130,32]] },
  { name: 'Sumatra-Java', pts: [[95,5],[104,-2],[106,-6],[114,-8],[105,-6],[100,0],[95,5]] },
  { name: 'Borneo', pts: [[109,2],[117,6],[118,0],[115,-4],[110,-3],[109,2]] },
  { name: 'Philippines', pts: [[120,18],[123,14],[126,7],[122,8],[120,14],[120,18]] },
  { name: 'Australia', pts: [[114,-22],[122,-17],[130,-12],[136,-12],[141,-16],[143,-11],[147,-19],[153,-26],[150,-37],[144,-38],[138,-35],[132,-32],[124,-34],[115,-34],[114,-22]] },
  { name: 'New Zealand', pts: [[167,-46],[172,-43],[178,-37],[174,-35],[171,-41],[167,-46]] },
];

function pointInPolygon(lon: number, lat: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLandPoint(lon: number, lat: number): boolean {
  for (const land of GEO_LAND_POLYGONS) {
    if (pointInPolygon(lon, lat, land.pts)) return true;
  }
  return false;
}

/**
 * Interpolate great-circle / spherical segments along coastline edges so lines hug the sphere cleanly
 */
function buildCoastlinePoints3D(pts: Array<[number, number]>, radius: number): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [lon1, lat1] = pts[i];
    const [lon2, lat2] = pts[i + 1];
    const dist = Math.hypot(lon2 - lon1, lat2 - lat1);
    const steps = Math.max(1, Math.ceil(dist / 3.5));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push(geoTo3D(lat1 + (lat2 - lat1) * t, lon1 + (lon2 - lon1) * t, radius));
    }
  }
  const last = pts[pts.length - 1];
  out.push(geoTo3D(last[1], last[0], radius));
  return out;
}

/**
 * Custom Fresnel Atmospheric Rim Glow Shader
 */
function FresnelAtmosphere() {
  const rimMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          glowColor: { value: new THREE.Color('#0ea5e9') },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPosition.xyz);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 glowColor;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
            float intensity = pow(rim, 3.2) * 0.65;
            gl_FragColor = vec4(glowColor, intensity);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    []
  );

  const haloMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          glowColor: { value: new THREE.Color('#0ea5e9') },
        },
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 glowColor;
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8) * 0.45;
            gl_FragColor = vec4(glowColor, clamp(intensity, 0.0, 0.48));
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide,
      }),
    []
  );

  return (
    <group>
      <mesh material={rimMaterial}>
        <sphereGeometry args={[GLOBE_RADIUS * 1.008, 64, 64]} />
      </mesh>
      <mesh material={haloMaterial}>
        <sphereGeometry args={[GLOBE_RADIUS * 1.06, 64, 64]} />
      </mesh>
    </group>
  );
}

/**
 * Subtle 3D Starfield Background
 */
function Starfield() {
  const positions = useMemo(() => {
    const count = 520;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution
      const u = ((i * 73) % 1000) / 1000;
      const v = ((i * 137 + 41) % 1000) / 1000;
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 52 + ((i * 29) % 34);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi);
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#7dd3fc" size={0.22} transparent opacity={0.42} sizeAttenuation />
    </points>
  );
}

/**
 * High-resolution procedural bathymetry + continental landmass texture
 */
function createRealisticEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Deep ocean bathymetry gradient
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#040a14');
  grad.addColorStop(0.5, '#071324');
  grad.addColorStop(1, '#040a14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle continental shelf glow + solid landmass fill
  const toX = (lon: number) => ((lon + 180) / 360) * canvas.width;
  const toY = (lat: number) => ((90 - lat) / 180) * canvas.height;

  ctx.save();
  ctx.shadowColor = 'rgba(14, 165, 233, 0.45)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#0f273d';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 2;

  for (const land of GEO_LAND_POLYGONS) {
    if (land.pts.length < 3) continue;
    ctx.beginPath();
    land.pts.forEach(([lon, lat], idx) => {
      const x = toX(lon);
      const y = toY(lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-Contrast Earth Globe: realistic landmass texture + lat/lon graticule + dotted-matrix continents + GeoJSON vector coastlines
 */
function EarthGlobe() {
  const earthTexture = useMemo(() => createRealisticEarthTexture(), []);
  useEffect(() => () => earthTexture.dispose(), [earthTexture]);
  // Dotted-matrix continent shader points
  const continentDots = useMemo(() => {
    const coords: number[] = [];
    const latStep = 2.3;
    for (let lat = -58; lat <= 82; lat += latStep) {
      const cosLat = Math.max(0.22, Math.cos((lat * Math.PI) / 180));
      const lonStep = latStep / cosLat;
      for (let lon = -180; lon < 180; lon += lonStep) {
        if (isLandPoint(lon, lat)) {
          const [x, y, z] = geoTo3D(lat, lon, GLOBE_RADIUS + 0.025);
          coords.push(x, y, z);
        }
      }
    }
    return new Float32Array(coords);
  }, []);

  // Crisp 3D vector coastline loops
  const coastlineLoops = useMemo(
    () => GEO_LAND_POLYGONS.map((land) => buildCoastlinePoints3D(land.pts, GLOBE_RADIUS + 0.038)),
    []
  );

  // Subtle lat/lon graticule lines
  const graticuleLines = useMemo(() => {
    const lines: Array<Array<[number, number, number]>> = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      const ring: Array<[number, number, number]> = [];
      for (let lon = -180; lon <= 180; lon += 6) {
        ring.push(geoTo3D(lat, lon, GLOBE_RADIUS + 0.008));
      }
      lines.push(ring);
    }
    for (let lon = -180; lon < 180; lon += 30) {
      const meridian: Array<[number, number, number]> = [];
      for (let lat = -75; lat <= 75; lat += 6) {
        meridian.push(geoTo3D(lat, lon, GLOBE_RADIUS + 0.008));
      }
      lines.push(meridian);
    }
    return lines;
  }, []);

  const dotShader = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          dotColor: { value: new THREE.Color('#38bdf8') },
        },
        vertexShader: `
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(2.8 * (24.0 / max(-mvPosition.z, 1.0)), 1.6, 5.5);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 dotColor;
          void main() {
            vec2 c = gl_PointCoord - vec2(0.5);
            if (dot(c, c) > 0.25) discard;
            gl_FragColor = vec4(dotColor, 0.78);
          }
        `,
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  return (
    <group>
      {/* Realistic Ocean + Landmass Sphere */}
      <Sphere args={[GLOBE_RADIUS, 64, 64]}>
        <meshPhongMaterial
          map={earthTexture}
          emissive="#040b16"
          specular="#164e63"
          shininess={16}
        />
      </Sphere>

      {/* Graticule grid */}
      {graticuleLines.map((pts, idx) => (
        <Line
          key={`grat-${idx}`}
          points={pts}
          color="#0ea5e9"
          lineWidth={0.7}
          transparent
          opacity={0.13}
        />
      ))}

      {/* Dotted-matrix continent fill */}
      <points material={dotShader}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[continentDots, 3]} />
        </bufferGeometry>
      </points>

      {/* Crisp Vector Coastlines */}
      {coastlineLoops.map((pts, idx) => (
        <Line
          key={`coast-${idx}`}
          points={pts}
          color="#67e8f9"
          lineWidth={1.35}
          transparent
          opacity={0.78}
        />
      ))}

      {/* Outer Fresnel Atmospheric Rim Glow */}
      <FresnelAtmosphere />
    </group>
  );
}

/**
 * Build an elevated CubicBezierCurve3 over the sphere between two lat/lon endpoints
 */
function createCubicGlobeCurve(
  srcLat: number,
  srcLon: number,
  dstLat: number,
  dstLon: number
): THREE.CubicBezierCurve3 {
  const start = new THREE.Vector3(...geoTo3D(srcLat, srcLon, GLOBE_RADIUS + 0.05));
  const end = new THREE.Vector3(...geoTo3D(dstLat, dstLon, GLOBE_RADIUS + 0.05));
  const chord = start.distanceTo(end);
  const altitude = GLOBE_RADIUS + 0.7 + chord * 0.26;

  const ctrl1 = start.clone().lerp(end, 0.28).normalize().multiplyScalar(altitude);
  const ctrl2 = start.clone().lerp(end, 0.72).normalize().multiplyScalar(altitude);

  return new THREE.CubicBezierCurve3(start, ctrl1, ctrl2, end);
}

/**
 * Surface-Normal POP Ring + Animated Expanding Red Sonar Ripple for Threat Hotspots
 */
function PopEndpointMarker({
  pop,
  isSelected,
  animate,
  onSelectPop,
}: {
  pop: WANPopNode;
  isSelected: boolean;
  animate: boolean;
  onSelectPop: (pop: WANPopNode) => void;
}) {
  const sonarRef = useRef<THREE.Mesh>(null);
  const sonarMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const phaseRef = useRef(Math.random());
  const [hovered, setHovered] = useState(false);

  const { pos, quat } = useMemo(() => {
    const p = new THREE.Vector3(...geoTo3D(pop.lat, pop.lon, GLOBE_RADIUS + 0.06));
    const normal = p.clone().normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    return { pos: p, quat: q };
  }, [pop.lat, pop.lon]);

  useFrame((_, delta) => {
    if (!pop.isThreatHotspot || !sonarRef.current || !sonarMatRef.current) return;
    if (!animate) {
      sonarRef.current.scale.setScalar(1.5);
      sonarMatRef.current.opacity = 0.45;
      return;
    }
    phaseRef.current = (phaseRef.current + delta * 0.65) % 1;
    const t = phaseRef.current;
    const scale = 1.0 + t * 2.8;
    sonarRef.current.scale.setScalar(scale);
    sonarMatRef.current.opacity = (1.0 - t) * 0.85;
  });

  const baseColor = pop.isThreatHotspot ? '#ef4444' : '#22d3ee';

  return (
    <group position={pos} quaternion={quat}>
      {/* Surface-normal POP ring */}
      <mesh>
        <ringGeometry args={[0.13, 0.21, 28]} />
        <meshBasicMaterial
          color={isSelected ? '#ffffff' : baseColor}
          side={THREE.DoubleSide}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Center beacon dot + pointer hitbox */}
      <mesh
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
          onSelectPop(pop);
        }}
      >
        <circleGeometry args={[0.26, 20]} />
        <meshBasicMaterial color={baseColor} transparent opacity={hovered ? 0.45 : 0.22} side={THREE.DoubleSide} />
      </mesh>

      {/* Expanding red sonar ripple for threat hotspots */}
      {pop.isThreatHotspot && (
        <mesh ref={sonarRef}>
          <ringGeometry args={[0.19, 0.25, 32]} />
          <meshBasicMaterial
            ref={sonarMatRef}
            color="#ef4444"
            side={THREE.DoubleSide}
            transparent
            opacity={0.75}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Hover Tooltip */}
      {hovered && (
        <Html position={[0, 0, 0.28]} center style={{ pointerEvents: 'none', zIndex: 40 }}>
          <div className="w-48 rounded-md border border-cyan-500/50 bg-slate-950/95 p-2 text-left text-[10px] font-mono text-slate-200 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1 mb-1">
              <span className="font-semibold text-white">{pop.city}</span>
              {pop.isThreatHotspot ? (
                <span className="rounded bg-rose-500/20 px-1 text-[9px] text-rose-300">HOTSPOT</span>
              ) : (
                <span className="rounded bg-cyan-500/20 px-1 text-[9px] text-cyan-300">POP</span>
              )}
            </div>
            <div>Country: {pop.country}</div>
            <div>ASN: <span className="text-cyan-300">{pop.asn}</span></div>
            <div>Active Flows: {pop.flowCount}</div>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * CubicBezierCurve3 WAN Traffic Arc + Directional Pulse + Invisible Thicker Tube Hitbox
 */
function TrafficArc({
  flow,
  isSelected,
  animate,
  onSelectFlow,
}: {
  flow: WANFlowRecord;
  isSelected: boolean;
  animate: boolean;
  onSelectFlow: (flow: WANFlowRecord) => void;
}) {
  const pulseGroupRef = useRef<THREE.Group>(null);
  const progressRef = useRef((flow.id.charCodeAt(flow.id.length - 1) % 10) / 10);
  const [hovered, setHovered] = useState(false);

  const { curve, linePoints, tubeGeo, midPoint } = useMemo(() => {
    const c = createCubicGlobeCurve(flow.source_lat, flow.source_lon, flow.dest_lat, flow.dest_lon);
    const pts = c.getPoints(44).map((v) => [v.x, v.y, v.z] as [number, number, number]);
    const tube = new THREE.TubeGeometry(c, 28, 0.24, 6, false);
    const mid = c.getPointAt(0.5);
    return { curve: c, linePoints: pts, tubeGeo: tube, midPoint: mid };
  }, [flow.source_lat, flow.source_lon, flow.dest_lat, flow.dest_lon]);

  useEffect(() => {
    return () => tubeGeo.dispose();
  }, [tubeGeo]);

  useFrame((_, delta) => {
    if (!pulseGroupRef.current) return;
    if (animate) {
      const speed = flow.severity === 'threat' ? 0.36 : flow.severity === 'high_latency' ? 0.2 : 0.28;
      progressRef.current = (progressRef.current + delta * speed) % 1;
    }
    const pos = curve.getPointAt(progressRef.current);
    pulseGroupRef.current.position.copy(pos);
  });

  const color = WAN_SEVERITY_COLORS[flow.severity];
  const highlighted = hovered || isSelected;
  const initialPos = curve.getPointAt(0);

  return (
    <group>
      {/* Crisp Bezier Arc */}
      <Line
        points={linePoints}
        color={highlighted ? '#ffffff' : color}
        lineWidth={highlighted ? 2.6 : flow.severity === 'threat' ? 1.85 : 1.35}
        transparent
        opacity={highlighted ? 0.98 : 0.62}
      />

      {/* Invisible Thicker Tube Hitbox for effortless hover & click */}
      <mesh
        geometry={tubeGeo}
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
          onSelectFlow(flow);
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Directional Packet Pulse */}
      <group ref={pulseGroupRef} position={[initialPos.x, initialPos.y, initialPos.z]}>
        <mesh>
          <sphereGeometry args={[highlighted ? 0.14 : 0.1, 10, 10]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
        </mesh>
      </group>

      {/* Raycast Hover Tooltip */}
      {hovered && (
        <Html position={[midPoint.x, midPoint.y + 0.25, midPoint.z]} center style={{ pointerEvents: 'none', zIndex: 45 }}>
          <div className="w-56 rounded-md border border-cyan-500/50 bg-slate-950/95 p-2.5 text-left font-mono text-[10px] text-slate-200 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1 mb-1">
              <span className="font-semibold text-white">
                {flow.source_city} → {flow.dest_city}
              </span>
              <span className="uppercase" style={{ color }}>
                {flow.severity.replace('_', ' ')}
              </span>
            </div>
            <div>{flow.source_ip} → {flow.dest_ip}</div>
            <div>Proto: <span className="text-cyan-300">{flow.protocol}</span> · {flow.mbps} Mbps</div>
            <div>RTT: <span className="text-amber-300">{flow.latency_ms} ms</span></div>
            <div className="mt-1 text-[9px] text-cyan-400">Click arc to inspect flow →</div>
          </div>
        </Html>
      )}
    </group>
  );
}

const MOCK_FLOW_SEEDS: WANFlowRecord[] = [
  {
    id: 'wan-flow-01',
    source_ip: '197.248.12.10',
    source_city: 'Nairobi (NBO)',
    source_country: 'KE',
    source_asn: 'AS36914 KE-IXP',
    source_lat: -1.2921,
    source_lon: 36.8219,
    dest_ip: '80.81.192.44',
    dest_city: 'Frankfurt (FRA)',
    dest_country: 'DE',
    dest_asn: 'AS6695 DE-CIX',
    dest_lat: 50.1109,
    dest_lon: 8.6821,
    bytes: 48_200_000,
    mbps: 620,
    latency_ms: 118,
    protocol: 'TLSv1.3',
    threat_score: 0.12,
    severity: 'healthy',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-02',
    source_ip: '185.220.101.4',
    source_city: 'Moscow (SVO)',
    source_country: 'RU',
    source_asn: 'AS205100 EXIT-NET',
    source_lat: 55.7558,
    source_lon: 37.6173,
    dest_ip: '197.248.12.18',
    dest_city: 'Nairobi (NBO)',
    dest_country: 'KE',
    dest_asn: 'AS36914 KE-IXP',
    dest_lat: -1.2921,
    dest_lon: 36.8219,
    bytes: 12_400_000,
    mbps: 145,
    latency_ms: 184,
    protocol: 'TCP/443 (C2)',
    threat_score: 0.94,
    severity: 'threat',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-03',
    source_ip: '80.81.192.44',
    source_city: 'Frankfurt (FRA)',
    source_country: 'DE',
    source_asn: 'AS6695 DE-CIX',
    source_lat: 50.1109,
    source_lon: 8.6821,
    dest_ip: '198.32.160.12',
    dest_city: 'Ashburn (IAD)',
    dest_country: 'US',
    dest_asn: 'AS15169 GOOGLE',
    dest_lat: 39.0438,
    dest_lon: -77.4874,
    bytes: 94_000_000,
    mbps: 940,
    latency_ms: 82,
    protocol: 'QUIC/443',
    threat_score: 0.08,
    severity: 'healthy',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-04',
    source_ip: '91.240.118.172',
    source_city: 'Shanghai (PVG)',
    source_country: 'CN',
    source_asn: 'AS4134 CHINANET',
    source_lat: 31.2304,
    source_lon: 121.4737,
    dest_ip: '80.81.192.44',
    dest_city: 'Frankfurt (FRA)',
    dest_country: 'DE',
    dest_asn: 'AS6695 DE-CIX',
    dest_lat: 50.1109,
    dest_lon: 8.6821,
    bytes: 19_500_000,
    mbps: 210,
    latency_ms: 238,
    protocol: 'SSH/22 Sweep',
    threat_score: 0.89,
    severity: 'threat',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-05',
    source_ip: '103.21.244.10',
    source_city: 'Singapore (SIN)',
    source_country: 'SG',
    source_asn: 'AS13335 CLOUDFLARE',
    source_lat: 1.3521,
    source_lon: 103.8198,
    dest_ip: '203.119.12.8',
    dest_city: 'Tokyo (NRT)',
    dest_country: 'JP',
    dest_asn: 'AS2516 KDDI',
    dest_lat: 35.6762,
    dest_lon: 139.6503,
    bytes: 61_000_000,
    mbps: 530,
    latency_ms: 68,
    protocol: 'HTTPS',
    threat_score: 0.11,
    severity: 'healthy',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-06',
    source_ip: '197.248.12.10',
    source_city: 'Nairobi (NBO)',
    source_country: 'KE',
    source_asn: 'AS36914 KE-IXP',
    source_lat: -1.2921,
    source_lon: 36.8219,
    dest_ip: '103.21.244.10',
    dest_city: 'Singapore (SIN)',
    dest_country: 'SG',
    dest_asn: 'AS13335 CLOUDFLARE',
    dest_lat: 1.3521,
    dest_lon: 103.8198,
    bytes: 28_000_000,
    mbps: 275,
    latency_ms: 214,
    protocol: 'BGP / IPSec',
    threat_score: 0.45,
    severity: 'high_latency',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-07',
    source_ip: '198.32.160.12',
    source_city: 'Ashburn (IAD)',
    source_country: 'US',
    source_asn: 'AS15169 GOOGLE',
    source_lat: 39.0438,
    source_lon: -77.4874,
    dest_ip: '200.160.2.3',
    dest_city: 'São Paulo (GRU)',
    dest_country: 'BR',
    dest_asn: 'AS22548 NIC.BR',
    dest_lat: -23.5505,
    dest_lon: -46.6333,
    bytes: 34_000_000,
    mbps: 310,
    latency_ms: 172,
    protocol: 'gRPC/8443',
    threat_score: 0.48,
    severity: 'high_latency',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-08',
    source_ip: '195.66.224.1',
    source_city: 'London (LHR)',
    source_country: 'GB',
    source_asn: 'AS5459 LINX',
    source_lat: 51.5074,
    source_lon: -0.1278,
    dest_ip: '196.223.14.2',
    dest_city: 'Johannesburg (JNB)',
    dest_country: 'ZA',
    dest_asn: 'AS37100 SEACOM',
    dest_lat: -26.2041,
    dest_lon: 28.0473,
    bytes: 41_500_000,
    mbps: 405,
    latency_ms: 162,
    protocol: 'TLSv1.3',
    threat_score: 0.18,
    severity: 'healthy',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-09',
    source_ip: '45.155.205.91',
    source_city: 'Amsterdam (AMS)',
    source_country: 'NL',
    source_asn: 'AS1200 AMS-IX',
    source_lat: 52.3676,
    source_lon: 4.9041,
    dest_ip: '198.32.160.12',
    dest_city: 'Ashburn (IAD)',
    dest_country: 'US',
    dest_asn: 'AS15169 GOOGLE',
    dest_lat: 39.0438,
    dest_lon: -77.4874,
    bytes: 16_900_000,
    mbps: 190,
    latency_ms: 94,
    protocol: 'DNS/TXT',
    threat_score: 0.87,
    severity: 'threat',
    timestamp: Date.now(),
  },
  {
    id: 'wan-flow-10',
    source_ip: '103.21.244.10',
    source_city: 'Singapore (SIN)',
    source_country: 'SG',
    source_asn: 'AS13335 CLOUDFLARE',
    source_lat: 1.3521,
    source_lon: 103.8198,
    dest_ip: '139.130.4.5',
    dest_city: 'Sydney (SYD)',
    dest_country: 'AU',
    dest_asn: 'AS1221 TELSTRA',
    dest_lat: -33.8688,
    dest_lon: 151.2093,
    bytes: 38_000_000,
    mbps: 360,
    latency_ms: 96,
    protocol: 'QUIC/443',
    threat_score: 0.09,
    severity: 'healthy',
    timestamp: Date.now(),
  },
];

function classifyFlowSeverity(t: WANTraffic): WANFlowSeverity {
  if (t.threat_score >= 0.75) return 'threat';
  if (t.threat_score >= 0.4) return 'high_latency';
  return 'healthy';
}

/**
 * WAN View 3D Globe Visualization
 */
export default function WANVisualization({
  hopVisualizations = [],
  viewMode = 'globe',
  cameraPreset = 'global',
  layerVisibility = { healthy: true, high_latency: true, threat: true },
  isPaused = false,
  autoRotate = true,
  resetCounter = 0,
  selectedFlowId = null,
  selectedPopId = null,
  onTrafficSelect,
  onPopSelect,
  onWanStatsChange,
  onCanvasReady,
  onResetCamera,
}: {
  hopVisualizations?: HopVisualization[];
  viewMode?: 'globe' | '2d';
  cameraPreset?: 'global' | 'emea' | 'ea' | 'apac';
  layerVisibility?: WANLayerVisibility;
  isPaused?: boolean;
  autoRotate?: boolean;
  resetCounter?: number;
  selectedFlowId?: string | null;
  selectedPopId?: string | null;
  onTrafficSelect?: (traffic: WANFlowRecord) => void;
  onPopSelect?: (pop: WANPopNode) => void;
  onWanStatsChange?: (summary: WANStatsSummary) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  onResetCamera?: () => void;
}) {
  const { role } = useAuth();
  const { isReducedMotion } = useViewerPreferences();

  const [wanFlows, setWanFlows] = useState<WANFlowRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const wsRef = useRef<ReturnType<typeof getWebSocketClient> | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const orbitRef = useRef<any>(null);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Camera presets & reset
  useEffect(() => {
    const ctrl = orbitRef.current;
    if (!ctrl || !ctrl.object) return;
    // Align camera positions with geoTo3D(lat, lon, dist) so presets look directly at the region!
    const presetCoords: Record<string, [number, number, number]> = {
      global: geoTo3D(18, 22, 24.5),
      emea: geoTo3D(44, 16, 19.5),
      ea: geoTo3D(0, 37, 18.5),
      apac: geoTo3D(18, 118, 20.5),
    };
    const pos = presetCoords[cameraPreset || 'global'] || presetCoords.global;
    ctrl.object.position.set(pos[0], pos[1], pos[2]);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  }, [cameraPreset, resetCounter]);

  useEffect(() => {
    if (hasInitialized) return;
    setHasInitialized(true);

    wsRef.current = getWebSocketClient();
    let settled = false;

    const fallbackToMock = () => {
      if (settled) return;
      settled = true;
      setIsLoading(false);
      setWanFlows(MOCK_FLOW_SEEDS);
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
          const unsubscribe = wsRef.current!.subscribe('wan_traffic', ((message) => {
            const traffic = message.data as WANTraffic;
            const enriched: WANFlowRecord = {
              ...traffic,
              source_city: `${traffic.source_country} POP`,
              dest_city: `${traffic.dest_country} POP`,
              source_asn: 'AS-EXT',
              dest_asn: 'AS-CORE',
              latency_ms: Math.round(45 + traffic.threat_score * 160),
              mbps: Math.max(25, Math.round((traffic.bytes || 5_000_000) / 100_000)),
              severity: classifyFlowSeverity(traffic),
            };
            setWanFlows((prev) => [...prev, enriched].slice(-40));
          }) as MessageHandler);

          unsubscribeRef.current = unsubscribe;
          setIsLoading(false);

          setTimeout(() => {
            setWanFlows((curr) => (curr.length === 0 ? MOCK_FLOW_SEEDS : curr));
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
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [hasInitialized, role]);

  // Derive unique City / POP nodes & threat hotspot flags from active wanFlows
  const popNodes = useMemo<WANPopNode[]>(() => {
    const map = new Map<string, WANPopNode>();
    wanFlows.forEach((f) => {
      const srcKey = `${f.source_lat.toFixed(2)},${f.source_lon.toFixed(2)}`;
      const existingSrc = map.get(srcKey);
      if (!existingSrc) {
        map.set(srcKey, {
          id: `pop-${srcKey}`,
          city: f.source_city,
          country: f.source_country,
          lat: f.source_lat,
          lon: f.source_lon,
          asn: f.source_asn,
          isThreatHotspot: f.severity === 'threat',
          flowCount: 1,
        });
      } else {
        existingSrc.flowCount += 1;
        if (f.severity === 'threat') existingSrc.isThreatHotspot = true;
      }

      const dstKey = `${f.dest_lat.toFixed(2)},${f.dest_lon.toFixed(2)}`;
      const existingDst = map.get(dstKey);
      if (!existingDst) {
        map.set(dstKey, {
          id: `pop-${dstKey}`,
          city: f.dest_city,
          country: f.dest_country,
          lat: f.dest_lat,
          lon: f.dest_lon,
          asn: f.dest_asn,
          isThreatHotspot: false,
          flowCount: 1,
        });
      } else {
        existingDst.flowCount += 1;
      }
    });
    return Array.from(map.values());
  }, [wanFlows]);

  // Sync live + mock telemetry up to WANViewContainer so HUD statistics never read 0
  useEffect(() => {
    if (!onWanStatsChange) return;
    const threatCount = wanFlows.filter((f) => f.severity === 'threat').length;
    onWanStatsChange({
      flows: wanFlows,
      pops: popNodes,
      activeTrafficCount: wanFlows.length,
      threatCount,
    });
  }, [wanFlows, popNodes, onWanStatsChange]);

  const visibleFlows = useMemo(
    () => wanFlows.filter((f) => layerVisibility[f.severity]),
    [wanFlows, layerVisibility]
  );

  if (isLoading && wanFlows.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#050911]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading 3D WAN globe...</p>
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
    else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      if (onResetCamera) onResetCamera();
      else {
        const pos = geoTo3D(18, 22, 24.5);
        ctrl.object.position.set(pos[0], pos[1], pos[2]);
        ctrl.target.set(0, 0, 0);
        ctrl.update();
      }
    }
  };

  const shouldAnimate = !isPaused && !isReducedMotion;

  if (viewMode === '2d') {
    const toSvgX = (lon: number) => ((lon + 180) / 360) * 1000;
    const toSvgY = (lat: number) => ((90 - lat) / 180) * 500;
    return (
      <div
        className="w-full h-full min-h-[540px] bg-[#050911] flex items-center justify-center p-2"
        role="region"
        aria-label="2D Flat WAN Map"
      >
        <svg viewBox="0 0 1000 500" className="w-full h-full max-h-[560px]" role="img" aria-label="2D equirectangular WAN map">
          <rect width="1000" height="500" fill="#070d19" rx="8" />
          {/* Graticule */}
          {[-60, -30, 0, 30, 60].map((lat) => (
            <line key={`lat-${lat}`} x1="0" y1={toSvgY(lat)} x2="1000" y2={toSvgY(lat)} stroke="#0ea5e9" strokeOpacity="0.14" strokeWidth="1" />
          ))}
          {[-120, -60, 0, 60, 120].map((lon) => (
            <line key={`lon-${lon}`} x1={toSvgX(lon)} y1="0" x2={toSvgX(lon)} y2="500" stroke="#0ea5e9" strokeOpacity="0.14" strokeWidth="1" />
          ))}
          {/* Landmasses */}
          {GEO_LAND_POLYGONS.map((land) => (
            <polygon
              key={land.name}
              points={land.pts.map(([lon, lat]) => `${toSvgX(lon)},${toSvgY(lat)}`).join(' ')}
              fill="#0f273d"
              stroke="#38bdf8"
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
          ))}
          {/* Traffic Arcs */}
          {visibleFlows.map((flow) => {
            const x1 = toSvgX(flow.source_lon);
            const y1 = toSvgY(flow.source_lat);
            const x2 = toSvgX(flow.dest_lon);
            const y2 = toSvgY(flow.dest_lat);
            const mx = (x1 + x2) / 2;
            const my = Math.min(y1, y2) - Math.max(24, Math.abs(x2 - x1) * 0.14);
            const color = WAN_SEVERITY_COLORS[flow.severity];
            return (
              <path
                key={flow.id}
                d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                fill="none"
                stroke={selectedFlowId === flow.id ? '#ffffff' : color}
                strokeWidth={selectedFlowId === flow.id ? 2.6 : 1.6}
                strokeOpacity="0.85"
                className="cursor-pointer"
                onClick={() => onTrafficSelect?.(flow)}
              />
            );
          })}
          {/* POPs */}
          {popNodes.map((pop) => (
            <circle
              key={pop.id}
              cx={toSvgX(pop.lon)}
              cy={toSvgY(pop.lat)}
              r={pop.isThreatHotspot ? 5.5 : 4}
              fill={pop.isThreatHotspot ? '#ef4444' : '#22d3ee'}
              stroke="#050911"
              strokeWidth="1.5"
              className="cursor-pointer"
              onClick={() => onPopSelect?.(pop)}
            />
          ))}
        </svg>
      </div>
    );
  }

  return (
    <WebGLErrorBoundary title="WAN 3D Globe">
      <div
        className="w-full h-full min-h-[540px] relative focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
        tabIndex={0}
        role="application"
        aria-label="Interactive 3D WAN globe. Use arrow keys to rotate, plus and minus to zoom, R to reset."
        onKeyDown={handleStageKeyDown}
      >
        <Canvas
          data-map-canvas="true"
          className="w-full h-full"
          style={{ width: '100%', height: '100%' }}
          onCreated={({ gl }) => onCanvasReady?.(gl.domElement)}
          gl={{
            antialias: true,
            alpha: false,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
          }}
        >
          <PerspectiveCamera makeDefault position={[9, 7.5, 22]} fov={52} />
          <OrbitControls
            ref={orbitRef}
            autoRotate={autoRotate && shouldAnimate}
            autoRotateSpeed={0.35}
            minDistance={13.5}
            maxDistance={42}
            enableZoom
            enablePan={false}
          />

          {/* Balanced orbital lighting */}
          <ambientLight intensity={0.85} />
          <directionalLight position={[18, 14, 20]} intensity={1.4} color="#e0f2fe" />
          <pointLight position={[-22, -12, -18]} intensity={0.6} color="#0ea5e9" />

          {/* Background Starfield */}
          <Starfield />

          {/* High-Contrast Globe + Coastlines + Dotted Continents + Fresnel Rim */}
          <EarthGlobe />

          {/* City / POP Surface-Normal Rings & Sonar Threat Hotspots */}
          {popNodes.map((pop) => (
            <PopEndpointMarker
              key={pop.id}
              pop={pop}
              isSelected={selectedPopId === pop.id}
              animate={shouldAnimate}
              onSelectPop={(p) => onPopSelect?.(p)}
            />
          ))}

          {/* CubicBezierCurve3 WAN Traffic Arcs */}
          {visibleFlows.map((flow) => (
            <TrafficArc
              key={flow.id}
              flow={flow}
              isSelected={selectedFlowId === flow.id}
              animate={shouldAnimate}
              onSelectFlow={(f) => onTrafficSelect?.(f)}
            />
          ))}

          {/* Interactive Traceroute Sequential Hop Paths */}
          {hopVisualizations.length > 0 && (
            <HopVisualizationContainer
              visualizations={hopVisualizations}
              globeRadius={GLOBE_RADIUS + 0.08}
            />
          )}

          <color attach="background" args={['#050911']} />
          <fog attach="fog" args={['#050911', 55, 105]} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
