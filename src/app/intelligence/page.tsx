'use client';

import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';

export default function IntelligencePage() {
  return (
    <AppLayout>
      <CapabilityGate required="analysis:evidence:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Historical Intelligence Memory</h1>
            <p className="text-sm text-gray-400">Verified lessons promoted from post-incident reviews</p>
          </div>
          <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-6 text-sm text-gray-300">
            Retained evidence and validated root causes are preserved separately from unverified hypotheses.
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
