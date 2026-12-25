'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useViewer } from '@/contexts/ViewerContext';
import { VIEWER_SITES } from '@/lib/viewerDemoData';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => <div className="flex h-[420px] items-center justify-center bg-[#04070e] text-xs text-slate-400">Loading 3D Earth…</div>,
});

const GLOBE_SITES: GlobeSite[] = VIEWER_SITES.map((s) => ({
  id: s.id,
  code: s.code,
  name: s.name,
  region: s.region,
  lat: s.lat,
  lon: s.lon,
  status: s.status === 'degraded' ? 'degraded' : 'healthy',
  loss: `${s.lossPct}%`,
  sensors: 5,
}));

const GLOBE_ARCS: Array<[string, string, 'degraded' | 'healthy']> = [
  ['site-fra', 'site-nbo', 'degraded'],
  ['site-fra', 'site-iad', 'healthy'],
  ['site-fra', 'site-sin', 'healthy'],
  ['site-iad', 'site-gru', 'healthy'],
];

export default function ViewerGlobeView() {
  const { selectEntity } = useViewer();
  const [viewMode, setViewMode] = useState<'globe' | '2d'>('globe');
  const [showTable, setShowTable] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs">
        <div className="flex gap-1 rounded border border-slate-400/20 bg-[#04070e] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('globe')}
            className={`rounded px-2.5 py-1 ${viewMode === 'globe' ? 'bg-emerald-500/20 text-emerald-200' : 'text-slate-400'}`}
          >
            3D Globe
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`rounded px-2.5 py-1 ${viewMode === '2d' ? 'bg-emerald-500/20 text-emerald-200' : 'text-slate-400'}`}
          >
            2D Map
          </button>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="rounded border border-slate-400/20 bg-[#04070e] px-3 py-1 text-slate-200 hover:border-emerald-400/40"
        >
          {showTable ? 'Hide Site Table' : 'Show Site Table'}
        </button>
      </div>

      <div className="h-[440px] w-full overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f] p-2">
        <CesiumGlobe
          sites={GLOBE_SITES}
          arcs={GLOBE_ARCS}
          focusSiteId="all"
          viewMode={viewMode}
          layers={{ sites: true, arcs: true, sensors: true, labels: true }}
          onSelectSite={(site) =>
            selectEntity({
              type: 'site',
              id: site.id,
              label: `${site.code} · ${site.name}`,
              data: { status: site.status, loss: site.loss, region: site.region },
            })
          }
        />
      </div>

      {showTable && (
        <div className="overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-400/15 bg-[#070c16] text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-2">Site</th>
                <th className="px-4 py-2">Region</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">RTT</th>
                <th className="px-4 py-2">Loss</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10 font-mono">
              {VIEWER_SITES.map((s) => (
                <tr key={s.id} className="hover:bg-white/5">
                  <td className="px-4 py-2 text-emerald-300">{s.code} · {s.name}</td>
                  <td className="px-4 py-2 text-slate-300">{s.region}</td>
                  <td className="px-4 py-2 uppercase text-slate-200">{s.status}</td>
                  <td className="px-4 py-2 text-slate-300">{s.rttMs} ms</td>
                  <td className="px-4 py-2 text-slate-300">{s.lossPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
