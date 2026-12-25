'use client';

import React, { useState } from 'react';
import { VIEWER_ARTICLES } from '@/lib/viewerDemoData';
import { useViewer } from '@/contexts/ViewerContext';

export default function ViewerKnowledgeView() {
  const { selectEntity } = useViewer();
  const [selectedId, setSelectedId] = useState(VIEWER_ARTICLES[0].id);
  const active = VIEWER_ARTICLES.find((a) => a.id === selectedId) ?? VIEWER_ARTICLES[0];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-2.5">
        {VIEWER_ARTICLES.map((art) => (
          <button
            key={art.id}
            type="button"
            onClick={() => {
              setSelectedId(art.id);
              selectEntity({ type: 'article', id: art.id, label: art.title, data: { category: art.category, trust: art.trust } });
            }}
            className={`w-full rounded-lg border p-3.5 text-left ${
              art.id === active.id ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-slate-400/15 bg-[#0a111f]'
            }`}
          >
            <div className="font-mono text-[11px] text-emerald-300">{art.id} · {art.category}</div>
            <div className="mt-1 text-xs font-semibold text-slate-100">{art.title}</div>
          </button>
        ))}
      </div>
      <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs lg:col-span-2">
        <div className="font-mono text-emerald-300">{active.id} · {active.updatedAt}</div>
        <h2 className="text-base font-semibold text-slate-100">{active.title}</h2>
        <p className="text-slate-400">{active.summary}</p>
        <div className="rounded border border-slate-400/10 bg-[#04070e] p-3 leading-relaxed text-slate-200">
          {active.content}
        </div>
      </div>
    </div>
  );
}
