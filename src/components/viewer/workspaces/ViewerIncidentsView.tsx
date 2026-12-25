'use client';

import React, { useState } from 'react';
import { useViewer } from '@/contexts/ViewerContext';
import { VIEWER_INCIDENTS } from '@/lib/viewerDemoData';

export default function ViewerIncidentsView() {
  const { selectEntity } = useViewer();
  const [sev, setSev] = useState('all');
  const [selectedId, setSelectedId] = useState(VIEWER_INCIDENTS[0].id);

  const filtered = VIEWER_INCIDENTS.filter((i) => sev === 'all' || i.severity === sev);
  const active = VIEWER_INCIDENTS.find((i) => i.id === selectedId) ?? VIEWER_INCIDENTS[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs">
        {(['all', 'critical', 'high', 'medium', 'low'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSev(s)}
            className={`rounded px-2.5 py-1 capitalize ${sev === s ? 'bg-emerald-500/20 text-emerald-200' : 'text-slate-400 hover:text-white'}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-2.5">
          {filtered.map((inc) => (
            <button
              key={inc.id}
              type="button"
              onClick={() => {
                setSelectedId(inc.id);
                selectEntity({ type: 'incident', id: inc.id, label: inc.title, data: { severity: inc.severity, status: inc.status } });
              }}
              className={`w-full rounded-lg border p-3.5 text-left ${
                inc.id === active.id ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-slate-400/15 bg-[#0a111f]'
              }`}
            >
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-red-300">{inc.id}</span>
                <span className="uppercase text-slate-400">{inc.status}</span>
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-100">{inc.title}</div>
              <div className="mt-1 text-[11px] text-slate-400">{inc.region}</div>
            </button>
          ))}
        </div>

        <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs lg:col-span-2">
          <div className="font-mono text-red-300">{active.id} · {active.severity.toUpperCase()}</div>
          <h2 className="text-base font-semibold text-slate-100">{active.title}</h2>
          <p className="text-slate-300">{active.summary}</p>
          <div className="border-t border-slate-400/15 pt-3">
            <div className="mb-2 font-semibold uppercase tracking-wider text-slate-400">Timeline</div>
            <div className="space-y-2">
              {active.timeline.map((t, i) => (
                <div key={i} className="flex gap-3 rounded border border-slate-400/10 bg-[#070c16] px-3 py-2">
                  <span className="font-mono text-emerald-300">{t.time}</span>
                  <span className="text-slate-200">{t.note}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
