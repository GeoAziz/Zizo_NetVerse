'use client';

import React, { useState } from 'react';
import type {
  ManagedIncident,
  IncidentStatus,
  IncidentSeverity,
  UpdateIncidentPayload,
} from '@/lib/incidentApi';

const STATUS_STAGES: { key: IncidentStatus; label: string }[] = [
  { key: 'new', label: 'Detection' },
  { key: 'triaged', label: 'Investigation Started' },
  { key: 'investigating', label: 'Threat Confirmed' },
  { key: 'contained', label: 'Containment Initiated' },
  { key: 'resolved', label: 'Recovery / Resolved' },
  { key: 'closed', label: 'Closed' },
];

const ANALYST_OPTIONS = ['Alice Chen', 'Marcus Vance', 'Elena Rostova', 'SOC Tier-1'];

interface IncidentTimelineCardProps {
  incident: ManagedIncident | null;
  onUpdateIncident: (id: string, payload: UpdateIncidentPayload) => Promise<void>;
  onAddNote: (id: string, note: string) => Promise<void>;
}

export function IncidentTimelineCard({
  incident,
  onUpdateIncident,
  onAddNote,
}: IncidentTimelineCardProps) {
  const [note, setNote] = useState('');

  if (!incident) {
    return (
      <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-6 text-center text-xs text-zinc-500">
        Select an incident to view its response timeline.
      </div>
    );
  }

  const currentIdx = STATUS_STAGES.findIndex((s) => s.key === incident.status);
  const nextStage =
    currentIdx >= 0 && currentIdx < STATUS_STAGES.length - 1
      ? STATUS_STAGES[currentIdx + 1]
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    await onAddNote(incident.id, note.trim());
    setNote('');
  };

  return (
    <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-zinc-200">Incident Timeline</h2>
          <p className="text-[11px] text-emerald-400 font-mono truncate">
            {incident.id} • {incident.title}
          </p>
        </div>
        {nextStage && (
          <button
            onClick={() => onUpdateIncident(incident.id, { status: nextStage.key })}
            className="shrink-0 px-2.5 py-1 rounded bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-[11px] hover:bg-emerald-600/30 transition"
          >
            Advance →
          </button>
        )}
      </div>

      {/* Quick Controls: Severity & Assignee */}
      <div className="grid grid-cols-2 gap-2">
        <select
          value={incident.severity}
          onChange={(e) =>
            onUpdateIncident(incident.id, {
              severity: e.target.value as IncidentSeverity,
            })
          }
          className="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] uppercase text-zinc-300"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <select
          value={incident.assignee || ''}
          onChange={(e) =>
            onUpdateIncident(incident.id, { assignee: e.target.value || null })
          }
          className="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300"
        >
          <option value="">Unassigned</option>
          {ANALYST_OPTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 pt-1">
        {STATUS_STAGES.map((stage, idx) => {
          const done = idx <= currentIdx;
          const active = idx === currentIdx;
          return (
            <div
              key={stage.key}
              className={`flex items-center justify-between p-2 rounded-lg border ${
                active
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-zinc-950/50 border-zinc-800/70'
              }`}
            >
              <div className="flex items-center gap-2 text-xs">
                <span className={done ? 'text-emerald-400' : 'text-zinc-600'}>
                  {done ? '●' : '○'}
                </span>
                <span className={done ? 'text-zinc-100' : 'text-zinc-500'}>{stage.label}</span>
              </div>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded ${
                  active
                    ? 'bg-amber-500/20 text-amber-300'
                    : done
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-zinc-600'
                }`}
              >
                {active ? 'Active' : done ? 'Done' : 'Pending'}
              </span>
            </div>
          );
        })}
      </div>

      {incident.timeline.length > 0 && (
        <div className="pt-2 space-y-1.5 max-h-36 overflow-y-auto pr-1">
          {incident.timeline.slice(-4).map((evt) => (
            <div
              key={evt.id}
              className="text-[11px] bg-zinc-950/80 p-2 rounded border border-zinc-800 text-zinc-300"
            >
              <span className="text-zinc-500 mr-1.5">
                {new Date(evt.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              {evt.message}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="pt-1 flex gap-1.5">
        <input
          type="text"
          placeholder="Add analyst note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs transition"
        >
          Add
        </button>
      </form>
    </div>
  );
}
