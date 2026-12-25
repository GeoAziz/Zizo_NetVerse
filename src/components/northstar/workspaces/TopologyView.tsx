'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNorthstar } from '@/contexts/NorthstarContext';
import { listOperationsDevices } from '@/lib/northstarApi';
import { operationsApi } from '@/lib/operationsApi';
import { DEMO_DEVICES, DEMO_LINKS } from '@/lib/northstarDemoData';

type TopologyNode = {
  id: string;
  label: string;
  status: string;
  x: number;
  y: number;
  raw: Record<string, unknown>;
};

const normalizeStatus = (status: string) => status.toUpperCase();
const hasIssue = (status: string) => !['HEALTHY', 'ONLINE'].includes(normalizeStatus(status));

export default function TopologyView() {
  const { focusSiteId, selectEntity } = useNorthstar();
  const [zoom, setZoom] = useState(1);
  const [linkFilter, setLinkFilter] = useState<'all' | 'issues'>('all');

  const {
    data: devices = [],
    isLoading: devicesLoading,
    error: devicesError,
  } = useQuery({
    queryKey: ['northstar', 'topology-devices', focusSiteId],
    queryFn: () => listOperationsDevices(focusSiteId),
  });
  const {
    data: links = [],
    isLoading: linksLoading,
    error: linksError,
  } = useQuery({
    queryKey: ['northstar', 'topology-links'],
    queryFn: () => operationsApi.listLinks(),
  });

  const usingDemoData = Boolean(devicesError || linksError);
  const sourceDevices = usingDemoData
    ? DEMO_DEVICES.filter((device) => focusSiteId === 'all' || device.site_id === focusSiteId)
    : devices;
  const sourceLinks = usingDemoData
    ? DEMO_LINKS.map((link) => ({ ...link, org_id: 'northstar-demo' }))
    : links;
  const nodes: TopologyNode[] = sourceDevices.map((device, index) => ({
    id: String(device.id ?? `dev-${index}`),
    label: String(device.hostname ?? device.id ?? `Node-${index + 1}`),
    status: String(device.status ?? 'UNKNOWN'),
    x: 120 + (index % 3) * 240,
    y: 82 + Math.floor(index / 3) * 112,
    raw: device,
  }));
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const visibleLinks = sourceLinks.filter((link) => {
    const inGraph = nodeById.has(link.source_id) && nodeById.has(link.target_id);
    return inGraph && (linkFilter === 'all' || hasIssue(link.status));
  });
  const isLoading = devicesLoading || linksLoading;

  return (
    <div className="flex min-h-[480px] flex-1 flex-col overflow-hidden rounded-lg border border-slate-400/15 bg-[#05080f]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/15 bg-[#0c1320] px-3 py-2.5">
        <div className="text-xs text-slate-300">
          {nodes.length} devices · {visibleLinks.length} links
          <span className="ml-2 text-slate-500">Scope: {focusSiteId === 'all' ? 'All Sites' : focusSiteId}</span>
          {usingDemoData && <span className="ml-2 rounded bg-amber-400/10 px-1.5 py-0.5 text-[9px] text-amber-200">SIMULATED SNAPSHOT</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'issues'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={linkFilter === filter}
              onClick={() => setLinkFilter(filter)}
              className={`rounded-md px-2.5 py-1 text-xs ${
                linkFilter === filter
                  ? 'bg-cyan-400/20 text-cyan-300'
                  : 'border border-slate-400/15 text-slate-400 hover:text-slate-200'
              }`}
            >
              {filter === 'all' ? 'All Links' : 'Degraded / Down'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setZoom((current) => Math.max(0.55, current - 0.15))}
            aria-label="Zoom out topology"
            className="rounded border border-slate-400/20 px-2 py-1 text-xs text-slate-300 hover:bg-white/5"
          >
            −
          </button>
          <span className="min-w-10 text-center font-mono text-[10px] text-slate-400">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((current) => Math.min(1.8, current + 0.15))}
            aria-label="Zoom in topology"
            className="rounded border border-slate-400/20 px-2 py-1 text-xs text-slate-300 hover:bg-white/5"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset topology view"
            className="rounded border border-slate-400/20 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/5"
          >
            Reset
          </button>
        </div>
      </div>
      {usingDemoData && (
        <div role="status" className="border-b border-amber-400/20 bg-amber-400/5 px-3 py-2 text-[10px] text-amber-200">
          Live topology data is unavailable; showing the simulated reference graph.
        </div>
      )}

      {isLoading ? (
        <div className="flex-1 animate-pulse bg-[#0c1320]" aria-label="Loading network topology" />
      ) : nodes.length === 0 ? (
        <div className="m-4 rounded-md border border-slate-400/15 bg-[#0c1320] p-4 text-xs text-slate-400">
          No devices are available in the selected site scope.
        </div>
      ) : (
        <div className="relative flex-1 overflow-auto">
          <svg
            viewBox="0 0 720 420"
            role="img"
            aria-label="Interactive network device topology"
            className="h-full min-h-[420px] w-full min-w-[600px]"
          >
            <g transform={`translate(${360 - 360 * zoom}, ${210 - 210 * zoom}) scale(${zoom})`}>
              {visibleLinks.map((link) => {
                const source = nodeById.get(link.source_id);
                const target = nodeById.get(link.target_id);
                if (!source || !target) return null;
                const issue = hasIssue(link.status);
                return (
                  <g
                    key={link.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${source.label} to ${target.label}, ${link.status}, ${link.bandwidth}, ${link.latency_ms} milliseconds`}
                    className="cursor-pointer"
                    onClick={() => selectEntity({
                      type: 'link',
                      id: link.id,
                      label: `${source.label} ⇄ ${target.label}`,
                      data: { ...link },
                    })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        selectEntity({
                          type: 'link',
                          id: link.id,
                          label: `${source.label} ⇄ ${target.label}`,
                          data: { ...link },
                        });
                      }
                    }}
                  >
                    <line
                      x1={source.x}
                      y1={source.y}
                      x2={target.x}
                      y2={target.y}
                      stroke={issue ? '#ef4444' : '#22d3ee'}
                      strokeOpacity={issue ? 0.8 : 0.48}
                      strokeWidth={issue ? 3 : 2}
                      strokeDasharray={issue ? '6 4' : undefined}
                    />
                    <rect
                      x={(source.x + target.x) / 2 - 44}
                      y={(source.y + target.y) / 2 - 9}
                      width="88"
                      height="18"
                      rx="4"
                      fill="#080d16"
                      stroke={issue ? '#ef4444' : '#22d3ee'}
                      strokeOpacity="0.4"
                    />
                    <text
                      x={(source.x + target.x) / 2}
                      y={(source.y + target.y) / 2 + 3}
                      textAnchor="middle"
                      fill="#a2b2c8"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      {link.latency_ms} ms · {link.bandwidth}
                    </text>
                  </g>
                );
              })}
              {nodes.map((node) => {
                const issue = hasIssue(node.status);
                const fill = issue ? '#ef4444' : '#22d3ee';
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.label}, ${node.status}`}
                    className="cursor-pointer"
                    onClick={() => selectEntity({ type: 'device', id: node.id, label: node.label, data: node.raw })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        selectEntity({ type: 'device', id: node.id, label: node.label, data: node.raw });
                      }
                    }}
                  >
                    <rect x={-72} y={-24} width={144} height={48} rx={8} fill="#111a2b" stroke={fill} strokeWidth={1.5} />
                    <circle cx={-57} cy={0} r={4} fill={fill} />
                    <text x={-47} y={-2} fill="#e6edf6" fontSize="10.5" fontFamily="monospace">{node.label}</text>
                    <text x={-47} y={13} fill="#8496af" fontSize="9">{String(node.raw.role ?? 'Network device')}</text>
                  </g>
                );
              })}
            </g>
          </svg>
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-3 rounded-md border border-slate-400/15 bg-[#080d16]/90 px-2.5 py-1.5 text-[10px] text-slate-300">
            <span><span className="mr-1 text-cyan-300">━</span> Healthy link</span>
            <span><span className="mr-1 text-red-300">┄</span> Degraded / down</span>
            <span className="text-slate-500">Select a node or link to inspect</span>
          </div>
        </div>
      )}
    </div>
  );
}
