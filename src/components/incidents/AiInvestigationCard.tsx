'use client';

import React from 'react';

interface AiInvestigationCardProps {
  summary: string;
  recommendations?: string[];
  analyzing?: boolean;
  onRunAnalysis?: () => void;
}

export function AiInvestigationCard({
  summary,
  recommendations = [],
  analyzing = false,
  onRunAnalysis,
}: AiInvestigationCardProps) {
  return (
    <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-zinc-200">AI Investigation</h2>
        {onRunAnalysis && (
          <button
            onClick={onRunAnalysis}
            disabled={analyzing}
            className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 disabled:opacity-50 transition"
          >
            {analyzing ? 'Analyzing...' : '⚡ Run AI Analysis'}
          </button>
        )}
      </div>

      <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-950/70 p-3 rounded-lg border border-zinc-800/80">
        {summary || 'Select an incident to view AI-assisted investigation summary.'}
      </p>

      {recommendations.length > 0 && (
        <div className="space-y-1 bg-zinc-950/70 p-2.5 rounded-lg border border-emerald-500/20">
          <div className="text-[10px] font-semibold uppercase text-emerald-400">
            AI Recommendations
          </div>
          <ul className="space-y-1 text-[11px] text-zinc-300 list-disc list-inside">
            {recommendations.slice(0, 3).map((rec, idx) => (
              <li key={idx}>{rec}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="pt-1">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs text-zinc-400">Threat Attribution</span>
          <span className="text-lg font-bold text-white">
            204 <span className="text-[11px] text-emerald-400 font-normal">+18% ↑</span>
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 items-end h-20 bg-zinc-950/70 p-2.5 rounded-lg border border-zinc-800/70">
          <div className="flex flex-col items-center gap-1 h-full justify-end">
            <div className="w-5 bg-amber-400/80 rounded-t" style={{ height: '65%' }} />
            <span className="text-[9px] text-zinc-400">Financial</span>
          </div>
          <div className="flex flex-col items-center gap-1 h-full justify-end">
            <div className="w-5 bg-red-400/80 rounded-t" style={{ height: '48%' }} />
            <span className="text-[9px] text-zinc-400">DPRK</span>
          </div>
          <div className="flex flex-col items-center gap-1 h-full justify-end">
            <div className="w-5 bg-emerald-400/80 rounded-t" style={{ height: '36%' }} />
            <span className="text-[9px] text-zinc-400">Espionage</span>
          </div>
        </div>
      </div>
    </div>
  );
}
