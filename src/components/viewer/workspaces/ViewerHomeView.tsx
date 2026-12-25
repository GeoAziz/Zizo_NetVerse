'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useViewer } from '@/contexts/ViewerContext';
import { VIEWER_SITES, VIEWER_SERVICES, VIEWER_INCIDENTS, VIEWER_REPORTS } from '@/lib/viewerDemoData';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';
import { ArrowUpRight, Globe2 } from 'lucide-react';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => <div className="flex h-56 items-center justify-center bg-[#04070e] text-xs text-slate-400">Loading 3D Earth…</div>,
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
];

export default function ViewerHomeView() {
  const { navigateTo, selectEntity } = useViewer();

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div className="text-[11px] text-slate-400">Monitored PoPs</div>
          <div className="mt-1 font-mono text-xl font-semibold text-emerald-400">{VIEWER_SITES.length}</div>
        </div>
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div className="text-[11px] text-slate-400">Active Incidents</div>
          <div className="mt-1 font-mono text-xl font-semibold text-red-400">{VIEWER_INCIDENTS.length}</div>
        </div>
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div className="text-[11px] text-slate-400">Core Services</div>
          <div className="mt-1 font-mono text-xl font-semibold text-cyan-300">{VIEWER_SERVICES.length}</div>
        </div>
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div className="text-[11px] text-slate-400">Published Briefs</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-200">{VIEWER_REPORTS.length}</div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Globe Card */}
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5 xl:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Globe2 className="h-4 w-4 text-emerald-400" />
              Global Network Status
            </div>
            <button
              type="button"
              onClick={() => navigateTo('globe')}
              className="inline-flex items-center gap-1 text-[11px] text-emerald-300 hover:underline"
            >
              Open Globe Explorer <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <div className="h-64 w-full overflow-hidden rounded bg-[#04070e]">
            <CesiumGlobe
              sites={GLOBE_SITES}
              arcs={GLOBE_ARCS}
              focusSiteId="all"
              viewMode="globe"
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
        </div>

        {/* Active Incidents & Services */}
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Active Incidents</h3>
              <button type="button" onClick={() => navigateTo('incidents')} className="text-[11px] text-emerald-300 hover:underline">
                View All
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {VIEWER_INCIDENTS.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => selectEntity({ type: 'incident', id: inc.id, label: inc.title, data: { severity: inc.severity, status: inc.status } })}
                  className="w-full rounded border border-slate-400/10 bg-[#070c16] p-2.5 text-left hover:border-emerald-400/35"
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-red-300">{inc.id}</span>
                    <span className="uppercase text-slate-400">{inc.status}</span>
                  </div>
                  <div className="mt-1 font-medium text-slate-100">{inc.title}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">Service Health</h3>
            <div className="space-y-1.5 text-xs">
              {VIEWER_SERVICES.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => selectEntity({ type: 'service', id: svc.id, label: svc.name, data: { status: svc.status, sla: `${svc.slaPct}%` } })}
                  className="flex w-full items-center justify-between rounded border border-slate-400/10 bg-[#070c16] px-2.5 py-1.5 text-left hover:border-emerald-400/35"
                >
                  <span className="text-slate-200">{svc.name}</span>
                  <span className={`font-mono text-[10px] uppercase ${svc.status === 'operational' ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {svc.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
