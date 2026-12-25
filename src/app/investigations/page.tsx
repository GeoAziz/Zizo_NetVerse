'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { analysisApi, Investigation } from '@/lib/analysisApi';

export default function InvestigationsPage() {
  const [items, setItems] = useState<Investigation[]>([]);
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState('');
  const [objective, setObjective] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    analysisApi.listInvestigations().then(setItems).catch((e) => setError(e.message));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const created = await analysisApi.createInvestigation(title, scope || 'org-default', objective || 'Investigate anomaly');
      setItems((prev) => [created, ...prev]);
      setTitle('');
      setScope('');
      setObjective('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create investigation');
    }
  };

  return (
    <AppLayout>
      <CapabilityGate required="analysis:investigation:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Investigations</h1>
            <p className="text-sm text-gray-400">Structured analytical workflows — independent of declared incidents</p>
          </div>
          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
          <form onSubmit={handleCreate} className="rounded-xl border border-gray-800 bg-gray-900/60 p-4 flex flex-wrap gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Investigation title"
              className="flex-1 min-w-[200px] rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100"
            />
            <input
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              placeholder="Scope (e.g. edge-sensor-02)"
              className="rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100"
            />
            <input
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Objective"
              className="flex-1 min-w-[200px] rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100"
            />
            <button type="submit" className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white">
              + New Investigation
            </button>
          </form>
          <div className="space-y-3">
            {items.map((inv) => (
              <div key={inv.id} className="rounded-xl border border-gray-800 bg-gray-900/60 p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-100">{inv.title}</span>
                  <span className="font-mono text-xs text-teal-300">{inv.status}</span>
                </div>
                <div className="text-xs text-gray-400">Scope: {inv.scope} · Assigned: {inv.assigned_to}</div>
                <div className="text-sm text-gray-300">{inv.objective}</div>
              </div>
            ))}
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
