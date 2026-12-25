'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  fetchManagedIncidents,
  createManagedIncident,
  updateManagedIncident,
  addManagedIncidentNote,
  generateIncidentReport,
  type ManagedIncident,
  type IncidentSeverity,
  type UpdateIncidentPayload,
} from '@/lib/incidentApi';
import { IncidentHealthCard } from '@/components/incidents/IncidentHealthCard';
import { AiInvestigationCard } from '@/components/incidents/AiInvestigationCard';
import { AttackPathTopology } from '@/components/incidents/AttackPathTopology';
import { IncidentTimelineCard } from '@/components/incidents/IncidentTimelineCard';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layout/AppLayout';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { WorkspaceState } from '@/components/shared/WorkspaceState';

const SEVERITY_BADGE: Record<IncidentSeverity, string> = {
  critical: 'bg-red-500/20 text-red-400 border-red-500/40',
  high: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
  medium: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
  low: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
};

export default function IncidentsPage() {
  const { role } = useAuth();
  const [incidents, setIncidents] = useState<ManagedIncident[]>([]);
  const [selected, setSelected] = useState<ManagedIncident | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSeverity, setNewSeverity] = useState<IncidentSeverity>('medium');
  const [newAssignee, setNewAssignee] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<Record<string, string[]>>({});
  const [analyzing, setAnalyzing] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadIncidents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchManagedIncidents({
        severity: (severityFilter as IncidentSeverity) || undefined,
        search: search || undefined,
      });
      setIncidents(data);
      setSelected((prev) => {
        if (prev) {
          const refreshed = data.find((i) => i.id === prev.id);
          if (refreshed) return refreshed;
        }
        return data[0] || null;
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  }, [severityFilter, search]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const handleUpdateIncident = async (id: string, payload: UpdateIncidentPayload) => {
    const updated = await updateManagedIncident(id, payload);
    setIncidents((prev) => prev.map((i) => (i.id === id ? updated : i)));
    if (selected?.id === id) setSelected(updated);
    showToast(`Updated ${id}`);
  };

  const handleAddNote = async (id: string, note: string) => {
    const updated = await addManagedIncidentNote(id, note);
    setIncidents((prev) => prev.map((i) => (i.id === id ? updated : i)));
    if (selected?.id === id) setSelected(updated);
    showToast(`Note added to ${id}`);
  };

  const handleRunAiAnalysis = async () => {
    if (!selected) return;
    try {
      setAnalyzing(true);
      const res = await generateIncidentReport({
        incident_id: selected.id,
        title: selected.title,
        description: selected.description,
        severity: selected.severity,
        incident_type: selected.incident_type,
        affected_assets: selected.affected_assets,
        threat_indicators: selected.threat_indicators,
        recommendations: [],
        immediate_actions: [],
        long_term_actions: [],
        detection_method: selected.detection_method,
        confidence_score: 0.9,
      });
      const recs = [
        ...(res.report_content?.immediate_actions || []),
        ...(res.report_content?.recommendations || []),
      ];
      setAiRecommendations((prev) => ({ ...prev, [selected.id]: recs }));
      showToast(`AI analysis complete for ${selected.id}`);
    } catch (err: any) {
      showToast(err?.message || 'AI analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = await createManagedIncident({
      title: newTitle.trim(),
      description: newDesc.trim(),
      severity: newSeverity,
      assignee: newAssignee.trim() || null,
    });
    setIncidents((prev) => [created, ...prev]);
    setSelected(created);
    setNewTitle('');
    setNewDesc('');
    setNewAssignee('');
    setShowCreateModal(false);
    showToast(`Created ${created.id}`);
  };

  const openCount = incidents.filter((i) => !['resolved', 'closed'].includes(i.status)).length;
  const criticalCount = incidents.filter((i) => i.severity === 'critical').length;
  const resolvedCount = incidents.filter((i) => ['resolved', 'closed'].includes(i.status)).length;

  if (role && role !== 'admin' && role !== 'analyst') {
    return (
      <AppLayout>
        <div className="min-h-[70vh] flex items-center justify-center p-6">
          <div className="max-w-md rounded-xl bg-zinc-900 border border-red-500/30 p-6 text-center space-y-2">
            <h1 className="text-lg font-semibold text-red-400">Access Restricted</h1>
            <p className="text-xs text-zinc-400">
              Incidents Management is restricted to SOC Analysts and Administrators.
            </p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 lg:p-6">
      <div className="max-w-[1560px] mx-auto space-y-4">
        {/* Top Global Filter Bar */}
        <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-300">
              <option>Team: Global SOC</option>
              <option>Team: Tier-2 IR</option>
            </select>
            <select className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-300">
              <option>Region: Asia Pacific</option>
              <option>Region: North America</option>
            </select>
            <select className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-300">
              <option>Time Range: Last 24 Hours</option>
              <option>Last 7 Days</option>
            </select>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-300"
            >
              <option value="">Severity: All</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              placeholder="Search ID, title, assignee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs w-48 focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition"
            >
              + New Incident
            </button>
          </div>
        </div>

        {/* Title Row */}
        <div className="flex items-center justify-between px-1">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Incidents Management
            </h1>
            <p className="text-xs text-zinc-400">
              Monitor, investigate, prioritize, and resolve incidents.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ProvenanceBadge mode={error ? 'ERROR' : loading ? 'STALE' : 'LIVE'} />
            <button
              onClick={loadIncidents}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-emerald-500/25 text-xs text-emerald-300 hover:bg-emerald-500/10 transition"
            >
              ↻ Refresh Data
            </button>
          </div>
        </div>

        {error && (
          <WorkspaceState
            state={
              error.toLowerCase().includes('403') || error.toLowerCase().includes('forbidden')
                ? 'forbidden'
                : error.toLowerCase().includes('503') || error.toLowerCase().includes('unavailable')
                  ? 'degraded'
                  : 'error'
            }
            title={
              error.toLowerCase().includes('authentication') || error.toLowerCase().includes('401')
                ? 'Authentication Required (401)'
                : undefined
            }
            message={error}
            onRetry={loadIncidents}
          />
        )}

        {/* 3-Column Bento Command Deck */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left Column */}
          <div className="xl:col-span-3 space-y-4">
            <IncidentHealthCard
              totalCount={incidents.length}
              activeCount={openCount}
              criticalCount={criticalCount}
            />
            <AiInvestigationCard
              summary={selected?.description || ''}
              recommendations={selected ? aiRecommendations[selected.id] || [] : []}
              analyzing={analyzing}
              onRunAnalysis={selected ? handleRunAiAnalysis : undefined}
            />
          </div>

          {/* Center Column */}
          <div className="xl:col-span-6 space-y-4">
            <AttackPathTopology
              onSelectNode={(asset) => {
                const token = asset.split('-')[0];
                const match = incidents.find(
                  (i) =>
                    i.affected_assets.some((a) => a.toUpperCase().includes(token)) ||
                    i.title.toUpperCase().includes(token)
                );
                if (match) setSelected(match);
              }}
            />

            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-3">
                <div className="text-[11px] text-emerald-400">● Open Incidents</div>
                <div className="text-xl font-bold mt-1">{openCount}</div>
              </div>
              <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-3">
                <div className="text-[11px] text-red-400">▲ Critical Incidents</div>
                <div className="text-xl font-bold mt-1">{criticalCount}</div>
              </div>
              <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-3">
                <div className="text-[11px] text-emerald-300">✓ Resolved</div>
                <div className="text-xl font-bold mt-1">{resolvedCount}</div>
              </div>
              <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-3">
                <div className="text-[11px] text-amber-300">◷ Avg Time</div>
                <div className="text-xl font-bold mt-1">12m</div>
              </div>
            </div>

            {/* Global Threat Radar */}
            <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-zinc-200">Global Threat Radar</h2>
                <span className="text-[11px] text-zinc-400">
                  {loading ? 'Syncing...' : `${incidents.length} incidents`}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-zinc-400 border-b border-zinc-800">
                    <tr>
                      <th className="pb-2">Assigned To</th>
                      <th className="pb-2">Incident ID</th>
                      <th className="pb-2">Title</th>
                      <th className="pb-2">Severity</th>
                      <th className="pb-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {incidents.map((inc) => (
                      <tr
                        key={inc.id}
                        onClick={() => setSelected(inc)}
                        className={`cursor-pointer transition ${
                          selected?.id === inc.id
                            ? 'bg-emerald-500/10'
                            : 'hover:bg-zinc-800/40'
                        }`}
                      >
                        <td className="py-2.5 font-medium text-zinc-200">
                          {inc.assignee || 'Unassigned'}
                        </td>
                        <td className="py-2.5 font-mono text-zinc-400">{inc.id}</td>
                        <td className="py-2.5 text-zinc-300 max-w-[180px] truncate">
                          {inc.title}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] uppercase ${
                              SEVERITY_BADGE[inc.severity]
                            }`}
                          >
                            {inc.severity}
                          </span>
                        </td>
                        <td className="py-2.5 text-right text-zinc-400 uppercase text-[10px]">
                          {inc.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="xl:col-span-3 space-y-4">
            <IncidentTimelineCard
              incident={selected}
              onUpdateIncident={handleUpdateIncident}
              onAddNote={handleAddNote}
            />

            {/* Incident Volume Trend */}
            <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-4">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-sm font-semibold text-zinc-200">Incident Volume Trend</h2>
                <span className="text-[11px] text-zinc-400">24 Hours</span>
              </div>
              <div className="flex gap-3 text-[10px] text-zinc-400 mb-2">
                <span>
                  <span className="text-emerald-400">●</span> New
                </span>
                <span>
                  <span className="text-amber-400">●</span> Resolved
                </span>
                <span>
                  <span className="text-red-400">●</span> Escalated
                </span>
              </div>
              <svg viewBox="0 0 260 115" className="w-full h-28">
                <defs>
                  <linearGradient id="nvAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 15 80 L 60 68 L 105 74 L 150 45 L 195 52 L 240 28 L 240 95 L 15 95 Z"
                  fill="url(#nvAreaGrad)"
                />
                <path
                  d="M 15 80 L 60 68 L 105 74 L 150 45 L 195 52 L 240 28"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2"
                />
                <path
                  d="M 15 88 L 60 80 L 105 82 L 150 64 L 195 68 L 240 50"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                  strokeDasharray="3,3"
                />
                <path
                  d="M 15 92 L 60 89 L 105 90 L 150 82 L 195 85 L 240 74"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1.5"
                />
                <text x="15" y="109" fill="#71717a" fontSize="8">Mon</text>
                <text x="60" y="109" fill="#71717a" fontSize="8">Tue</text>
                <text x="105" y="109" fill="#71717a" fontSize="8">Wed</text>
                <text x="150" y="109" fill="#71717a" fontSize="8">Thu</text>
                <text x="195" y="109" fill="#71717a" fontSize="8">Fri</text>
                <text x="232" y="109" fill="#71717a" fontSize="8">Sat</text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Create Incident Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateIncident}
            className="w-full max-w-md rounded-xl bg-zinc-900 border border-emerald-500/30 p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-white">Create New Incident</h2>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Incident Title"
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value as IncidentSeverity)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <input
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                placeholder="Assignee"
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Description / AI summary..."
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-emerald-950/95 border border-emerald-500/40 text-emerald-200 text-xs shadow-lg">
          {toast}
        </div>
      )}
    </div>
    </AppLayout>
  );
}
