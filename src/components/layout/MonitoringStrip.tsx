'use client';

import React from 'react';

interface MonitoringStripProps {
  streamStatus?: 'live' | 'stale' | 'disconnected';
  lastUpdated?: string;
  role?: string;
}

export function MonitoringStrip({
  streamStatus = 'live',
  lastUpdated = 'Just now',
  role = 'viewer',
}: MonitoringStripProps) {
  const badgeColor =
    streamStatus === 'live'
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      : streamStatus === 'stale'
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-rose-500/15 text-rose-400 border-rose-500/30';

  return (
    <section
      aria-label="Monitoring and data freshness indicators"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-2 text-xs text-slate-300"
    >
      <div className="flex items-center gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium ${badgeColor}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {streamStatus.toUpperCase()}
        </span>
        <span className="text-slate-400">Last updated: {lastUpdated}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono uppercase text-cyan-300">
          {role} mode
        </span>
      </div>
    </section>
  );
}
