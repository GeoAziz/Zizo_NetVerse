'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useResponder, ResponderWorkspaceId } from '@/contexts/ResponderContext';
import { RESPONDER_HANDOVERS, RESPONDER_TIMELINE, RESPONDER_COMMS, ResponderIncident } from '@/lib/responderDemoData';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';
import { CheckSquare, Square, CheckCircle2, Flame } from 'lucide-react';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center bg-[#04070e] text-xs text-slate-400">Loading 3D Earth…</div>,
});

const GLOBE_SITES: GlobeSite[] = [
  { id: 'site-nbo', code: 'NBO-01', name: 'Nairobi Hub', region: 'AF-EAST', lat: -1.29, lon: 36.82, status: 'degraded', loss: '4.8%', sensors: 4 },
  { id: 'site-fra', code: 'FRA-01', name: 'Frankfurt Core', region: 'EU-CENTRAL', lat: 50.11, lon: 8.68, status: 'healthy', loss: '0.01%', sensors: 8 },
  { id: 'site-gru', code: 'GRU-01', name: 'São Paulo Edge', region: 'SA-EAST', lat: -23.55, lon: -46.63, status: 'healthy', loss: '0.04%', sensors: 3 },
];

export default function ResponderWorkspaceRouter({ workspace }: { workspace: ResponderWorkspaceId }) {
  const {
    incidents,
    activeIncidentId,
    setActiveIncidentId,
    declareIncident,
    resolveIncident,
    playbooks,
    togglePlaybookStep,
    selectEntity,
    navigateTo,
  } = useResponder();

  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<ResponderIncident['severity']>('critical');
  const [site, setSite] = useState('NBO-01');

  const activeInc = incidents.find((i) => i.id === activeIncidentId) ?? incidents[0];

  switch (workspace) {
    case 'command':
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Open Incidents</div>
              <div className="mt-1 font-mono text-xl font-semibold text-orange-300">
                {incidents.filter((i) => i.status !== 'resolved').length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Major Incidents</div>
              <div className="mt-1 font-mono text-xl font-semibold text-red-400">
                {incidents.filter((i) => i.majorMode).length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Active Playbooks</div>
              <div className="mt-1 font-mono text-xl font-semibold text-cyan-300">{playbooks.length}</div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Mean Time to Mitigate</div>
              <div className="mt-1 font-mono text-xl font-semibold text-emerald-400">24m</div>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5 xl:col-span-2">
              <div className="mb-2 text-xs font-semibold text-slate-200">Global Blast-Radius Impact</div>
              <div className="h-64 overflow-hidden rounded bg-[#04070e]">
                <CesiumGlobe
                  sites={GLOBE_SITES}
                  arcs={[['site-fra', 'site-nbo', 'degraded']]}
                  focusSiteId="all"
                  viewMode="globe"
                  layers={{ sites: true, arcs: true, sensors: true, labels: true }}
                  onSelectSite={(s) => selectEntity({ type: 'site', id: s.id, label: `${s.code} · ${s.name}`, data: { status: s.status, loss: s.loss } })}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5 text-xs">
              <div className="font-semibold uppercase tracking-wider text-slate-300">Active Incidents</div>
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  onClick={() => {
                    setActiveIncidentId(inc.id);
                    selectEntity({ type: 'incident', id: inc.id, label: inc.title, data: { severity: inc.severity, status: inc.status } });
                  }}
                  className="cursor-pointer rounded border border-slate-400/10 bg-[#070c16] p-2.5 hover:border-orange-400/40"
                >
                  <div className="flex justify-between font-mono text-[10px]">
                    <span className="text-orange-300">{inc.id}</span>
                    <span className="uppercase text-slate-400">{inc.status}</span>
                  </div>
                  <div className="mt-1 font-medium text-slate-100">{inc.title}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 'globe':
      return (
        <div className="h-[500px] overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f] p-2">
          <CesiumGlobe
            sites={GLOBE_SITES}
            arcs={[['site-fra', 'site-nbo', 'degraded']]}
            focusSiteId="all"
            viewMode="globe"
            layers={{ sites: true, arcs: true, sensors: true, labels: true }}
            onSelectSite={(s) => selectEntity({ type: 'site', id: s.id, label: `${s.code} · ${s.name}`, data: { status: s.status, loss: s.loss } })}
          />
        </div>
      );

    case 'portfolio':
      return (
        <div className="space-y-3">
          {incidents.map((inc) => (
            <div key={inc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-orange-300">{inc.id}</span>
                  <span className="uppercase text-red-300">{inc.severity}</span>
                  {inc.majorMode && <Flame className="h-3.5 w-3.5 text-red-400" />}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{inc.title}</div>
                <div className="mt-1 text-slate-400">Commander: {inc.commander} · Site: {inc.site}</div>
              </div>
              {inc.status !== 'resolved' ? (
                <button type="button" onClick={() => resolveIncident(inc.id)} className="rounded bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500">
                  Mark Resolved
                </button>
              ) : (
                <span className="rounded bg-emerald-500/15 px-2.5 py-1 font-mono text-emerald-300">RESOLVED</span>
              )}
            </div>
          ))}
        </div>
      );

    case 'intake':
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            declareIncident(title.trim(), severity, site);
            setTitle('');
            navigateTo('portfolio');
          }}
          className="max-w-lg space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs"
        >
          <h2 className="text-sm font-semibold text-slate-100">Declare New Incident</h2>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident title..."
            className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 text-slate-100"
          />
          <select value={severity} onChange={(e) => setSeverity(e.target.value as ResponderIncident['severity'])} className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 text-slate-100">
            <option value="critical">Critical (Major Incident)</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input
            type="text"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            placeholder="Primary Site (e.g. NBO-01)"
            className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 font-mono text-slate-100"
          />
          <button type="submit" className="rounded bg-orange-600 px-4 py-2 font-medium text-white hover:bg-orange-500">
            Declare Incident
          </button>
        </form>
      );

    case 'playbooks':
      return (
        <div className="space-y-4">
          {playbooks.map((pb) => (
            <div key={pb.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="font-mono text-orange-300">{pb.id} · {pb.category}</div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{pb.title}</div>
              <div className="mt-3 space-y-2">
                {pb.steps.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => togglePlaybookStep(pb.id, s.id)}
                    className="flex w-full items-center gap-2.5 rounded border border-slate-400/10 bg-[#070c16] px-3 py-2 text-left hover:bg-white/5"
                  >
                    {s.done ? <CheckSquare className="h-4 w-4 text-emerald-400" /> : <Square className="h-4 w-4 text-slate-500" />}
                    <span className={s.done ? 'text-slate-500 line-through' : 'text-slate-200'}>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      );

    case 'handovers':
      return (
        <div className="space-y-3">
          {RESPONDER_HANDOVERS.map((h) => (
            <div key={h.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="font-mono text-orange-300">{h.id} · {h.time}</div>
              <div className="mt-1 font-semibold text-slate-100">{h.from} → {h.to}</div>
              <p className="mt-1 text-slate-400">{h.summary}</p>
            </div>
          ))}
        </div>
      );

    case 'timeline':
      return (
        <div className="space-y-2 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
          {RESPONDER_TIMELINE.map((t, i) => (
            <div key={i} className="flex gap-3 rounded border border-slate-400/10 bg-[#070c16] px-3 py-2">
              <span className="font-mono text-orange-300">{t.time}</span>
              <span className="font-semibold text-slate-300">{t.actor}:</span>
              <span className="text-slate-200">{t.text}</span>
            </div>
          ))}
        </div>
      );

    case 'comms':
    case 'external':
      return (
        <div className="space-y-2.5">
          {RESPONDER_COMMS.map((m) => (
            <div key={m.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="font-mono text-orange-300">{m.channel} · {m.time}</div>
              <div className="mt-1 font-semibold text-slate-100">{m.author}</div>
              <p className="mt-1 text-slate-300">{m.text}</p>
            </div>
          ))}
        </div>
      );

    case 'recovery':
    case 'closure':
    case 'pir':
      return (
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-5 text-xs">
          <div className="flex items-center gap-2 font-mono uppercase text-orange-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {activeInc?.id} · {workspace.toUpperCase()}
          </div>
          <h2 className="mt-1 text-base font-semibold text-slate-100">{activeInc?.title}</h2>
          <p className="mt-1 text-slate-400">
            Verification gate active. Ensure all PB-BGP-04 steps are complete before final closure and PIR publication.
          </p>
        </div>
      );

    default:
      return (
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-5 text-xs">
          <div className="font-mono uppercase text-orange-300">{activeInc?.id} · {workspace}</div>
          <h2 className="mt-1 text-base font-semibold text-slate-100">{activeInc?.title}</h2>
          <p className="mt-1 text-slate-400">{activeInc?.impact}</p>
        </div>
      );
  }
}
