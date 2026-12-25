'use client';

import React, { useState } from 'react';
import { useViewer } from '@/contexts/ViewerContext';

export default function ViewerContributionsView() {
  const { contributions, addContribution } = useViewer();
  const [title, setTitle] = useState('');
  const [targetId, setTargetId] = useState('site-nbo');
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !note.trim()) return;
    addContribution(title.trim(), targetId, note.trim());
    setTitle('');
    setNote('');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
        <h2 className="font-semibold uppercase tracking-wider text-slate-300">Submit Annotation</h2>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Annotation title..."
          className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 text-slate-100"
        />
        <input
          type="text"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          placeholder="Target ID (e.g. site-nbo)"
          className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 font-mono text-slate-100"
        />
        <textarea
          rows={3}
          required
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Operational note..."
          className="w-full rounded border border-slate-400/20 bg-[#04070e] px-3 py-2 text-slate-100"
        />
        <button type="submit" className="w-full rounded bg-emerald-600 py-2 font-medium text-white hover:bg-emerald-500">
          Submit Contribution
        </button>
      </form>

      <div className="space-y-2.5 lg:col-span-2">
        {contributions.map((c) => (
          <div key={c.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-emerald-300">{c.id} → {c.targetId}</span>
              <span className="uppercase text-slate-400">{c.status}</span>
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-100">{c.title}</div>
            <p className="mt-1 text-slate-300">{c.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
