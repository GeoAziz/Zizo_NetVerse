'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { operationsApi, SensorSummary } from '@/lib/operationsApi';

export default function SensorsPage() {
  const [sensors, setSensors] = useState<SensorSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setSensors(await operationsApi.listSensors());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load sensors');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRestart = async (id: string) => {
    try {
      const updated = await operationsApi.restartSensor(id);
      setSensors((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Sensor restart failed');
    }
  };

  return (
    <AppLayout>
      <CapabilityGate required="network:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Sensors &amp; Taps</h1>
            <p className="text-sm text-gray-400">Collection sensor fleet, ring-buffer utilization, and lifecycle</p>
          </div>
          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
          <div className="grid gap-4 md:grid-cols-3">
            {sensors.map((s) => (
              <div key={s.id} className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-gray-100">{s.name}</h2>
                  <ProvenanceBadge mode={s.provenance} />
                </div>
                <div className="text-xs font-mono text-gray-400">iface: {s.interface} · status: {s.status}</div>
                <div className="text-sm text-gray-300">CPU: {s.cpu_pct}% · Ring Buffer: {s.ring_buffer_pct}%</div>
                <button
                  onClick={() => handleRestart(s.id)}
                  className="rounded-md border border-gray-700 bg-gray-800 px-3 py-1.5 text-xs text-gray-100 hover:bg-gray-700"
                >
                  Restart Sensor
                </button>
              </div>
            ))}
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
