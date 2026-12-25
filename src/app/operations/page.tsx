'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { operationsApi, CaptureState, OperationsHealth } from '@/lib/operationsApi';

export default function OperationsPage() {
  const [health, setHealth] = useState<OperationsHealth | null>(null);
  const [capture, setCapture] = useState<CaptureState | null>(null);
  const [iface, setIface] = useState('eth0');
  const [bpf, setBpf] = useState('tcp port 443 or udp port 53');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const [h, c] = await Promise.all([operationsApi.getHealth(), operationsApi.getCapture()]);
      setHealth(h);
      setCapture(c);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load operations state');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleCapture = async (start: boolean) => {
    try {
      const next = start ? await operationsApi.startCapture(iface, bpf) : await operationsApi.stopCapture();
      setCapture(next);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Capture operation failed');
    }
  };

  return (
    <AppLayout>
      <CapabilityGate required="network:read">
        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-gray-100">Network Operations Deck</h1>
              <p className="text-sm text-gray-400">Sensor lifecycle, capture control, and decoupled store health</p>
            </div>
            {health && <ProvenanceBadge mode={health.provenance} />}
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-100">Packet Capture Control</h2>
                <span className="font-mono text-xs px-2.5 py-1 rounded-full border border-sky-500/40 text-sky-300">
                  {capture?.running ? `RUNNING (${capture.interface})` : 'STOPPED'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={iface}
                  onChange={(e) => setIface(e.target.value)}
                  className="rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100"
                >
                  <option value="eth0">eth0</option>
                  <option value="wlp3s0">wlp3s0</option>
                  <option value="eth1">eth1</option>
                  <option value="any">any</option>
                </select>
                <input
                  value={bpf}
                  onChange={(e) => setBpf(e.target.value)}
                  placeholder="BPF filter"
                  className="flex-1 rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-gray-100"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleCapture(true)}
                  disabled={capture?.running}
                  className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  Start Capture
                </button>
                <button
                  onClick={() => toggleCapture(false)}
                  disabled={!capture?.running}
                  className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  Stop Capture
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-100">Core Stores &amp; Collection Health</h2>
                <span className="font-mono text-xs text-emerald-300">{health?.collection_status ?? 'LOADING'}</span>
              </div>
              <div className="space-y-2 text-sm">
                {health?.core_stores.map((s) => (
                  <div key={s.name} className="flex justify-between border-b border-gray-800 pb-1">
                    <span className="text-gray-300">{s.name}</span>
                    <span className="font-mono text-emerald-400">
                      {s.status} ({s.latency_ms}ms)
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-1 text-gray-300">
                  <span>Sensors Online</span>
                  <span className="font-mono">{health ? `${health.sensors_online}/${health.sensors_total}` : '—'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
