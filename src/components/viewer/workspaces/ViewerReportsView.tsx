'use client';

import React, { useState } from 'react';
import { VIEWER_REPORTS } from '@/lib/viewerDemoData';
import { useViewer } from '@/contexts/ViewerContext';
import { Download, Printer } from 'lucide-react';

export default function ViewerReportsView() {
  const { pushToast, selectEntity } = useViewer();
  const [selectedId, setSelectedId] = useState(VIEWER_REPORTS[0].id);
  const active = VIEWER_REPORTS.find((r) => r.id === selectedId) ?? VIEWER_REPORTS[0];

  const downloadMd = () => {
    const blob = new Blob([active.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Downloaded ${active.id}.md`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-2.5">
        {VIEWER_REPORTS.map((rep) => (
          <button
            key={rep.id}
            type="button"
            onClick={() => {
              setSelectedId(rep.id);
              selectEntity({ type: 'report', id: rep.id, label: rep.title, data: { type: rep.type, trust: rep.trust } });
            }}
            className={`w-full rounded-lg border p-3.5 text-left ${
              rep.id === active.id ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-slate-400/15 bg-[#0a111f]'
            }`}
          >
            <div className="font-mono text-[11px] text-emerald-300">{rep.id} · {rep.type}</div>
            <div className="mt-1 text-xs font-semibold text-slate-100">{rep.title}</div>
          </button>
        ))}
      </div>
      <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 lg:col-span-2">
        <div className="flex items-center justify-between border-b border-slate-400/15 pb-3 text-xs">
          <span className="font-semibold text-slate-200">{active.title}</span>
          <div className="flex gap-2">
            <button type="button" onClick={downloadMd} className="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-200">
              <Download className="h-3.5 w-3.5" /> Markdown
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-slate-300">
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </div>
        </div>
        <pre className="whitespace-pre-wrap rounded bg-[#04070e] p-4 font-mono text-xs text-slate-200">{active.markdown}</pre>
      </div>
    </div>
  );
}
