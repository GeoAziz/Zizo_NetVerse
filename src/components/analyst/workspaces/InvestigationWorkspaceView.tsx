'use client';

import React, { useState } from 'react';
import { useAnalyst } from '@/contexts/AnalystContext';
import { CheckSquare, Square } from 'lucide-react';

type SplitPreset = 'timeline-evidence' | 'signals-tasks' | 'graph-notes' | 'briefing' | 'full-focus';

const PRESETS: { id: SplitPreset; label: string }[] = [
  { id: 'timeline-evidence', label: 'Timeline + Evidence' },
  { id: 'signals-tasks', label: 'Signals + Tasks' },
  { id: 'graph-notes', label: 'Hypothesis + Notes' },
  { id: 'briefing', label: 'Briefing' },
  { id: 'full-focus', label: 'Full Focus' },
];

export default function InvestigationWorkspaceView() {
  const {
    activeInvId,
    investigations,
    signals,
    evidence,
    selectEntity,
    toggleInvestigationTask,
    updateInvestigationNotes,
  } = useAnalyst();

  const [preset, setPreset] = useState<SplitPreset>('timeline-evidence');
  const inv = investigations.find((i) => i.id === activeInvId) ?? investigations[0];

  if (!inv) return <div className="text-xs text-slate-400">No active investigation selected.</div>;

  const linkedSignals = signals.filter((s) => inv.signalIds.includes(s.id));
  const linkedEvidence = evidence.filter((e) => inv.evidenceIds.includes(e.id));

  return (
    <div className="space-y-4">
      {/* Header + 5 Split Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-cyan-300">
            <span>{inv.id}</span>
            <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] uppercase text-red-300">{inv.priority}</span>
          </div>
          <h2 className="mt-1 text-base font-semibold text-slate-100">{inv.title}</h2>
        </div>
        <div className="flex flex-wrap gap-1 rounded-md border border-slate-400/20 bg-[#04070e] p-1 text-[11px]">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`rounded px-2.5 py-1 transition ${
                preset === p.id ? 'bg-cyan-500/20 font-medium text-cyan-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Split Content */}
      <div className={`grid gap-4 ${preset === 'full-focus' ? 'grid-cols-1' : 'lg:grid-cols-2'}`}>
        {(preset === 'timeline-evidence' || preset === 'full-focus') && (
          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">Case Timeline</h3>
            <div className="space-y-2 text-xs">
              {inv.timeline.map((ev) => (
                <div key={ev.id} className="flex items-center gap-3 rounded border border-slate-400/10 bg-[#070c16] px-3 py-2">
                  <span className="font-mono text-cyan-300">{ev.time}</span>
                  <span className="text-slate-200">{ev.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {preset === 'timeline-evidence' && (
          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">Linked Evidence ({linkedEvidence.length})</h3>
            <div className="space-y-2 text-xs">
              {linkedEvidence.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => selectEntity({ type: 'evidence', id: ev.id, label: ev.title, data: { sha256: ev.sha256, verified: ev.verified } })}
                  className="flex w-full items-center justify-between rounded border border-slate-400/10 bg-[#070c16] px-3 py-2 text-left hover:border-cyan-400/35"
                >
                  <div>
                    <div className="font-mono text-cyan-300">{ev.id}</div>
                    <div className="text-slate-200">{ev.title}</div>
                  </div>
                  <span className={`font-mono text-[10px] ${ev.verified ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {ev.verified ? 'VERIFIED' : 'UNVERIFIED'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {preset === 'signals-tasks' && (
          <>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">Linked Signals ({linkedSignals.length})</h3>
              <div className="space-y-2 text-xs">
                {linkedSignals.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectEntity({ type: 'signal', id: s.id, label: s.title, data: { severity: s.severity, status: s.status } })}
                    className="flex w-full items-center justify-between rounded border border-slate-400/10 bg-[#070c16] px-3 py-2 text-left hover:border-cyan-400/35"
                  >
                    <span className="font-mono text-cyan-300">{s.id}</span>
                    <span className="truncate px-2 text-slate-200">{s.title}</span>
                    <span className="font-mono text-[10px] uppercase text-slate-400">{s.status}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">Analyst Tasks</h3>
              <div className="space-y-2 text-xs">
                {inv.tasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleInvestigationTask(inv.id, t.id)}
                    className="flex w-full items-center gap-2.5 rounded border border-slate-400/10 bg-[#070c16] px-3 py-2 text-left hover:bg-white/5"
                  >
                    {t.done ? <CheckSquare className="h-4 w-4 text-emerald-400" /> : <Square className="h-4 w-4 text-slate-500" />}
                    <span className={t.done ? 'text-slate-500 line-through' : 'text-slate-200'}>{t.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {(preset === 'graph-notes' || preset === 'briefing') && (
          <>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <h3 className="mb-2 font-semibold uppercase tracking-wider text-slate-300">Working Hypothesis</h3>
              <p className="text-slate-300">{inv.hypothesis}</p>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <h3 className="mb-2 font-semibold uppercase tracking-wider text-slate-300">Analyst Notes</h3>
              <textarea
                rows={5}
                value={inv.notes}
                onChange={(e) => updateInvestigationNotes(inv.id, e.target.value)}
                className="w-full rounded border border-slate-400/20 bg-[#04070e] p-2.5 text-slate-200"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
