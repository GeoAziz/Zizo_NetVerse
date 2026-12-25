'use client';

import React, { useEffect, useRef } from 'react';
import 'cesium/Build/Cesium/Widgets/widgets.css';

export interface GlobeSite {
  id: string;
  code: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  status: 'healthy' | 'warning' | 'degraded' | 'offline';
  loss: string;
  sensors: number;
}

export interface CesiumGlobeProps {
  sites: GlobeSite[];
  arcs: Array<[string, string, 'degraded' | 'healthy']>;
  focusSiteId: string;
  viewMode: 'globe' | '2d';
  layers: {
    sites: boolean;
    arcs: boolean;
    sensors: boolean;
    labels: boolean;
  };
  onSelectSite: (site: GlobeSite) => void;
  onSelectArc?: (arc: { id: string; label: string; status: string; latency: string; loss: string; utilization: string }) => void;
}

export default function CesiumGlobe({
  sites,
  arcs,
  focusSiteId,
  viewMode,
  layers,
  onSelectSite,
  onSelectArc,
}: CesiumGlobeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<import('cesium').Viewer | null>(null);
  const [viewerReady, setViewerReady] = React.useState(false);
  const [hoveredArc, setHoveredArc] = React.useState<{
    x: number;
    y: number;
    label: string;
    status: string;
    latency: string;
    loss: string;
    utilization: string;
  } | null>(null);
  const onSelectRef = useRef(onSelectSite);
  onSelectRef.current = onSelectSite;
  const onSelectArcRef = useRef(onSelectArc);
  onSelectArcRef.current = onSelectArc;

  useEffect(() => {
    let destroyed = false;

    async function init() {
      if (!containerRef.current) return;
      (window as unknown as Record<string, string>).CESIUM_BASE_URL = '/cesium';
      const Cesium = await import('cesium');
      if (destroyed || !containerRef.current) return;

      const baseLayer = new Cesium.ImageryLayer(
        new Cesium.OpenStreetMapImageryProvider({
          url: 'https://tile.openstreetmap.org/',
        })
      );
      baseLayer.brightness = 0.35;
      baseLayer.contrast = 1.3;
      baseLayer.saturation = 0.25;

      const viewer = new Cesium.Viewer(containerRef.current, {
        baseLayer,
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        animation: false,
        timeline: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false,
        creditContainer: document.createElement('div'),
      });

      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#05080f');
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#081224');
      viewer.scene.globe.enableLighting = false;

      // Frame EMEA / APAC corridor (FRA-01 <-> NBO-01 <-> SIN-01) on initial load
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(32, 18, 11500000),
      });

      const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction((movement: { position: import('cesium').Cartesian2 }) => {
        const picked = viewer.scene.pick(movement.position);
        if (Cesium.defined(picked) && picked.id?.properties?.siteId) {
          const siteId = picked.id.properties.siteId.getValue();
          const found = sites.find((s) => s.id === siteId);
          if (found) onSelectRef.current(found);
        } else if (Cesium.defined(picked) && picked.id?.properties?.arcId && onSelectArcRef.current) {
          const p = picked.id.properties;
          onSelectArcRef.current({
            id: p.arcId.getValue(),
            label: p.arcLabel.getValue(),
            status: p.arcStatus.getValue(),
            latency: p.arcLatency.getValue(),
            loss: p.arcLoss.getValue(),
            utilization: p.arcUtil.getValue(),
          });
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      handler.setInputAction((movement: { endPosition: import('cesium').Cartesian2 }) => {
        const picked = viewer.scene.pick(movement.endPosition);
        if (Cesium.defined(picked) && picked.id?.properties?.arcId) {
          const p = picked.id.properties;
          setHoveredArc({
            x: movement.endPosition.x,
            y: movement.endPosition.y,
            label: p.arcLabel.getValue(),
            status: p.arcStatus.getValue(),
            latency: p.arcLatency.getValue(),
            loss: p.arcLoss.getValue(),
            utilization: p.arcUtil.getValue(),
          });
          viewer.scene.canvas.style.cursor = 'pointer';
        } else {
          setHoveredArc(null);
          viewer.scene.canvas.style.cursor = 'grab';
        }
      }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

      viewerRef.current = viewer;
      setViewerReady(true);
    }

    init();

    return () => {
      destroyed = true;
      if (viewerRef.current && !viewerRef.current.isDestroyed()) {
        viewerRef.current.destroy();
        viewerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync entities (sites & arcs)
  useEffect(() => {
    let cancelled = false;
    async function syncEntities() {
      const viewer = viewerRef.current;
      if (!viewer || viewer.isDestroyed()) return;
      const Cesium = await import('cesium');
      if (cancelled || viewer.isDestroyed()) return;

      viewer.entities.removeAll();

      if (layers.arcs) {
        const startMs = Date.now();
        arcs.forEach(([aId, bId, status], arcIdx) => {
          const a = sites.find((s) => s.id === aId);
          const b = sites.find((s) => s.id === bId);
          if (!a || !b) return;

          const steps = 20;
          const coords: number[] = [];
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const lon = a.lon + (b.lon - a.lon) * t;
            const lat = a.lat + (b.lat - a.lat) * t;
            const alt = Math.sin(t * Math.PI) * 480000 + 20000;
            coords.push(lon, lat, alt);
          }

          const arcColor =
            status === 'degraded'
              ? Cesium.Color.fromCssColorString('#ef4444')
              : Cesium.Color.fromCssColorString('#22d3ee');

          viewer.entities.add({
            properties: {
              arcId: `${a.id}-${b.id}`,
              arcLabel: `${a.code} ⇄ ${b.code}`,
              arcStatus: status,
              arcLatency: status === 'degraded' ? '142 ms' : '28 ms',
              arcLoss: status === 'degraded' ? '4.8%' : '0.01%',
              arcUtil: status === 'degraded' ? '84% (8.4 Gbps)' : '42% (4.2 Gbps)',
            },
            polyline: {
              positions: Cesium.Cartesian3.fromDegreesArrayHeights(coords),
              width: status === 'degraded' ? 4.5 : 3,
              material: new Cesium.PolylineGlowMaterialProperty({
                glowPower: 0.3,
                color: arcColor.withAlpha(status === 'degraded' ? 0.95 : 0.78),
              }),
            },
          });

          // Animated flow pulse along the elevated arc
          viewer.entities.add({
            position: new Cesium.CallbackProperty(() => {
              const elapsed = (Date.now() - startMs) / 1000;
              const t = ((elapsed * (status === 'degraded' ? 0.45 : 0.28) + arcIdx * 0.17) % 1 + 1) % 1;
              const lon = a.lon + (b.lon - a.lon) * t;
              const lat = a.lat + (b.lat - a.lat) * t;
              const alt = Math.sin(t * Math.PI) * 480000 + 20000;
              return Cesium.Cartesian3.fromDegrees(lon, lat, alt);
            }, false) as unknown as import('cesium').PositionProperty,
            point: {
              pixelSize: status === 'degraded' ? 7 : 5,
              color: arcColor,
              outlineColor: Cesium.Color.WHITE,
              outlineWidth: 1,
            },
          });
        });
      }

      if (layers.sites) {
        sites.forEach((site) => {
          const isFocused = focusSiteId === site.id;
          const color =
            site.status === 'degraded'
              ? Cesium.Color.fromCssColorString('#ef4444')
              : Cesium.Color.fromCssColorString('#22d3ee');

          viewer.entities.add({
            position: Cesium.Cartesian3.fromDegrees(site.lon, site.lat, 15000),
            properties: { siteId: site.id },
            point: {
              pixelSize: isFocused ? 13 : 9,
              color,
              outlineColor: Cesium.Color.fromCssColorString('#05080f'),
              outlineWidth: 2,
            },
            ellipse:
              site.status === 'degraded' || isFocused
                ? {
                    semiMinorAxis: 180000,
                    semiMajorAxis: 180000,
                    material: color.withAlpha(0.18),
                    outline: true,
                    outlineColor: color.withAlpha(0.7),
                  }
                : undefined,
            label: layers.labels
              ? {
                  text: site.code,
                  font: '11px JetBrains Mono, monospace',
                  fillColor: Cesium.Color.fromCssColorString('#e6edf6'),
                  outlineColor: Cesium.Color.fromCssColorString('#05080f'),
                  outlineWidth: 3,
                  style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                  pixelOffset: new Cesium.Cartesian2(12, 0),
                  horizontalOrigin: Cesium.HorizontalOrigin.LEFT,
                }
              : undefined,
          });
        });
      }
      if (layers.sensors) {
        sites.forEach((site) => {
          for (let i = 0; i < Math.min(site.sensors, 3); i++) {
            const offsetLon = site.lon + (i - 1) * 0.45;
            const offsetLat = site.lat + (i % 2 === 0 ? 0.35 : -0.35);
            viewer.entities.add({
              position: Cesium.Cartesian3.fromDegrees(offsetLon, offsetLat, 10000),
              point: {
                pixelSize: 5,
                color: Cesium.Color.fromCssColorString('#10b981'),
                outlineColor: Cesium.Color.fromCssColorString('#05080f'),
                outlineWidth: 1,
              },
            });
          }
        });
      }
    }
    syncEntities();
    return () => {
      cancelled = true;
    };
  }, [viewerReady, sites, arcs, focusSiteId, layers]);

  // Sync 3D / 2D mode
  useEffect(() => {
    async function syncMode() {
      const viewer = viewerRef.current;
      if (!viewer || viewer.isDestroyed()) return;
      const Cesium = await import('cesium');
      if (viewer.isDestroyed()) return;
      if (viewMode === '2d') {
        viewer.scene.morphTo2D(0.6);
      } else {
        viewer.scene.morphTo3D(0.6);
      }
    }
    syncMode();
  }, [viewMode]);

  // Fly to focused site
  useEffect(() => {
    async function flyToSite() {
      const viewer = viewerRef.current;
      if (!viewer || viewer.isDestroyed() || focusSiteId === 'all') return;
      const target = sites.find((s) => s.id === focusSiteId);
      if (!target) return;
      const Cesium = await import('cesium');
      if (viewer.isDestroyed()) return;
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(target.lon, target.lat, 3200000),
        duration: 1.0,
      });
    }
    flyToSite();
  }, [focusSiteId, sites]);

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        role="application"
        aria-label="CesiumJS 3D Global Network Globe"
        className="h-full w-full"
      />
      {hoveredArc && (
        <div
          style={{ left: hoveredArc.x + 14, top: hoveredArc.y + 14 }}
          className="pointer-events-none absolute z-20 rounded-md border border-slate-400/25 bg-[#080d16]/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur"
        >
          <div className="flex items-center gap-2 font-mono font-semibold text-slate-100">
            <span>{hoveredArc.label}</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${
                hoveredArc.status === 'degraded'
                  ? 'bg-red-500/20 text-red-300'
                  : 'bg-cyan-400/15 text-cyan-300'
              }`}
            >
              {hoveredArc.status}
            </span>
          </div>
          <div className="mt-1 flex gap-3 font-mono text-[10px] text-slate-400">
            <span>RTT: {hoveredArc.latency}</span>
            <span>Loss: {hoveredArc.loss}</span>
            <span>Util: {hoveredArc.utilization}</span>
          </div>
        </div>
      )}
    </div>
  );
}
