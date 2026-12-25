'use client';

import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';

export default function AuditPage() {
  return (
    <AppLayout>
      <CapabilityGate required="audit:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Operations Audit Trail</h1>
            <p className="text-sm text-gray-400">Tenant-scoped audit records for capture, sensor, and device actions</p>
          </div>
          <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-6 text-sm text-gray-300">
            All operational interventions are attributed to actor identity, role, organization, and simulation flag.
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
