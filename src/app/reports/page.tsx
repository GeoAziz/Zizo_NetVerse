'use client';

import React, { useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { analysisApi, FindingsBrief } from '@/lib/analysisApi';

export default function ReportsPage() {
  const [brief, setBrief] = useState<FindingsBrief | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    try {
      setError(null);
      setBrief(await analysisApi.exportBrief());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Export failed');
    }
  };

  return (
    <AppLayout>
      <CapabilityGate required="analysis:report:create">
        <div className="space-y-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-100">Analytical Reports &amp; Findings Brief</h1>
              <p className="text-sm text-gray-400">Scope- and provenance-preserving structured brief export</p>
            </div>
            <button onClick={handleExport} className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white">
              Export Brief (JSON)
            </button>
          </div>
          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
          {brief && (
            <pre className="rounded-xl border border-gray-800 bg-gray-950 p-4 font-mono text-xs text-gray-200 overflow-x-auto">
              {JSON.stringify(brief, null, 2)}
            </pre>
          )}
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
