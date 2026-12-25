'use client';

import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';

export default function TelemetryPage() {
  return (
    <AppLayout>
      <CapabilityGate required="network:telemetry:read">
        <div className="space-y-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-100">Network Telemetry</h1>
              <p className="text-sm text-gray-400">Scoped time-series throughput, interface drops, and retention windows</p>
            </div>
            <ProvenanceBadge mode="LIVE" />
          </div>
          <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-6 text-sm text-gray-300">
            Telemetry queries are bound to organization retention windows and InfluxDB 2 availability.
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
