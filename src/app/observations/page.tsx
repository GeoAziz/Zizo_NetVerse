'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { analysisApi, Observation } from '@/lib/analysisApi';

export default function ObservationsPage() {
  const [items, setItems] = useState<Observation[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    analysisApi.listObservations().then(setItems).catch((e) => setError(e.message));
  }, []);

  return (
    <AppLayout>
      <CapabilityGate required="analysis:observation:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Network Observations</h1>
            <p className="text-sm text-gray-400">Collected network facts — distinct from anomalies, alerts, and incidents</p>
          </div>
          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
          <div className="space-y-3">
            {items.map((o) => (
              <div key={o.id} className="rounded-xl border border-gray-800 bg-gray-900/60 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-gray-100">{o.summary}</div>
                  <div className="text-xs font-mono text-gray-400">
                    {o.id} · source: {o.source} · device: {o.device_id} · protocol: {o.protocol}
                  </div>
                </div>
                <ProvenanceBadge mode={o.provenance} />
              </div>
            ))}
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
