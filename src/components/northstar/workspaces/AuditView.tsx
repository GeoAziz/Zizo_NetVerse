'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNorthstar } from '@/contexts/NorthstarContext';
import { apiClient, handleApiCall } from '@/lib/apiClient';
import { DEMO_AUDIT } from '@/lib/northstarDemoData';

interface AuditRecord {
  record_id: string;
  actor_uid: string;
  action: string;
  target: string;
  outcome: string;
  is_simulation: boolean;
  evidence_ids: string[];
  timestamp: string;
  metadata: Record<string, unknown>;
}

type AuditCategory = 'all' | 'config' | 'incident' | 'sensor' | 'admin';
const FILTERS: AuditCategory[] = ['all', 'config', 'incident', 'sensor', 'admin'];

function getCategory(action: string): Exclude<AuditCategory, 'all'> {
  const normalized = action.toLowerCase();
  if (normalized.includes('config') || normalized.includes('policy')) return 'config';
  if (normalized.includes('incident')) return 'incident';
  if (normalized.includes('sensor')) return 'sensor';
  return 'admin';
}

function formatTimestamp(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleString();
}

export default function AuditView() {
  const { selectEntity } = useNorthstar();
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory>('all');

  const {
    data: records = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['northstar', 'audit'],
    queryFn: () => handleApiCall(
      apiClient.get<AuditRecord[]>('/operations/audit').then((response) => response)
    ),
  });

  const usingDemoData = Boolean(error);
  const sourceRecords = usingDemoData ? DEMO_AUDIT : records;
  const filtered = sourceRecords.filter((record) => (
    categoryFilter === 'all' || getCategory(record.action) === categoryFilter
  ));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter audit category">
          {FILTERS.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={categoryFilter === category}
              onClick={() => setCategoryFilter(category)}
              className={`rounded-md px-2.5 py-1 text-[11px] capitalize ${
                categoryFilter === category
                  ? 'bg-cyan-400/20 text-cyan-300'
                  : 'border border-slate-400/15 bg-[#0c1320] text-slate-400 hover:text-slate-200'
              }`}
            >
              {category === 'all' ? 'All Events' : category}
            </button>
          ))}
        </div>
        {usingDemoData && (
          <div role="status" className="rounded-md border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-[10px] text-amber-200">
            Live audit history is unavailable; showing the simulated reference snapshot.
          </div>
        )}
        <span className="font-mono text-[10px] text-slate-400">
          {filtered.length} {filtered.length === 1 ? 'event' : 'events'} · organization audit stream
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-400/15 bg-[#0c1320]">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b border-slate-400/15 bg-[#111a2b] text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-3 py-2.5">Audit ID</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Action</th>
              <th className="px-3 py-2.5">Actor</th>
              <th className="px-3 py-2.5">Affected Entity</th>
              <th className="px-3 py-2.5">Outcome</th>
              <th className="px-3 py-2.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400/10">
            {isLoading ? (
              <tr><td colSpan={7} className="px-3 py-4 text-slate-400">Loading audit history…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">No audit events match this category.</td></tr>
            ) : (
              filtered.map((record, index) => {
                const id = record.record_id || `audit-${index}`;
                const category = getCategory(record.action);
                return (
                  <tr
                    key={id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect audit event ${id}`}
                    onClick={() => selectEntity({ type: 'audit', id, label: record.action, data: { ...record, category } })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        selectEntity({ type: 'audit', id, label: record.action, data: { ...record, category } });
                      }
                    }}
                    className="cursor-pointer hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    <td className="px-3 py-2.5 font-mono text-cyan-300">{id}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded bg-cyan-400/10 px-1.5 py-0.5 text-[10px] text-cyan-200">{category}</span>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-200">{record.action}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-400">{record.actor_uid}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-300">{record.target}</td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${record.outcome.toLowerCase() === 'success' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                        {record.outcome}{record.is_simulation ? ' · SIM' : ''}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-slate-400">{formatTimestamp(record.timestamp)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
