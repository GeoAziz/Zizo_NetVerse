'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { analysisApi, Anomaly } from '@/lib/analysisApi';

export default function AnomaliesPage() {
  const [items, setItems] = useState<Anomaly[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    analysisApi.listAnomalies().then(setItems).catch((e) => setError(e.message));
  }, []);

  return (
    <AppLayout>
      <CapabilityGate required="analysis:anomaly:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Detected Anomalies</h1>
            <p className="text-sm text-gray-400">Statistical deviations requiring analyst triage</p>
          </div>
          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((a) => (
              <div key={a.id} className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-gray-100">{a.title}</h2>
                  <ProvenanceBadge mode={a.provenance} />
                </div>
                <div className="text-xs font-mono text-amber-300">
                  {a.severity} · {a.metric}: {a.deviation}
                </div>
                <div className="text-xs text-gray-400">Device: {a.device_id}</div>
              </div>
            ))}
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
