'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNorthstar } from '@/contexts/NorthstarContext';
import { getCommandSummary } from '@/lib/northstarApi';
import { DEMO_COMMAND_SUMMARY } from '@/lib/northstarDemoData';
import GlobalNetworkView, { NORTHSTAR_SITES } from './GlobalNetworkView';

export default function CommandCentreView() {
  const { focusSiteId, selectEntity, navigateToWorkspace, setFocusSiteId } = useNorthstar();

  const { data, isLoading, error } = useQuery({
    queryKey: ['northstar', 'command-summary', focusSiteId],
    queryFn: () => getCommandSummary(focusSiteId),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg border border-slate-400/15 bg-[#0c1320]" />
        ))}
      </div>
    );
  }

  const summary = error ? DEMO_COMMAND_SUMMARY : data ?? DEMO_COMMAND_SUMMARY;
  const kpis = summary.kpis;
  const healthySites = NORTHSTAR_SITES.filter((site) => site.status === 'healthy').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded border border-amber-400/25 bg-amber-400/10 px-2 py-1 font-mono text-[10px] text-amber-200">
          {error ? 'SIMULATED REFERENCE SNAPSHOT' : 'LIVE OPERATIONAL SUMMARY'}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => navigateToWorkspace('globe')} className="rounded-md border border-slate-400/20 bg-[#0c1320] px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/40">
            Open Full Globe ↗
          </button>
          <button type="button" onClick={() => navigateToWorkspace('telemetry')} className="rounded-md border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-200 hover:bg-cyan-400/15">
            View Telemetry
          </button>
        </div>
      </div>
      {error && (
        <div role="status" className="rounded-md border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-[11px] text-amber-200">
          Live Command Centre data is unavailable; this page is showing the clearly labeled reference snapshot.
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Network Health', value: `${healthySites}/${NORTHSTAR_SITES.length}`, detail: 'regional sites healthy', color: 'text-amber-300', target: 'infrastructure' as const },
          { label: 'Active Incidents', value: String(kpis.active_incidents), detail: 'shared response queue', color: 'text-red-300', target: 'incidents' as const },
          { label: 'Managed Devices', value: String(kpis.total_devices), detail: 'infrastructure inventory', color: 'text-slate-100', target: 'infrastructure' as const },
          { label: 'Sensors & Agents', value: String(kpis.total_sensors), detail: `${kpis.degraded_sensors} degraded or offline`, color: 'text-cyan-300', target: 'sensors' as const },
        ].map((item) => (
          <button key={item.label} type="button" onClick={() => navigateToWorkspace(item.target)} className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-3 text-left transition hover:border-cyan-400/35">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">{item.label}</div>
            <div className={`mt-1 font-mono text-2xl font-semibold ${item.color}`}>{item.value}</div>
            <div className="mt-1 text-[11px] text-slate-400">{item.detail}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.55fr)_minmax(330px,1fr)]">
        <div className="space-y-4">
          <section className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Global Network Overview <span className="font-normal normal-case text-slate-500">· interactive preview</span></h2>
              <button type="button" onClick={() => navigateToWorkspace('globe')} className="text-[11px] text-cyan-300 hover:underline">Immersive Workspace ↗</button>
            </div>
            <GlobalNetworkView compact />
          </section>

          <section className="rounded-lg border border-amber-400/25 bg-amber-400/5 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-200">Needs Attention · Priority Work</h2>
              <button type="button" onClick={() => navigateToWorkspace('incidents')} className="text-[11px] text-cyan-300 hover:underline">View Incidents →</button>
            </div>
            {summary.active_incidents?.length ? (
              <div className="space-y-1.5">
                {summary.active_incidents.map((inc) => (
                  <button key={inc.id} type="button" onClick={() => { selectEntity({ type: 'incident', id: inc.id, label: inc.title, data: inc }); navigateToWorkspace('incidents'); }} className="flex w-full items-center justify-between gap-3 rounded-md border border-slate-400/10 bg-[#111a2b] px-3 py-2 text-left text-xs hover:border-cyan-400/30">
                    <span><span className="font-mono text-cyan-300">{inc.id}</span><span className="ml-2 text-slate-200">{inc.title}</span></span>
                    <span className="shrink-0 rounded bg-red-500/15 px-1.5 py-0.5 font-mono text-[10px] text-red-300">{inc.severity}</span>
                  </button>
                ))}
              </div>
            ) : <p className="text-xs text-slate-400">No active incidents for the current scope.</p>}
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-lg border border-indigo-400/25 bg-indigo-400/5 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-indigo-200">Contextual Intelligence</h2>
              <span className="rounded bg-indigo-300/10 px-1.5 py-0.5 text-[10px] text-indigo-200">Inference · unconfirmed</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Review correlated device and sensor events alongside configuration changes. Findings are indicators for manual verification, not confirmed root cause.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => navigateToWorkspace('config')} className="rounded border border-slate-400/20 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/5">Review Config Drift</button>
              <button type="button" onClick={() => navigateToWorkspace('sensors')} className="rounded border border-slate-400/20 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/5">Verify Sensor Health</button>
            </div>
          </section>

          <section className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Regional Site Status</h2>
              <button type="button" onClick={() => navigateToWorkspace('infrastructure')} className="text-[11px] text-cyan-300 hover:underline">All Devices →</button>
            </div>
            <div className="space-y-1">
              {NORTHSTAR_SITES.slice(0, 6).map((site) => (
                <button key={site.id} type="button" onClick={() => { setFocusSiteId(site.id); selectEntity({ type: 'site', id: site.id, label: site.name, data: { ...site } }); }} className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-xs ${focusSiteId === site.id ? 'border-cyan-400/35 bg-cyan-400/5' : 'border-transparent hover:bg-white/5'}`}>
                  <span><span className={`mr-2 inline-block h-1.5 w-1.5 rounded-full ${site.status === 'degraded' ? 'bg-red-400' : site.status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'}`} /><span className="font-mono text-slate-100">{site.code}</span><span className="ml-2 text-slate-400">{site.name}</span></span>
                  <span className={`text-[10px] uppercase ${site.status === 'degraded' ? 'text-red-300' : site.status === 'warning' ? 'text-amber-300' : 'text-emerald-300'}`}>{site.status}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Recent Operational Audit</h2>
              <button type="button" onClick={() => navigateToWorkspace('audit')} className="text-[11px] text-cyan-300 hover:underline">Full Audit →</button>
            </div>
            {summary.recent_audit?.length ? (
              <div className="space-y-1">
                {summary.recent_audit.map((aud) => (
                  <button key={aud.id} type="button" onClick={() => { selectEntity({ type: 'audit', id: aud.id, label: aud.action, data: aud }); navigateToWorkspace('audit'); }} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-xs hover:bg-white/5">
                    <span className="truncate text-slate-200">{aud.action}</span><span className="shrink-0 font-mono text-[10px] text-slate-400">{aud.actor}</span>
                  </button>
                ))}
              </div>
            ) : <p className="text-xs text-slate-400">No recent audit records.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
