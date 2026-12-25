'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNorthstar } from '@/contexts/NorthstarContext';
import { listOperationsSensors } from '@/lib/northstarApi';
import { DEMO_SENSORS } from '@/lib/northstarDemoData';

type SensorStatus = 'all' | 'healthy' | 'degraded' | 'warning' | 'disconnected' | 'restarting';

const field = (record: Record<string, unknown>, key: string, fallback = '—') =>
  String(record[key] ?? fallback);

const statusTone = (status: string) => {
  switch (status.toLowerCase()) {
    case 'online':
    case 'healthy':
      return 'bg-emerald-500/15 text-emerald-300';
    case 'degraded':
    case 'warning':
      return 'bg-amber-500/15 text-amber-300';
    case 'offline':
    case 'disconnected':
      return 'bg-red-500/15 text-red-300';
    case 'restarting':
      return 'bg-cyan-400/15 text-cyan-300';
    default:
      return 'bg-slate-400/15 text-slate-300';
  }
};

function formatTimestamp(timestamp: unknown) {
  if (typeof timestamp !== 'string' && typeof timestamp !== 'number') return '—';
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? String(timestamp) : date.toLocaleString();
}

function heartbeatAge(timestamp: unknown) {
  if (typeof timestamp !== 'string' && typeof timestamp !== 'number') return 'Not reported';
  const time = new Date(timestamp).getTime();
  if (Number.isNaN(time)) return 'Not reported';
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}

export default function SensorsView() {
  const { focusSiteId, selectEntity } = useNorthstar();
  const [statusFilter, setStatusFilter] = useState<SensorStatus>('all');

  const {
    data: sensors = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['northstar', 'sensors', focusSiteId],
    queryFn: () => listOperationsSensors(focusSiteId),
  });
  const usingDemoData = Boolean(error);
  const sourceSensors = usingDemoData
    ? DEMO_SENSORS.filter((sensor) => focusSiteId === 'all' || sensor.site_id === focusSiteId)
    : sensors;
  const normalizeStatus = (status: string) => {
    const normalized = status.toLowerCase();
    if (normalized === 'online') return 'healthy';
    if (normalized === 'offline') return 'disconnected';
    return normalized;
  };

  const counts = useMemo(() => ({
    total: sourceSensors.length,
    healthy: sourceSensors.filter((sensor) => ['online', 'healthy'].includes(field(sensor, 'status').toLowerCase())).length,
    degraded: sourceSensors.filter((sensor) => ['degraded', 'warning'].includes(field(sensor, 'status').toLowerCase())).length,
    offline: sourceSensors.filter((sensor) => ['offline', 'disconnected'].includes(field(sensor, 'status').toLowerCase())).length,
  }), [sourceSensors]);

  const filtered = sourceSensors.filter((sensor) => (
    statusFilter === 'all' || normalizeStatus(field(sensor, 'status')) === statusFilter
  ));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {[
          { label: 'Total Collectors', count: counts.total, tone: 'text-slate-100' },
          { label: 'Healthy', count: counts.healthy, tone: 'text-emerald-300' },
          { label: 'Degraded', count: counts.degraded, tone: 'text-amber-300' },
          { label: 'Offline', count: counts.offline, tone: 'text-red-300' },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-400/15 bg-[#0c1320] px-3 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">{item.label}</div>
            <div className={`mt-1 font-mono text-xl font-semibold ${item.tone}`}>{isLoading ? '—' : item.count}</div>
          </div>
        ))}
      </div>
      {usingDemoData && (
        <div role="status" className="rounded-md border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-[10px] text-amber-200">
          Live collector data is unavailable; showing the simulated reference snapshot.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter sensors by status">
          {(['all', 'disconnected', 'degraded', 'warning', 'restarting', 'healthy'] as const).map((status) => (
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
        <span className="font-mono text-[10px] text-slate-400">
          {filtered.length} of {isLoading ? '—' : sourceSensors.length} collectors · {focusSiteId === 'all' ? 'All Sites' : focusSiteId}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-400/15 bg-[#0c1320]">
        <table className="w-full min-w-[850px] text-left text-xs">
          <thead className="border-b border-slate-400/15 bg-[#111a2b] text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-3 py-2.5">Collector</th>
              <th className="px-3 py-2.5">Type / Interface</th>
              <th className="px-3 py-2.5">Site / Attached Device</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Heartbeat</th>
              <th className="px-3 py-2.5">CPU / Buffer</th>
              <th className="px-3 py-2.5">Last Seen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400/10">
            {isLoading ? (
              <tr><td colSpan={7} className="px-3 py-4 text-slate-400">Loading sensor and agent health…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-3 py-4 text-slate-500">No collectors match the current status filter.</td></tr>
            ) : (
              filtered.map((sensor, index) => {
                const id = field(sensor, 'id', `sensor-${index}`);
                const name = field(sensor, 'name', id);
                const status = field(sensor, 'status', 'unknown');
                const heartbeat = sensor.last_heartbeat ?? sensor.heartbeat;
                const kind = field(sensor, 'kind', id.toLowerCase().includes('agent') ? 'Agent' : 'Sensor');
                return (
                  <tr
                    key={id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect ${name}, ${status}`}
                    onClick={() => selectEntity({ type: 'sensor', id, label: name, data: sensor })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        selectEntity({ type: 'sensor', id, label: name, data: sensor });
                      }
                    }}
                    className="cursor-pointer hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    <td className="px-3 py-2.5">
                      <strong className="font-mono font-medium text-slate-200">{name}</strong>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{id}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">
                      {kind}<div className="mt-0.5 font-mono text-[10px] text-slate-500">{field(sensor, 'interface')}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">
                      {field(sensor, 'site_id', field(sensor, 'siteId', 'Global'))}
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{field(sensor, 'device_id', field(sensor, 'deviceId'))}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${statusTone(status)}`}>{status}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-300">{heartbeatAge(heartbeat)}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-300">
                      {field(sensor, 'cpu_pct')}% / {field(sensor, 'ring_buffer_pct')}%
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-400">{heartbeat ? formatTimestamp(heartbeat) : '—'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
