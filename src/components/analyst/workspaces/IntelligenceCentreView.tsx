'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useAnalyst } from '@/contexts/AnalystContext';
import { ANALYST_SITES } from '@/lib/analystDemoData';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';
import { Search, CheckCircle2, ArrowUpRight, ShieldAlert, FolderKanban, Globe2, Maximize2 } from 'lucide-react';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 w-full items-center justify-center rounded bg-[#04070e] text-xs text-slate-400">
      Loading 3D Earth…
    </div>
  ),
});

const GLOBE_SITES: GlobeSite[] = ANALYST_SITES.map((s) => ({
  id: s.id,
  code: s.code,
  name: s.name,
  region: s.region,
  lat: s.lat,
  lon: s.lon,
  status: s.status === 'degraded' ? 'degraded' : 'healthy',
  loss: `${s.lossPct}%`,
  sensors: s.activeSignals + 2,
}));

const GLOBE_ARCS: Array<[string, string, 'degraded' | 'healthy']> = [
  ['site-fra', 'site-nbo', 'degraded'],
  ['site-fra', 'site-iad', 'healthy'],
  ['site-fra', 'site-sin', 'healthy'],
];

const SEV_STYLE: Record<string, string> = {
  critical: 'border-red-500/35 bg-red-500/15 text-red-300',
  high: 'border-orange-500/35 bg-orange-500/15 text-orange-300',
  medium: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  low: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
};

function Sparkline({ points, color }: { points: string; color: string }) {
  return (
    <svg viewBox="0 0 80 22" className="h-5 w-20">
      <polyline fill="none" stroke={color} strokeWidth={1.75} points={points} />
    </svg>
  );
}

export default function IntelligenceCentreView() {
  const {
    signals,
    investigations,
    activeInvId,
    selectEntity,
    acknowledgeSignals,
    escalateSignals,
    linkSignalsToInvestigation,
    navigateToWorkspace,
  } = useAnalyst();

  const [query, setQuery] = useState('');
  const [sevFilter, setSevFilter] = useState('all');
  const [globeRot, setGlobeRot] = useState(0);

  const activeInv = investigations.find((i) => i.id === activeInvId) ?? investigations[0];
  const filtered = signals.filter((s) => {
    const matchQ =
      !query.trim() ||
      s.id.toLowerCase().includes(query.toLowerCase()) ||
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.summary.toLowerCase().includes(query.toLowerCase());
    const matchSev = sevFilter === 'all' || s.severity === sevFilter;
    return matchQ && matchSev;
  });

  const critCount = signals.filter((s) => s.severity === 'critical').length;
  const unackCount = signals.filter((s) => s.status === 'new').length;
  const degradedSites = ANALYST_SITES.filter((s) => s.status !== 'healthy').length;
  const linkedIncidents = investigations.filter((i) => Boolean(i.incidentId)).length;

  return (
    <div className="space-y-4">
      {/* 5 KPI Cards with Sparklines */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div>
            <div className="text-[11px] text-slate-400">Critical Signals</div>
            <div className="mt-1 font-mono text-xl font-semibold text-red-400">{critCount}</div>
          </div>
          <Sparkline points="0,18 16,16 32,14 48,8 64,6 80,4" color="#ef4444" />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div>
            <div className="text-[11px] text-slate-400">Unacknowledged</div>
            <div className="mt-1 font-mono text-xl font-semibold text-amber-300">{unackCount}</div>
          </div>
          <Sparkline points="0,10 16,14 32,12 48,16 64,10 80,8" color="#f59e0b" />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div>
            <div className="text-[11px] text-slate-400">Active Cases</div>
            <div className="mt-1 font-mono text-xl font-semibold text-cyan-300">{investigations.length}</div>
          </div>
          <Sparkline points="0,16 16,16 32,12 48,12 64,10 80,10" color="#22d3ee" />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div>
            <div className="text-[11px] text-slate-400">Degraded Sites</div>
            <div className="mt-1 font-mono text-xl font-semibold text-orange-300">
              {degradedSites} / {ANALYST_SITES.length}
            </div>
          </div>
          <Sparkline points="0,18 16,18 32,15 48,11 64,9 80,9" color="#f97316" />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div>
            <div className="text-[11px] text-slate-400">Linked Incidents</div>
            <div className="mt-1 font-mono text-xl font-semibold text-purple-300">{linkedIncidents}</div>
          </div>
          <Sparkline points="0,16 16,14 32,14 48,10 64,10 80,8" color="#a855f7" />
        </div>
      </div>

      {/* Interactive Globe + Live Signal Feed */}
      <div className="grid gap-4 xl:grid-cols-3">
        {/* Left: Interactive Globe + Prioritised Action Queue */}
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Globe2 className="h-4 w-4 text-cyan-400" />
                Global Intelligence Globe
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGlobeRot((r) => (r + 30) % 360)}
                  className="rounded border border-slate-400/20 bg-[#04070e] px-2 py-0.5 text-[10px] text-slate-300 hover:text-white"
                >
                  Rotate
                </button>
                <button
                  type="button"
                  onClick={() => navigateToWorkspace('global-network')}
                  className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-300 hover:bg-cyan-500/20"
                >
                  <Maximize2 className="h-3 w-3" />
                  Expand
                </button>
              </div>
            </div>
            <div className="h-52 w-full overflow-hidden rounded bg-[#04070e]">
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

          {/* Prioritised Action Queue */}
          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              Prioritised Action Queue
            </h3>
            <div className="space-y-2 text-xs">
              {signals.slice(0, 3).map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded border border-slate-400/10 bg-[#070c16] px-2.5 py-2">
                  <div className="min-w-0 pr-2">
                    <div className="font-mono text-[11px] text-cyan-300">{s.id}</div>
                    <div className="truncate text-[11px] text-slate-200">{s.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => acknowledgeSignals([s.id])}
                    className="shrink-0 rounded border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-500/20"
                  >
                    Triage
                  </button>
                </div>
              ))}
            </div>
          </div>

          {activeInv && (
            <div className="rounded-lg border border-cyan-400/25 bg-[#0a111f] p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-cyan-300">{activeInv.id}</span>
                <button
                  type="button"
                  onClick={() => navigateToWorkspace('investigation-workspace')}
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:underline"
                >
                  Open <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
              <h3 className="mt-1 text-xs font-semibold text-slate-100">{activeInv.title}</h3>
              <p className="mt-1 text-[11px] text-slate-400">{activeInv.hypothesis}</p>
            </div>
          )}
        </div>

        {/* Right 2 Columns: Live Signal Feed */}
        <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Live Intelligence Feed</h2>
              <p className="text-[11px] text-slate-400">Click any signal to inspect; triage with Undo support.</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter signals..."
                  className="rounded-md border border-slate-400/20 bg-[#04070e] py-1 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-500"
                />
              </div>
              <select
                value={sevFilter}
                onChange={(e) => setSevFilter(e.target.value)}
                className="rounded-md border border-slate-400/20 bg-[#04070e] px-2 py-1 text-xs text-slate-200"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            {filtered.map((sig) => (
              <div
                key={sig.id}
                onClick={() =>
                  selectEntity({
                    type: 'signal',
                    id: sig.id,
                    label: sig.title,
                    data: {
                      severity: sig.severity,
                      status: sig.status,
                      site: sig.siteId,
                      device: sig.deviceId,
                      confidence: sig.confidence,
                    },
                  })
                }
                className="cursor-pointer rounded-lg border border-slate-400/15 bg-[#070c16] p-3 transition hover:border-cyan-400/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${SEV_STYLE[sig.severity]}`}>
                      {sig.severity}
                    </span>
                    <span className="font-mono text-xs font-semibold text-cyan-300">{sig.id}</span>
                    <span className="text-xs font-medium text-slate-100">{sig.title}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono uppercase text-slate-300">
                      {sig.status}
                    </span>
                    <span>{sig.relativeTime}</span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-slate-400">{sig.summary}</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/10 pt-2">
                  <div className="flex flex-wrap gap-3 text-[11px]">
                    {sig.metrics.map((m) => (
                      <span key={m.label} className="text-slate-400">
                        {m.label}: <span className="font-mono text-slate-200">{m.value}</span>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => acknowledgeSignals([sig.id])}
                      className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Ack
                    </button>
                    <button
                      type="button"
                      onClick={() => escalateSignals([sig.id])}
                      className="inline-flex items-center gap-1 rounded border border-orange-400/30 bg-orange-500/10 px-2 py-0.5 text-[11px] text-orange-300 hover:bg-orange-500/20"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      Escalate
                    </button>
                    {activeInv && (
                      <button
                        type="button"
                        onClick={() => linkSignalsToInvestigation([sig.id], activeInv.id)}
                        className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-300 hover:bg-cyan-500/20"
                      >
                        <FolderKanban className="h-3 w-3" />
                        Link Case
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
