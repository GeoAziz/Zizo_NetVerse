'use client';

import React, { useState } from 'react';
import { useViewer } from '@/contexts/ViewerContext';
import { VIEWER_SITES, VIEWER_SERVICES, VIEWER_ARTICLES, VIEWER_REPORTS } from '@/lib/viewerDemoData';

export default function ViewerExploreView() {
  const { selectEntity } = useViewer();
  const [cat, setCat] = useState<'all' | 'site' | 'service' | 'article' | 'report'>('all');
  const [trust, setTrust] = useState<'all' | 'official' | 'verified'>('all');

  const items = [
    ...VIEWER_SITES.map((s) => ({ type: 'site' as const, id: s.id, title: `${s.code} · ${s.name}`, sub: s.region, trust: s.trust })),
    ...VIEWER_SERVICES.map((s) => ({ type: 'service' as const, id: s.id, title: s.name, sub: s.category, trust: s.trust })),
    ...VIEWER_ARTICLES.map((a) => ({ type: 'article' as const, id: a.id, title: a.title, sub: a.category, trust: a.trust })),
    ...VIEWER_REPORTS.map((r) => ({ type: 'report' as const, id: r.id, title: r.title, sub: r.type, trust: r.trust })),
  ].filter((it) => (cat === 'all' || it.type === cat) && (trust === 'all' || it.trust === trust));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'site', 'service', 'article', 'report'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded px-2.5 py-1 capitalize ${
                cat === c ? 'bg-emerald-500/20 text-emerald-200' : 'text-slate-400 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <select
          value={trust}
          onChange={(e) => setTrust(e.target.value as 'all' | 'official' | 'verified')}
          className="rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-slate-200"
        >
          <option value="all">Trust: All</option>
          <option value="official">Official</option>
          <option value="verified">Verified</option>
        </select>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            onClick={() => selectEntity({ type: it.type, id: it.id, label: it.title, data: { category: it.sub, trust: it.trust } })}
            className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-left hover:border-emerald-400/35"
          >
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="uppercase text-emerald-300">{it.type}</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 uppercase text-slate-300">{it.trust}</span>
            </div>
            <div className="mt-1.5 text-sm font-semibold text-slate-100">{it.title}</div>
            <div className="mt-1 text-xs text-slate-400">{it.sub}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
