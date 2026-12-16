'use client';

import React from 'react';

interface IncidentHealthCardProps {
  totalCount: number;
  activeCount: number;
  criticalCount: number;
}

export function IncidentHealthCard({
  totalCount,
  activeCount,
  criticalCount,
}: IncidentHealthCardProps) {
  const score = Math.max(35, Math.min(100, 100 - criticalCount * 10 - activeCount * 2));
  const label = score >= 85 ? 'Excellent' : score >= 65 ? 'Good' : 'Attention';

  return (
    <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-4 space-y-3 shadow-[0_0_24px_rgba(16,185,129,0.08)]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">Incident Health Score</h2>
        <span className="text-[11px] text-emerald-400">● Operational</span>
      </div>

      <div className="flex flex-col items-center py-1">
        <svg viewBox="0 0 180 105" className="w-44 h-28">
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke="#1f2937"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 20 90 A 70 70 0 0 1 148 52"
            fill="none"
            stroke="url(#nvGaugeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="nvGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#2dd4bf" />
            </linearGradient>
          </defs>
          <text x="90" y="75" textAnchor="middle" fill="#ffffff" fontSize="26" fontWeight="700">
            {score}
            <tspan fontSize="12" fill="#9ca3af">/100</tspan>
          </text>
          <text x="90" y="95" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="600">
            {label}
          </text>
        </svg>
      </div>

      <div className="space-y-2 text-xs border-t border-zinc-800/80 pt-3">
        <div className="flex justify-between">
          <span className="text-zinc-400">Total cases</span>
          <span className="font-semibold text-white">{totalCount}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Active cases</span>
          <span className="font-semibold text-amber-300">{activeCount}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Critical cases</span>
          <span className="font-semibold text-red-400">{criticalCount}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">SLA Compliance</span>
          <span className="font-semibold text-emerald-400">97%</span>
        </div>
      </div>
    </div>
  );
}
