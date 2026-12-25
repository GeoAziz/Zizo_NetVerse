'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNorthstar } from '@/contexts/NorthstarContext';
import {
  listAnalysisAnomalies,
  listAnalysisObservations,
} from '@/lib/northstarApi';
import { DEMO_ANOMALIES, DEMO_OBSERVATIONS } from '@/lib/northstarDemoData';

type TimeRange = '1h' | '6h' | '24h' | '7d';
type MetricCard = {
  id: string;
  metric: string;
  value: string;
  description: string;
  color: string;
  points: number[];
  unit: string;
};

function buildSparkPath(points: number[], width: number, height: number): string {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  return points
    .map((point, index) => {
      const x = (index / Math.max(points.length - 1, 1)) * width;
      const y = height - ((point - min) / span) * (height - 12) - 6;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function formatTimestamp(timestamp: unknown) {
  if (typeof timestamp !== 'string' && typeof timestamp !== 'number') return '—';
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? String(timestamp) : date.toLocaleString();
}

export default function TelemetryView() {
  const { focusSiteId, selectEntity, setFocusSiteId } = useNorthstar();
  const [range, setRange] = useState<TimeRange>('24h');
  const {
    data: observations = [],
    isLoading: observationsLoading,
    error: observationsError,
  } = useQuery({
    queryKey: ['northstar', 'observations'],
    queryFn: listAnalysisObservations,
  });
  const {
    data: anomalies = [],
    isLoading: anomaliesLoading,
    error: anomaliesError,
  } = useQuery({
    queryKey: ['northstar', 'anomalies'],
    queryFn: listAnalysisAnomalies,
  });

  const isNbo = focusSiteId === 'all' || focusSiteId === 'site-nbo';
  const isSin = focusSiteId === 'site-sin';
  const rangeScale = range === '1h' ? 0.94 : range === '6h' ? 0.98 : range === '7d' ? 1.05 : 1;
  const scalePoints = (points: number[]) => points.map((point) => Number((point * rangeScale).toFixed(2)));
  const metrics: MetricCard[] = [
    {
      id: 'packet-loss',
      metric: 'Packet Loss',
      value: isNbo ? '4.8%' : '0.2%',
      description: isNbo ? 'Elevated on the NBO backbone' : 'Nominal baseline',
      color: '#ef4444',
      points: scalePoints(isNbo ? [0.1, 0.2, 0.2, 0.1, 0.3, 0.4, 2.1, 3.8, 4.4, 4.8, 4.2, 4.8] : [0.1, 0.1, 0.2, 0.1, 0.1, 0.2, 0.2, 0.1, 0.2, 0.2, 0.1, 0.2]),
      unit: '%',
    },
    {
      id: 'latency',
      metric: 'Core RTT p95',
      value: isSin ? '168 ms' : '142 ms',
      description: isSin ? 'Peak jitter on APAC transit' : 'Elevated backbone RTT',
      color: '#f59e0b',
      points: scalePoints(isSin ? [140, 142, 144, 149, 152, 156, 160, 165, 167, 168, 166, 168] : [98, 99, 101, 100, 103, 112, 128, 138, 145, 142, 140, 142]),
      unit: ' ms',
    },
    {
      id: 'link-utilization',
      metric: 'Link Utilization',
      value: isSin ? '84%' : '78%',
      description: 'Peak utilization across the selected scope',
      color: '#22d3ee',
      points: scalePoints(isSin ? [58, 62, 66, 69, 73, 76, 79, 82, 84, 83, 84, 84] : [48, 52, 54, 58, 61, 67, 72, 75, 78, 84, 81, 78]),
      unit: '%',
    },
    {
      id: 'heartbeat',
      metric: 'Agent Heartbeat Coverage',
      value: isNbo ? '87.5%' : '100%',
      description: isNbo ? 'Collector heartbeat gap detected' : 'Within heartbeat SLA',
      color: '#10b981',
      points: scalePoints(isNbo ? [100, 100, 100, 100, 100, 100, 100, 87.5, 87.5, 87.5, 87.5, 87.5] : [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100]),
      unit: '%',
    },
  ];

  const loading = observationsLoading || anomaliesLoading;
  const usingDemoObservations = Boolean(observationsError);
  const usingDemoAnomalies = Boolean(anomaliesError);
  const sourceObservations: ReadonlyArray<Record<string, unknown>> = usingDemoObservations ? DEMO_OBSERVATIONS : observations;
  const sourceAnomalies: ReadonlyArray<Record<string, unknown>> = usingDemoAnomalies ? DEMO_ANOMALIES : anomalies;
  const rows = useMemo(() => [
    ...sourceObservations.map((record) => ({
      id: String(record.id ?? ''),
      title: String(record.summary ?? record.title ?? record.id ?? 'Observation'),
      metric: String(record.protocol ?? record.metric ?? 'Observation'),
      value: String(record.deviation ?? record.value ?? record.summary ?? '—'),
      device: String(record.device_id ?? '—'),
      severity: String(record.severity ?? 'INFO'),
      timestamp: record.observed_at ?? record.timestamp,
      data: record,
    })),
    ...sourceAnomalies.map((record) => ({
      id: String(record.id ?? ''),
      title: String(record.title ?? record.id ?? 'Anomaly'),
      metric: String(record.metric ?? 'Anomaly'),
      value: String(record.deviation ?? '—'),
      device: String(record.device_id ?? '—'),
      severity: String(record.severity ?? 'MEDIUM'),
      timestamp: record.detected_at ?? record.timestamp,
      data: record,
    })),
  ].filter((record) => record.id), [sourceObservations, sourceAnomalies]);
  const usingDemoData = usingDemoObservations || usingDemoAnomalies;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-400">
          Scope: <span className="font-mono text-cyan-300">{focusSiteId === 'all' ? 'All Sites' : focusSiteId}</span>
          <span className="ml-2 rounded border border-slate-400/15 px-1.5 py-0.5 text-[10px] text-slate-500">ILLUSTRATIVE SERIES · {usingDemoData ? 'SIMULATED FALLBACK' : 'LIVE OBSERVATIONS'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter telemetry by site"
            value={focusSiteId}
            onChange={(event) => setFocusSiteId(event.target.value)}
            className="rounded-md border border-slate-400/20 bg-[#0c1320] px-2.5 py-1 text-xs text-slate-200"
          >
            <option value="all">All Sites</option>
            <option value="site-nbo">Nairobi Regional Hub (NBO-01)</option>
            <option value="site-fra">Frankfurt Core POP (FRA-01)</option>
            <option value="site-sin">Singapore Transit Exchange (SIN-01)</option>
          </select>
          <div className="flex items-center gap-1" role="group" aria-label="Telemetry time range">
            {(['1h', '6h', '24h', '7d'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={range === item}
                onClick={() => setRange(item)}
                className={`rounded px-2.5 py-1 font-mono text-[11px] ${
                  range === item
                    ? 'bg-cyan-400/20 text-cyan-300'
                    : 'border border-slate-400/15 bg-[#0c1320] text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
      {usingDemoData && (
        <div role="status" className="rounded-md border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-[10px] text-amber-200">
          One or more live analysis feeds are unavailable; simulated records are shown only for the failed feed.
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {metrics.map((metric) => (
          <button
            key={metric.id}
            type="button"
            onClick={() => selectEntity({
              type: 'observation',
              id: metric.id,
              label: metric.metric,
              data: { ...metric, range, site_id: focusSiteId },
            })}
            className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-3 text-left transition hover:border-cyan-400/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{metric.metric}</div>
                <div className="mt-1 text-[11px] text-slate-400">{metric.description}</div>
              </div>
              <span className="shrink-0 font-mono text-base font-semibold" style={{ color: metric.color }}>{metric.value}</span>
            </div>
            <svg viewBox="0 0 240 64" role="img" aria-label={`${metric.metric} trend for ${range}`} className="mt-2 h-14 w-full">
              <path d={buildSparkPath(metric.points, 240, 64)} fill="none" stroke={metric.color} strokeWidth={2} strokeLinecap="round" />
            </svg>
            <div className="font-mono text-[10px] text-slate-500">Window: {range} · Latest {metric.points.at(-1)}{metric.unit}</div>
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-lg border border-slate-400/15 bg-[#0c1320]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-400/15 px-3 py-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Observations & Anomalies</h2>
          <span className="text-[10px] text-slate-500">Select a record to inspect source and provenance</span>
        </div>
        {loading ? (
          <div className="p-4 text-xs text-slate-400">Loading observations and anomalies…</div>
        ) : rows.length === 0 ? (
          <div className="p-4 text-xs text-slate-400">No observations or anomalies are available for this organization.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-[#111a2b] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Observation</th>
                  <th className="px-3 py-2.5">Metric / Protocol</th>
                  <th className="px-3 py-2.5">Value / Deviation</th>
                  <th className="px-3 py-2.5">Device</th>
                  <th className="px-3 py-2.5">Severity</th>
                  <th className="px-3 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {rows.map((record) => (
                  <tr
                    key={record.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect ${record.title}`}
                    onClick={() => selectEntity({ type: 'observation', id: record.id, label: record.title, data: record.data })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        selectEntity({ type: 'observation', id: record.id, label: record.title, data: record.data });
                      }
                    }}
                    className="cursor-pointer hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    <td className="px-3 py-2.5">
                      <strong className="text-slate-200">{record.title}</strong>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{record.id}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">{record.metric}</td>
                    <td className="px-3 py-2.5 text-slate-300">{record.value}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-400">{record.device}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">{record.severity}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-slate-400">{formatTimestamp(record.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
