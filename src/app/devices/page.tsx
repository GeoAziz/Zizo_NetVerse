'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CapabilityGate } from '@/components/shared/CapabilityGate';
import { operationsApi, NetworkDevice } from '@/lib/operationsApi';

export default function DevicesPage() {
  const [devices, setDevices] = useState<NetworkDevice[]>([]);
  const [diag, setDiag] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    operationsApi.listDevices().then(setDevices).catch((e) => setError(e.message));
  }, []);

  const runPing = async (id: string) => {
    try {
      const res = await operationsApi.pingDevice(id);
      setDiag(res.output);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ping failed');
    }
  };

  const runBounce = async (id: string) => {
    try {
      const res = await operationsApi.bounceDevice(id);
      setDiag(res.output);
      setDevices(await operationsApi.listDevices());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Bounce failed');
    }
  };

  return (
    <AppLayout>
      <CapabilityGate required="network:device:read">
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-100">Devices &amp; Links</h1>
            <p className="text-sm text-gray-400">Canonical network inventory and authorized diagnostics</p>
          </div>
          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
          <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900/60">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-800 text-xs text-gray-400">
                <tr>
                  <th className="p-3">Device</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Interface</th>
                  <th className="p-3">IP</th>
                  <th className="p-3">Latency</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr key={d.id} className="border-b border-gray-800/60">
                    <td className="p-3 font-medium text-gray-100">{d.hostname}</td>
                    <td className="p-3 text-gray-300">{d.role}</td>
                    <td className="p-3 font-mono text-gray-300">{d.interface}</td>
                    <td className="p-3 font-mono text-gray-300">{d.ip}</td>
                    <td className="p-3 font-mono text-gray-300">{d.latency_ms} ms</td>
                    <td className="p-3 font-mono text-xs">{d.status}</td>
                    <td className="p-3 flex gap-2">
                      <button onClick={() => runPing(d.id)} className="rounded border border-gray-700 px-2.5 py-1 text-xs">Ping</button>
                      <button onClick={() => runBounce(d.id)} className="rounded border border-gray-700 px-2.5 py-1 text-xs">Bounce</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {diag && (
            <div className="rounded-lg border border-gray-800 bg-gray-950 p-4 font-mono text-xs text-sky-300">{diag}</div>
          )}
        </div>
      </CapabilityGate>
    </AppLayout>
  );
}
