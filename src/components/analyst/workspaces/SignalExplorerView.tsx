'use client';

import React, { useState, useMemo } from 'react';
import { useAnalyst } from '@/contexts/AnalystContext';
import { AnalystSignal } from '@/lib/analystDemoData';
import { ChevronDown, ChevronRight, Search, CheckCircle2, ShieldAlert, FolderKanban, X } from 'lucide-react';

type GroupBy = 'none' | 'severity' | 'siteId' | 'type' | 'status';

const SEV_BADGE: Record<string, string> = {
  critical: 'bg-red-500/15 text-red-300 border-red-500/30',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  low: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
};

export default function SignalExplorerView() {
  const {
    signals,
    activeInvId,
    selectEntity,
    acknowledgeSignals,
    escalateSignals,
    linkSignalsToInvestigation,
  } = useAnalyst();

  const [query, setQuery] = useState('');
  const [sev, setSev] = useState('all');
  const [status, setStatus] = useState('all');
  const [site, setSite] = useState('all');
  const [groupBy, setGroupBy] = useState<GroupBy>('severity');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return signals.filter((s) => {
      if (query.trim() && !`${s.id} ${s.title} ${s.summary}`.toLowerCase().includes(query.toLowerCase())) return false;
      if (sev !== 'all' && s.severity !== sev) return false;
      if (status !== 'all' && s.status !== status) return false;
      if (site !== 'all' && s.siteId !== site) return false;
      return true;
    });
  }, [signals, query, sev, status, site]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return { 'All Signals': filtered };
    return filtered.reduce<Record<string, AnalystSignal[]>>((acc, s) => {
      const key = String(s[groupBy]);
      if (!acc[key]) acc[key] = [];
      acc[key].push(s);
      return acc;
    }, {});
  }, [filtered, groupBy]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((s) => s.id));
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search signal ID, title, or summary..."
            className="w-full rounded border border-slate-400/20 bg-[#04070e] py-1 pl-8 pr-2.5 text-slate-200 placeholder:text-slate-500"
          />
        </div>
        <select value={sev} onChange={(e) => setSev(e.target.value)} className="rounded border border-slate-400/20 bg-[#04070e] px-2 py-1 text-slate-200">
          <option value="all">Severity: All</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-slate-400/20 bg-[#04070e] px-2 py-1 text-slate-200">
          <option value="all">Status: All</option>
          <option value="new">New</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="investigating">Investigating</option>
          <option value="escalated">Escalated</option>
        </select>
        <select value={site} onChange={(e) => setSite(e.target.value)} className="rounded border border-slate-400/20 bg-[#04070e] px-2 py-1 text-slate-200">
          <option value="all">Site: All</option>
          <option value="site-nbo">NBO-01</option>
          <option value="site-fra">FRA-01</option>
          <option value="site-iad">IAD-01</option>
        </select>
        <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)} className="rounded border border-cyan-400/30 bg-[#04070e] px-2 py-1 text-cyan-300">
          <option value="severity">Group: Severity</option>
          <option value="siteId">Group: Site</option>
          <option value="type">Group: Type</option>
          <option value="status">Group: Status</option>
          <option value="none">Group: None</option>
        </select>
      </div>

      {/* Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs">
          <span className="font-mono font-semibold text-cyan-200">{selectedIds.length} selected</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => acknowledgeSignals(selectedIds)}
              className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-emerald-200 hover:bg-emerald-500/25"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Acknowledge
            </button>
            <button
              type="button"
              onClick={() => escalateSignals(selectedIds)}
              className="inline-flex items-center gap-1 rounded border border-orange-400/30 bg-orange-500/15 px-2.5 py-1 text-orange-200 hover:bg-orange-500/25"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Escalate
            </button>
            {activeInvId && (
              <button
                type="button"
                onClick={() => linkSignalsToInvestigation(selectedIds, activeInvId)}
                className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-1 text-cyan-200 hover:bg-cyan-500/25"
              >
                <FolderKanban className="h-3.5 w-3.5" />
                Link to {activeInvId}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Signal Table */}
      <div className="overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-400/15 bg-[#070c16] text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="w-8 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={toggleAll}
                  aria-label="Select all signals"
                />
              </th>
              <th className="px-3 py-2.5">Signal</th>
              <th className="px-3 py-2.5">Severity</th>
              <th className="px-3 py-2.5">Site</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Confidence</th>
              <th className="px-3 py-2.5 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400/10">
            {Object.entries(grouped).map(([groupName, rows]) => {
              const isCol = !!collapsed[groupName];
              return (
                <React.Fragment key={groupName}>
                  {groupBy !== 'none' && (
                    <tr className="bg-[#070c16]/80">
                      <td colSpan={7} className="px-3 py-1.5">
                        <button
                          type="button"
                          onClick={() => setCollapsed((p) => ({ ...p, [groupName]: !p[groupName] }))}
                          className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-slate-300"
                        >
                          {isCol ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          {groupName} ({rows.length})
                        </button>
                      </td>
                    </tr>
                  )}
                  {!isCol &&
                    rows.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() =>
                          selectEntity({
                            type: 'signal',
                            id: s.id,
                            label: s.title,
                            data: { severity: s.severity, status: s.status, site: s.siteId, confidence: s.confidence },
                          })
                        }
                        className="cursor-pointer hover:bg-white/5"
                      >
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(s.id)}
                            onChange={() => toggleSelect(s.id)}
                            aria-label={`Select ${s.id}`}
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-semibold text-cyan-300">{s.id}</div>
                          <div className="text-slate-200">{s.title}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${SEV_BADGE[s.severity]}`}>
                            {s.severity}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-300">{s.siteId}</td>
                        <td className="px-3 py-2.5 font-mono uppercase text-slate-300">{s.status}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-300">{Math.round(s.confidence * 100)}%</td>
                        <td className="px-3 py-2.5 text-right text-slate-400">{s.relativeTime}</td>
                      </tr>
                    ))}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
