'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNorthstar } from '@/contexts/NorthstarContext';
import {
  sharedIncidentsApi,
  type IncidentLifecycleState,
  type SharedIncident,
} from '@/lib/sharedIncidentsApi';
import { DEMO_INCIDENTS, DEMO_INCIDENT_TIMELINES } from '@/lib/northstarDemoData';

type IncidentFilter = 'all' | IncidentLifecycleState;

const FILTERS: Array<{ id: IncidentFilter; label: string }> = [
  { id: 'all', label: 'All Incidents' },
  { id: 'DECLARED', label: 'Declared' },
  { id: 'ACTIVE_RESPONSE', label: 'Active Response' },
  { id: 'MONITORING', label: 'Monitoring' },
  { id: 'RESOLVED', label: 'Resolved' },
];

const severityTone = (severity: string) => {
  if (severity === 'CRITICAL') return 'bg-red-500/15 text-red-300';
  if (severity === 'HIGH') return 'bg-orange-500/15 text-orange-300';
  if (severity === 'MEDIUM') return 'bg-amber-500/15 text-amber-300';
  return 'bg-slate-400/15 text-slate-300';
};

function formatTimestamp(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleString();
}

export default function IncidentsView() {
  const { selectEntity, navigateToWorkspace } = useNorthstar();
  const [statusFilter, setStatusFilter] = useState<IncidentFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const {
    data: incidents = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['northstar', 'shared-incidents'],
    queryFn: () => sharedIncidentsApi.list().then((response) => response.data),
  });

  const usingDemoIncidents = Boolean(error);
  const sourceIncidents = usingDemoIncidents ? DEMO_INCIDENTS : incidents;
  const filtered = sourceIncidents.filter((incident) => (
    statusFilter === 'all' || incident.state === statusFilter
  ));
  const active: SharedIncident | null =
    filtered.find((incident) => incident.id === selectedId) ?? filtered[0] ?? null;
  const {
    data: timeline = [],
    isLoading: timelineLoading,
    error: timelineError,
  } = useQuery({
    queryKey: ['northstar', 'incident-timeline', active?.id],
    queryFn: () => sharedIncidentsApi.timeline(active!.id).then((response) => response.data),
    enabled: Boolean(active) && !usingDemoIncidents,
  });
  const usingDemoTimeline = Boolean(active) && (usingDemoIncidents || Boolean(timelineError));
  const sourceTimeline = usingDemoTimeline && active
    ? DEMO_INCIDENT_TIMELINES[active.id] ?? []
    : timeline;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter incidents by lifecycle state">
          {FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={statusFilter === filter.id}
              onClick={() => setStatusFilter(filter.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] ${
                statusFilter === filter.id
                  ? 'bg-cyan-400/20 text-cyan-300'
                  : 'border border-slate-400/15 bg-[#0c1320] text-slate-400 hover:text-slate-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <span className="rounded border border-slate-400/15 bg-[#0c1320] px-2 py-1 text-[10px] text-slate-400">
          {usingDemoIncidents ? 'SIMULATED REFERENCE SNAPSHOT' : 'Shared incident coordination · live records'}
        </span>
      </div>
      {usingDemoIncidents && (
        <div role="status" className="rounded-md border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-[10px] text-amber-200">
          Live incident data is unavailable; showing the simulated reference snapshot.
        </div>
      )}

      <div className="grid min-h-[440px] grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-3">
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
            Incidents ({filtered.length})
          </h2>
          {isLoading ? (
            <div className="h-28 animate-pulse rounded bg-[#111a2b]" />
          ) : filtered.length === 0 ? (
            <p className="text-xs text-slate-500">No incidents match this lifecycle filter.</p>
          ) : (
            <div className="space-y-1.5">
              {filtered.map((incident) => (
                <button
                  key={incident.id}
                  type="button"
                  aria-pressed={active?.id === incident.id}
                  onClick={() => {
                    setSelectedId(incident.id);
                    selectEntity({ type: 'incident', id: incident.id, label: incident.title, data: { ...incident } });
                  }}
                  className={`w-full rounded-md border px-3 py-2.5 text-left text-xs ${
                    active?.id === incident.id
                      ? 'border-cyan-400/40 bg-cyan-400/10 text-slate-100'
                      : 'border-slate-400/10 bg-[#111a2b] text-slate-300 hover:border-slate-400/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] text-cyan-300">{incident.id}</span>
                    <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] ${severityTone(incident.severity)}`}>{incident.severity}</span>
                  </div>
                  <div className="mt-1 font-medium">{incident.title}</div>
                  <div className="mt-1 flex justify-between gap-2 text-[10px] text-slate-500">
                    <span>{incident.state.replaceAll('_', ' ')}</span>
                    <span>{formatTimestamp(incident.updated_at)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-4 lg:col-span-2">
          {active ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-400/15 pb-3">
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-cyan-400">{active.id}</span>
                    <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${severityTone(active.severity)}`}>{active.severity}</span>
                    <span className="rounded bg-slate-400/10 px-1.5 py-0.5 text-[10px] text-slate-300">{active.state.replaceAll('_', ' ')}</span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-100">{active.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => selectEntity({ type: 'incident', id: active.id, label: active.title, data: { ...active } })}
                  className="rounded border border-slate-400/20 px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-white/5"
                >
                  Inspect →
                </button>
              </div>

              <dl className="grid grid-cols-[130px_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
                <dt className="text-slate-500">Assigned to</dt><dd className="text-slate-200">{active.assigned_to || 'Unassigned'}</dd>
                <dt className="text-slate-500">Declared by</dt><dd className="text-slate-200">{active.declared_by}</dd>
                <dt className="text-slate-500">Declared</dt><dd className="font-mono text-slate-300">{formatTimestamp(active.declared_at)}</dd>
                <dt className="text-slate-500">Last updated</dt><dd className="font-mono text-slate-300">{formatTimestamp(active.updated_at)}</dd>
                <dt className="text-slate-500">Affected devices</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {active.affected_devices.length ? active.affected_devices.map((deviceId) => (
                    <button key={deviceId} type="button" onClick={() => { selectEntity({ type: 'device', id: deviceId, label: deviceId }); navigateToWorkspace('infrastructure'); }} className="rounded border border-slate-400/20 px-2 py-0.5 font-mono text-[10px] text-cyan-300 hover:bg-white/5">{deviceId}</button>
                  )) : <span className="text-slate-500">No linked devices</span>}
                </dd>
                <dt className="text-slate-500">Investigations</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {active.investigation_ids.length ? active.investigation_ids.map((id) => (
                    <span key={id} className="rounded border border-slate-400/15 px-2 py-0.5 font-mono text-[10px] text-slate-300">{id}</span>
                  )) : <span className="text-slate-500">None linked</span>}
                </dd>
              </dl>

              <div className="border-t border-slate-400/15 pt-3">
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-300">Incident Timeline</h3>
                {timelineLoading ? (
                  <p className="text-xs text-slate-500">Loading incident history…</p>
                ) : sourceTimeline.length ? (
                  <>
                  {usingDemoTimeline && <p role="status" className="mb-2 text-[10px] text-amber-200">Live timeline unavailable; showing simulated timeline entries.</p>}
                  <ol className="space-y-2">
                    {sourceTimeline.map((entry) => (
                      <li key={entry.id} className="grid grid-cols-[105px_minmax(0,1fr)] gap-2 border-l border-cyan-400/30 pl-3 text-xs">
                        <time className="font-mono text-[10px] text-slate-500">{formatTimestamp(entry.timestamp)}</time>
                        <div><span className="font-medium text-slate-200">{entry.action.replaceAll('_', ' ')}</span><p className="mt-0.5 text-slate-400">{entry.detail}</p><span className="text-[10px] text-slate-500">{entry.actor_id} · {entry.actor_role}</span></div>
                      </li>
                    ))}
                  </ol>
                  </>
                ) : <p className="text-xs text-slate-500">No timeline entries are available.</p>}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Select an incident to review response context.</p>
          )}
        </section>
      </div>
    </div>
  );
}
