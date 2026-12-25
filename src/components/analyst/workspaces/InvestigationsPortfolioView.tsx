'use client';

import React, { useState } from 'react';
import { useAnalyst } from '@/contexts/AnalystContext';
import { SeverityLevel } from '@/lib/analystDemoData';
import { Plus, ArrowUpRight, X } from 'lucide-react';

export default function InvestigationsPortfolioView() {
  const { investigations, setActiveInvId, navigateToWorkspace, createInvestigation } = useAnalyst();
  const [filter, setFilter] = useState<'all' | 'active' | 'triage'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<SeverityLevel>('high');
  const [hypothesis, setHypothesis] = useState('');

  const filtered = investigations.filter((i) => filter === 'all' || i.status === filter);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createInvestigation(title.trim(), priority, hypothesis.trim() || 'Initial investigation hypothesis.');
    setTitle('');
    setHypothesis('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          {(['all', 'active', 'triage'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-md border px-3 py-1 capitalize ${
                filter === f
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-400/15 bg-[#0a111f] text-slate-400 hover:text-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500"
        >
          <Plus className="h-3.5 w-3.5" />
          New Investigation
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((inv) => (
          <div
            key={inv.id}
            className="flex flex-col justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 hover:border-cyan-400/35"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-cyan-300">{inv.id}</span>
                <span className="rounded bg-red-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-red-300">
                  {inv.priority}
                </span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-slate-100">{inv.title}</h3>
              <p className="mt-1 text-xs text-slate-400">{inv.hypothesis}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-400/10 pt-3 text-[11px] text-slate-400">
              <div className="font-mono">
                {inv.signalIds.length} signals · {inv.evidenceIds.length} evidence · Lead: {inv.lead}
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveInvId(inv.id);
                  navigateToWorkspace('investigation-workspace');
                }}
                className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:underline"
              >
                Open <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-3 rounded-xl border border-slate-400/25 bg-[#0a111f] p-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">New Investigation</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Investigation title..."
              className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 text-slate-100"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as SeverityLevel)}
              className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 text-slate-100"
            >
              <option value="critical">Priority: Critical</option>
              <option value="high">Priority: High</option>
              <option value="medium">Priority: Medium</option>
              <option value="low">Priority: Low</option>
            </select>
            <textarea
              rows={3}
              value={hypothesis}
              onChange={(e) => setHypothesis(e.target.value)}
              placeholder="Working hypothesis..."
              className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded px-3 py-1.5 text-slate-400 hover:text-white">
                Cancel
              </button>
              <button type="submit" className="rounded bg-cyan-600 px-3 py-1.5 font-medium text-white hover:bg-cyan-500">
                Create Case
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
