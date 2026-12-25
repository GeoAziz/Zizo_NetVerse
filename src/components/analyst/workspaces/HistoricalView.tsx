'use client';

import React, { useState } from 'react';
import { HISTORICAL_PATTERNS } from '@/lib/analystDemoData';
import { useAnalyst } from '@/contexts/AnalystContext';
import { History, ArrowRight } from 'lucide-react';

export default function HistoricalView() {
  const { pushToast, navigateToWorkspace } = useAnalyst();
  const [selectedId, setSelectedId] = useState(HISTORICAL_PATTERNS[0].id);
  const selected = HISTORICAL_PATTERNS.find((p) => p.id === selectedId) ?? HISTORICAL_PATTERNS[0];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-2.5 lg:col-span-2">
        {HISTORICAL_PATTERNS.map((pat) => (
          <button
            key={pat.id}
            type="button"
            onClick={() => setSelectedId(pat.id)}
            className={`w-full rounded-lg border p-4 text-left transition ${
              pat.id === selectedId
                ? 'border-cyan-400/40 bg-cyan-500/10'
                : 'border-slate-400/15 bg-[#0a111f] hover:border-slate-400/30'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-cyan-300">{pat.id} · {pat.category}</span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                {pat.similarityPct}% match
              </span>
            </div>
            <h3 className="mt-1 text-sm font-semibold text-slate-100">{pat.title}</h3>
            <div className="mt-2 flex flex-wrap gap-4 font-mono text-[11px] text-slate-400">
              <span>Occurrences: {pat.occurrences}</span>
              <span>Avg Duration: {pat.avgDurationMin}m</span>
              <span>Last Seen: {pat.lastSeen}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
        <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-slate-300">
          <History className="h-4 w-4 text-cyan-400" />
          Pattern Signature
        </div>
        <div className="rounded border border-slate-400/15 bg-[#04070e] p-3 font-mono text-[11px] text-cyan-200">
          {selected.signature}
        </div>
        <div className="text-slate-400">
          Recommended Playbook: <span className="font-mono text-slate-200">{selected.recommendedPlaybook}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            pushToast(`Loaded ${selected.id} into Signal Explorer comparison`);
            navigateToWorkspace('signal-explorer');
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-cyan-600 px-3 py-2 font-medium text-white hover:bg-cyan-500"
        >
          Compare with Active Signal
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
