'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { analysisApi, CorrelationRecord } from '@/lib/analysisApi';

export default function CorrelationPage() {
  const [items, setItems] = useState<CorrelationRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    analysisApi.listCorrelations().then(setItems).catch((e) => setError(e.message));
  }, []);

  return (
    <AppLayout>
      <CapabilityGate required="analysis:correlation:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Correlation Explorer</h1>
            <p className="text-sm text-gray-400">Deterministic vs. AI-inferred relationships (correlation is not causation)</p>
          </div>
          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
          <div className="space-y-3">
            {items.map((c) => (
              <div key={c.id} className="rounded-xl border border-gray-800 bg-gray-900/60 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-sm text-gray-100">{c.source_ref} → {c.target_ref}</div>
                  <div className="text-xs text-gray-400">{c.basis}</div>
                </div>
                <div className="text-right font-mono text-xs">
                  <div className={c.method === 'DETERMINISTIC' ? 'text-emerald-300' : 'text-purple-300'}>{c.method}</div>
                  <div className="text-gray-400">conf: {(c.confidence * 100).toFixed(0)}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
