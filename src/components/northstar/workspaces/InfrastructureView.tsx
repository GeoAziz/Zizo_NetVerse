'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNorthstar } from '@/contexts/NorthstarContext';
import { listOperationsDevices } from '@/lib/northstarApi';
import { DEMO_DEVICES } from '@/lib/northstarDemoData';
import { NORTHSTAR_SITES } from './GlobalNetworkView';

type StatusFilter = 'all' | 'healthy' | 'degraded' | 'warning' | 'offline';

const value = (record: Record<string, unknown>, key: string, fallback = '—') =>
  String(record[key] ?? fallback);

const statusTone = (status: string) => {
  const normalized = status.toLowerCase();
  if (normalized === 'online' || normalized === 'healthy') return 'bg-emerald-500/15 text-emerald-300';
  if (normalized === 'degraded' || normalized === 'warning') return 'bg-amber-500/15 text-amber-300';
  if (normalized === 'offline' || normalized === 'down') return 'bg-red-500/15 text-red-300';
  return 'bg-slate-400/15 text-slate-300';
};

export default function InfrastructureView() {
  const { focusSiteId, selectEntity, setFocusSiteId } = useNorthstar();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const {
    data: devices = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['northstar', 'infra-devices', focusSiteId],
    queryFn: () => listOperationsDevices(focusSiteId),
  });
  const usingDemoData = Boolean(error);
  const sourceDevices = usingDemoData
    ? DEMO_DEVICES.filter((device) => focusSiteId === 'all' || device.site_id === focusSiteId)
    : devices;
  const normalizedStatus = (status: string) => {
    const normalized = status.toLowerCase();
    return normalized === 'online' ? 'healthy' : normalized;
  };

  const counts = useMemo(() => ({
    total: sourceDevices.length,
    healthy: sourceDevices.filter((device) => ['online', 'healthy'].includes(value(device, 'status').toLowerCase())).length,
    degraded: sourceDevices.filter((device) => value(device, 'status').toLowerCase() === 'degraded').length,
    warning: sourceDevices.filter((device) => value(device, 'status').toLowerCase() === 'warning').length,
    offline: sourceDevices.filter((device) => value(device, 'status').toLowerCase() === 'offline').length,
  }), [sourceDevices]);

  const filtered = sourceDevices.filter((device) => {
    const status = normalizedStatus(value(device, 'status'));
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    if (!query.trim()) return true;
    const needle = query.toLowerCase();
    return ['id', 'hostname', 'ip', 'mac', 'role', 'interface', 'speed']
      .some((field) => value(device, field, '').toLowerCase().includes(needle));
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {[
          { label: 'Managed Devices', count: counts.total, tone: 'text-slate-100' },
          { label: 'Healthy', count: counts.healthy, tone: 'text-emerald-300' },
          { label: 'Degraded', count: counts.degraded, tone: 'text-amber-300' },
          { label: 'Warning / Offline', count: counts.warning + counts.offline, tone: 'text-red-300' },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-400/15 bg-[#0c1320] px-3 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">{item.label}</div>
            <div className={`mt-1 font-mono text-xl font-semibold ${item.tone}`}>{isLoading ? '—' : item.count}</div>
          </div>
        ))}
      </div>
      {usingDemoData && (
        <div role="status" className="rounded-md border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-[10px] text-amber-200">
          Live inventory is unavailable; showing the simulated reference snapshot.
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {NORTHSTAR_SITES.map((site) => (
          <button
            key={site.id}
            type="button"
            aria-pressed={focusSiteId === site.id}
            onClick={() => {
              const nextSite = focusSiteId === site.id ? 'all' : site.id;
              setFocusSiteId(nextSite);
              if (nextSite !== 'all') selectEntity({ type: 'site', id: site.id, label: site.name, data: { ...site } });
            }}
            className={`rounded-md border px-2.5 py-2 text-left ${focusSiteId === site.id ? 'border-cyan-400/40 bg-cyan-400/10' : 'border-slate-400/15 bg-[#0c1320] hover:border-slate-400/30'}`}
          >
            <span className="flex items-center justify-between gap-1">
              <strong className="font-mono text-[10px] text-slate-100">{site.code}</strong>
              <span className={`h-1.5 w-1.5 rounded-full ${site.status === 'degraded' ? 'bg-red-400' : site.status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
            </span>
            <span className="mt-1 block truncate text-[10px] text-slate-400">{site.name}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          type="search"
          aria-label="Filter devices"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by hostname, IP, interface, role…"
          className="w-full max-w-sm rounded-md border border-slate-400/20 bg-[#0c1320] px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500"
        />
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter devices by status">
          {(['all', 'healthy', 'warning', 'degraded', 'offline'] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={`rounded-md px-2.5 py-1 text-[11px] capitalize ${
                statusFilter === status
                  ? 'bg-cyan-400/20 text-cyan-300'
                  : 'border border-slate-400/15 bg-[#0c1320] text-slate-400 hover:text-slate-200'
              }`}
            >
              {status === 'all' ? 'All Status' : status}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-400/15 bg-[#0c1320]">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b border-slate-400/15 bg-[#111a2b] text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-3 py-2.5">Device</th>
              <th className="px-3 py-2.5">Role / Interface</th>
              <th className="px-3 py-2.5">Management IP</th>
              <th className="px-3 py-2.5">Link Capacity</th>
              <th className="px-3 py-2.5">Latency</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Traffic RX / TX</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400/10">
            {isLoading ? (
              <tr><td colSpan={7} className="px-3 py-4 text-slate-400">Loading infrastructure inventory…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-3 py-4 text-slate-500">No devices match the current search and status filters.</td></tr>
            ) : (
              filtered.map((device, index) => {
                const id = value(device, 'id', `dev-${index}`);
                const label = value(device, 'hostname', id);
                const status = value(device, 'status', 'unknown');
                return (
                  <tr
                    key={id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect ${label}, ${status}`}
                    onClick={() => selectEntity({ type: 'device', id, label, data: device })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        selectEntity({ type: 'device', id, label, data: device });
                      }
                    }}
                    className="cursor-pointer hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    <td className="px-3 py-2.5">
                      <strong className="font-mono font-medium text-slate-200">{label}</strong>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{id}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">
                      {value(device, 'role')}
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{value(device, 'interface')}</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-300">{value(device, 'ip')}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-300">{value(device, 'speed')}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-300">{value(device, 'latency_ms')} ms</td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${statusTone(status)}`}>{status}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-400">{value(device, 'rx_bytes')} / {value(device, 'tx_bytes')}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-slate-500">
        {filtered.length} of {isLoading ? '—' : sourceDevices.length} devices · {focusSiteId === 'all' ? 'All Sites' : focusSiteId}
      </p>
    </div>
  );
}
