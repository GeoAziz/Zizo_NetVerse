'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useNorthstar } from '@/contexts/NorthstarContext';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#05080f] text-xs text-slate-400">
      Loading CesiumJS 3D Earth…
    </div>
  ),
});

export const NORTHSTAR_SITES: GlobeSite[] = [
  { id: 'site-nbo', code: 'NBO-01', name: 'Nairobi Regional Hub', region: 'Africa East', lat: -1.29, lon: 36.82, status: 'degraded', loss: '4.8%', sensors: 4 },
  { id: 'site-fra', code: 'FRA-01', name: 'Frankfurt Core', region: 'EU Central', lat: 50.11, lon: 8.68, status: 'healthy', loss: '0.01%', sensors: 8 },
  { id: 'site-sin', code: 'SIN-01', name: 'Singapore Edge', region: 'APAC South', lat: 1.35, lon: 103.82, status: 'healthy', loss: '0.02%', sensors: 6 },
  { id: 'site-iad', code: 'IAD-01', name: 'Virginia Core', region: 'US East', lat: 38.9, lon: -77.04, status: 'healthy', loss: '0.01%', sensors: 10 },
  { id: 'site-gru', code: 'GRU-01', name: 'São Paulo Edge', region: 'LATAM', lat: -23.55, lon: -46.63, status: 'healthy', loss: '0.04%', sensors: 3 },
  { id: 'site-tyo', code: 'TYO-01', name: 'Tokyo Edge', region: 'APAC North', lat: 35.68, lon: 139.76, status: 'healthy', loss: '0.02%', sensors: 5 },
  { id: 'site-lon', code: 'LON-01', name: 'London Core', region: 'EU West', lat: 51.51, lon: -0.13, status: 'healthy', loss: '0.01%', sensors: 7 },
  { id: 'site-nyc', code: 'NYC-01', name: 'New York Edge', region: 'US East', lat: 40.71, lon: -74.01, status: 'healthy', loss: '0.02%', sensors: 6 },
  { id: 'site-syd', code: 'SYD-01', name: 'Sydney Edge', region: 'APAC South', lat: -33.87, lon: 151.21, status: 'healthy', loss: '0.03%', sensors: 4 },
  { id: 'site-dxb', code: 'DXB-01', name: 'Dubai Hub', region: 'MENA', lat: 25.2, lon: 55.27, status: 'healthy', loss: '0.02%', sensors: 5 },
  { id: 'site-yyz', code: 'YYZ-01', name: 'Toronto Edge', region: 'CA East', lat: 43.65, lon: -79.38, status: 'healthy', loss: '0.01%', sensors: 4 },
  { id: 'site-ams', code: 'AMS-01', name: 'Amsterdam Core', region: 'EU West', lat: 52.37, lon: 4.9, status: 'healthy', loss: '0.01%', sensors: 6 },
];
const SITES = NORTHSTAR_SITES;

const ARCS: Array<[string, string, 'degraded' | 'healthy']> = [
  ['site-fra', 'site-nbo', 'degraded'],
  ['site-sin', 'site-nbo', 'healthy'],
  ['site-iad', 'site-fra', 'healthy'],
  ['site-fra', 'site-sin', 'healthy'],
  ['site-sin', 'site-tyo', 'healthy'],
  ['site-iad', 'site-gru', 'healthy'],
  ['site-lon', 'site-nyc', 'healthy'],
  ['site-ams', 'site-fra', 'healthy'],
  ['site-dxb', 'site-sin', 'healthy'],
];

export default function GlobalNetworkView({ compact = false }: { compact?: boolean }) {
  const { focusSiteId, setFocusSiteId, selectEntity, navigateToWorkspace } = useNorthstar();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'globe' | '2d'>('globe');
  const [layers, setLayers] = useState({
    sites: true,
    arcs: true,
    sensors: true,
    labels: true,
  });

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col gap-3 bg-[#05080f] ${
        isFullscreen
          ? 'h-screen w-screen p-3'
          : compact
            ? 'h-[360px] min-h-[300px]'
            : 'h-[calc(100dvh-140px)] min-h-[480px]'
      }`}
    >
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-400/15 bg-[#0c1320] px-3 py-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('globe')}
            className={`rounded px-2.5 py-1 ${viewMode === 'globe' ? 'bg-cyan-400/20 text-cyan-300' : 'text-slate-400 hover:bg-white/5'}`}
          >
            3D Globe (CesiumJS)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`rounded px-2.5 py-1 ${viewMode === '2d' ? 'bg-cyan-400/20 text-cyan-300' : 'text-slate-400 hover:bg-white/5'}`}
          >
            2D Map
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['sites', 'arcs', 'sensors', 'labels'] as const).map((layer) => (
            <label key={layer} className="flex cursor-pointer items-center gap-1 text-slate-300">
              <input
                type="checkbox"
                checked={layers[layer]}
                onChange={() => setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }))}
                className="accent-cyan-400"
              />
              <span className="capitalize">{layer}</span>
            </label>
          ))}
          <button
            type="button"
            onClick={() => setFocusSiteId('all')}
            className="rounded border border-slate-400/20 px-2.5 py-1 text-slate-300 hover:bg-white/5"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-cyan-300 hover:bg-cyan-400/20"
          >
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
        </div>
      </div>

      {/* Full-bleed CesiumJS Globe */}
      <div className="relative flex-1 overflow-hidden rounded-lg border border-slate-400/15 bg-[#05080f]">
        <CesiumGlobe
          sites={SITES}
          arcs={ARCS}
          focusSiteId={focusSiteId}
          viewMode={viewMode}
          layers={layers}
          onSelectSite={(site) => {
            setFocusSiteId(site.id);
            selectEntity({
              type: 'site',
              id: site.id,
              label: site.name,
              data: site as unknown as Record<string, unknown>,
            });
          }}
          onSelectArc={(arc) => {
            selectEntity({
              type: 'link',
              id: arc.id,
              label: arc.label,
              data: arc as unknown as Record<string, unknown>,
            });
          }}
        />

        {/* Site Strip */}
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
          {SITES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setFocusSiteId(s.id);
                selectEntity({
                  type: 'site',
                  id: s.id,
                  label: s.name,
                  data: s as unknown as Record<string, unknown>,
                });
              }}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] backdrop-blur ${
                focusSiteId === s.id
                  ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                  : 'border-slate-400/20 bg-[#080d16]/85 text-slate-300 hover:border-slate-400/40'
              }`}
            >
              <span className={s.status === 'degraded' || s.status === 'offline' ? 'text-red-400' : s.status === 'warning' ? 'text-amber-400' : 'text-emerald-400'}>● </span>
              {s.code}
            </button>
          ))}
          {focusSiteId !== 'all' && (
            <button
              type="button"
              onClick={() => navigateToWorkspace('topology')}
              className="ml-auto rounded-md border border-cyan-400/30 bg-cyan-400/15 px-2.5 py-1 text-[11px] font-medium text-cyan-300"
            >
              Open Site Topology →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
