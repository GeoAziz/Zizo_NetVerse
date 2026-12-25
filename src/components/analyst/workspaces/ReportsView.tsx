'use client';

import React, { useState } from 'react';
import { useAnalyst } from '@/contexts/AnalystContext';
import { Download, Printer, FileText } from 'lucide-react';

export default function ReportsView() {
  const { reports, pushToast } = useAnalyst();
  const [selectedId, setSelectedId] = useState(reports[0]?.id ?? '');
  const active = reports.find((r) => r.id === selectedId) ?? reports[0];

  const handleDownload = (ext: 'md' | 'json') => {
    if (!active) return;
    const content = ext === 'md' ? active.markdown : JSON.stringify(active, null, 2);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Downloaded ${active.id}.${ext}`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-2.5">
        {reports.map((rep) => (
          <button
            key={rep.id}
            type="button"
            onClick={() => setSelectedId(rep.id)}
            className={`w-full rounded-lg border p-3.5 text-left transition ${
              rep.id === active?.id
                ? 'border-cyan-400/40 bg-cyan-500/10'
                : 'border-slate-400/15 bg-[#0a111f] hover:border-slate-400/30'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-cyan-300">{rep.id}</span>
              <span className={rep.status === 'ready' ? 'text-emerald-400' : 'text-amber-300'}>{rep.status.toUpperCase()}</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-slate-100">{rep.title}</div>
            <div className="mt-1 text-[11px] text-slate-400">{rep.author} · {rep.investigationId}</div>
          </button>
        ))}
      </div>

      {active && (
        <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-400/15 pb-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <FileText className="h-4 w-4 text-cyan-400" />
              Live Briefing Preview
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleDownload('md')}
                className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-cyan-200 hover:bg-cyan-500/20"
              >
                <Download className="h-3.5 w-3.5" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() => handleDownload('json')}
                className="inline-flex items-center gap-1 rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-slate-300 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-slate-300 hover:text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>
          <pre className="whitespace-pre-wrap rounded-lg border border-slate-400/10 bg-[#04070e] p-4 font-mono text-xs leading-relaxed text-slate-200">
            {active.markdown}
          </pre>
        </div>
      )}
    </div>
  );
}
