'use client';

import React, { useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ExportPanel } from './ExportPanel';
import { useWebSocketConnection } from '@/hooks/useVisualization';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { RoleGuardButton } from '@/components/shared/RoleGuardButton';
import { useAuth } from '@/contexts/AuthContext';
import type { DeviceUpdate } from '@/lib/websocketClient';
import type {
  LANFilterMode,
  LANGraphSummary,
  LANLayoutMode,
  LANNodeTypeFilter,
} from './LANVisualization';
import { VIEWER_ALERTS } from '@/lib/viewerFixtures';
import {
  Activity,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  Maximize2,
  Radio,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

const LANVisualization = dynamic(() => import('./LANVisualization'), { ssr: false });

interface LANViewContainerProps {
  enableExport?: boolean;
  showStats?: boolean;
}

function getOpenPortsForDevice(device: DeviceUpdate): string[] {
  switch (device.type) {
    case 'router':
      return ['22/SSH', '53/DNS', '179/BGP', '443/HTTPS'];
    case 'server':
      return device.threat_level === 'high'
        ? ['22/SSH', '53/DNS-TXT', '443/HTTPS', '8443/gRPC']
        : ['22/SSH', '443/HTTPS', '5432/PostgreSQL'];
    case 'pc':
      return device.threat_level === 'critical'
        ? ['135/RPC', '445/SMB', '3389/RDP', '4444/TCP-Beacon']
        : ['445/SMB', '3389/RDP'];
    case 'iot':
      return ['554/RTSP', '8883/MQTT'];
    default:
      return ['443/QUIC', '5353/mDNS'];
  }
}

export function LANViewContainer({ enableExport = true, showStats = true }: LANViewContainerProps) {
  const { role } = useAuth();
  const { isConnected } = useWebSocketConnection();

  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [layoutMode, setLayoutMode] = useState<LANLayoutMode>('force');
  const [filterMode, setFilterMode] = useState<LANFilterMode>('all');
  const [nodeTypeFilter, setNodeTypeFilter] = useState<LANNodeTypeFilter>('all');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [resetCounter, setResetCounter] = useState<number>(0);

  const [graphSummary, setGraphSummary] = useState<LANGraphSummary>({
    devices: new Map(),
    connections: [],
    threatDevices: [],
  });

  const [inspectedDevice, setInspectedDevice] = useState<DeviceUpdate | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [stageWrapEl, setStageWrapEl] = useState<HTMLDivElement | null>(null);

  const handleGraphStatsChange = useCallback((summary: LANGraphSummary) => {
    setGraphSummary(summary);
  }, []);

  const handleDeviceSelect = useCallback((device: DeviceUpdate) => {
    setInspectedDevice(device);
    setDrawerOpen(true);
  }, []);

  const handleToggleFullscreen = () => {
    if (!stageWrapEl) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      stageWrapEl.requestFullscreen?.().catch(() => {});
    }
  };

  const onlineCount = useMemo(
    () => Array.from(graphSummary.devices.values()).filter((d) => d.status !== 'offline').length,
    [graphSummary.devices]
  );

  const totalPacketsPerSec = useMemo(
    () => Math.round(graphSummary.connections.reduce((acc, c) => acc + (c.packets || 0), 0)),
    [graphSummary.connections]
  );

  const devicePeers = useMemo(() => {
    if (!inspectedDevice) return [];
    return graphSummary.connections.filter(
      (c) => c.source_id === inspectedDevice.id || c.target_id === inspectedDevice.id
    );
  }, [inspectedDevice, graphSummary.connections]);

  const deviceAlerts = useMemo(() => {
    if (!inspectedDevice) return [];
    const matched = VIEWER_ALERTS.filter(
      (a) =>
        a.source.includes(inspectedDevice.ip) ||
        a.source.includes(inspectedDevice.name) ||
        a.target.includes(inspectedDevice.ip)
    );
    if (matched.length > 0) return matched;
    if (inspectedDevice.threat_level === 'critical' || inspectedDevice.threat_level === 'high') {
      return [
        {
          id: `ALT-${inspectedDevice.id.toUpperCase()}`,
          severity: inspectedDevice.threat_level,
          title: `Elevated anomalous outbound volume from ${inspectedDevice.name}`,
          timestamp: 'Active',
        },
      ];
    }
    return [];
  }, [inspectedDevice]);

  return (
    <div className="relative space-y-3">
      {/* 1. Above-the-Fold Synced Interactive KPI Strip */}
      {showStats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {/* Devices KPI */}
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`text-left rounded-lg border p-3.5 transition ${
              filterMode === 'all'
                ? 'border-cyan-500/50 bg-card'
                : 'border-border/70 bg-card/70 hover:border-cyan-500/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase text-muted-foreground">Devices</span>
              <Cpu className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-1 text-2xl font-semibold font-mono text-foreground">
              {graphSummary.devices.size}
            </p>
            <p className="mt-0.5 text-[11px] font-mono text-muted-foreground">
              <span className="text-emerald-400">{onlineCount} Online</span> ·{' '}
              {Math.max(0, graphSummary.devices.size - onlineCount)} Offline
            </p>
          </button>

          {/* Interactive Threats KPI (click to filter/spotlight threat nodes!) */}
          <button
            type="button"
            aria-pressed={filterMode === 'threats'}
            onClick={() => setFilterMode((m) => (m === 'threats' ? 'all' : 'threats'))}
            className={`text-left rounded-lg border p-3.5 transition ${
              filterMode === 'threats'
                ? 'border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/40'
                : 'border-border/70 bg-card/70 hover:border-rose-500/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase text-muted-foreground">Threats</span>
              <ShieldAlert className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-semibold font-mono text-rose-400">
                {graphSummary.threatDevices.length}
              </span>
              {filterMode === 'threats' ? (
                <Badge variant="destructive" className="text-[9px] uppercase">
                  Filtered
                </Badge>
              ) : (
                <span className="text-[10px] font-mono text-cyan-400">Click to isolate →</span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">High / Critical risk hosts</p>
          </button>

          {/* Traffic Events KPI */}
          <button
            type="button"
            aria-pressed={filterMode === 'active'}
            onClick={() => setFilterMode((m) => (m === 'active' ? 'all' : 'active'))}
            className={`text-left rounded-lg border p-3.5 transition ${
              filterMode === 'active'
                ? 'border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40'
                : 'border-border/70 bg-card/70 hover:border-cyan-500/50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase text-muted-foreground">Traffic Events</span>
              <Activity className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-1 text-2xl font-semibold font-mono text-cyan-300">
              {graphSummary.connections.length}
            </p>
            <p className="mt-0.5 text-[11px] font-mono text-muted-foreground">
              {totalPacketsPerSec.toLocaleString()} pkts/s across links
            </p>
          </button>

          {/* Connection Status KPI */}
          <div className="rounded-lg border border-border/70 bg-card/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase text-muted-foreground">Connection</span>
              <Radio className={`h-4 w-4 ${isConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
            </div>
            <p className={`mt-1 text-2xl font-semibold font-mono ${isConnected ? 'text-emerald-400' : 'text-amber-300'}`}>
              {isConnected ? 'Live Stream' : 'Simulated'}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {isConnected ? 'WebSocket telemetry active' : 'Enterprise LAN demo topology'}
            </p>
          </div>
        </div>
      )}

      {/* 2. Rich Visualization Controls Bar */}
      {enableExport && (
        <Card className="border-border/70">
          <CardContent className="p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Layout Switcher (Force, Hierarchical, Radial) */}
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Topology layout switcher">
                <span className="text-[11px] font-mono uppercase text-muted-foreground mr-1">Layout:</span>
                {(
                  [
                    { id: 'force', label: 'Force' },
                    { id: 'hierarchical', label: 'Hierarchical' },
                    { id: 'topdown', label: 'Radial' },
                  ] as const
                ).map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    size="sm"
                    variant={layoutMode === item.id ? 'default' : 'outline'}
                    aria-pressed={layoutMode === item.id}
                    onClick={() => setLayoutMode(item.id)}
                    className="h-7 px-2.5 text-xs"
                  >
                    {item.label}
                  </Button>
                ))}
              </div>

              {/* Status & Node Type Filters */}
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Node severity and type filters">
                {(
                  [
                    { id: 'all', label: 'All Status' },
                    { id: 'threats', label: 'Threats' },
                    { id: 'active', label: 'Active' },
                  ] as const
                ).map((f) => (
                  <Button
                    key={f.id}
                    type="button"
                    size="sm"
                    variant={filterMode === f.id ? 'default' : 'outline'}
                    aria-pressed={filterMode === f.id}
                    onClick={() => setFilterMode(f.id)}
                    className="h-7 px-2.5 text-xs"
                  >
                    {f.label}
                  </Button>
                ))}

                <select
                  aria-label="Filter by node role"
                  value={nodeTypeFilter}
                  onChange={(e) => setNodeTypeFilter(e.target.value as LANNodeTypeFilter)}
                  className="h-7 rounded-md border border-border bg-background px-2 text-xs text-foreground"
                >
                  <option value="all">All Types</option>
                  <option value="router">Routers</option>
                  <option value="server">Servers</option>
                  <option value="endpoint">Endpoints / IoT</option>
                </select>
              </div>

              {/* Labels, Camera Reset (R) & ExportPanel with Accessible Tooltips */}
              <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                <Button
                  type="button"
                  size="sm"
                  variant={showLabels ? 'secondary' : 'outline'}
                  aria-pressed={showLabels}
                  onClick={() => setShowLabels((v) => !v)}
                  className="h-8 px-2.5 text-xs gap-1.5"
                >
                  {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  Labels
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setResetCounter((c) => c + 1)}
                  title="Fit & reset camera (R)"
                  className="h-8 px-2.5 text-xs gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset (R)
                </Button>

                <ExportPanel
                  devices={graphSummary.devices}
                  traffic={graphSummary.connections}
                  threats={graphSummary.threatDevices}
                  canvasRef={canvasEl}
                  title="LAN-Topology"
                  onToggleFullscreen={handleToggleFullscreen}
                />
              </div>
            </div>

            {/* Color Legend & Interaction Hint Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-3">
                <span className="uppercase text-muted-foreground">Legend:</span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Healthy
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> Elevated
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> High Load
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Critical / Threat
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Offline
                </span>
              </div>
              <span className="text-muted-foreground hidden sm:inline">
                Hover node/edge to inspect · Click node for dossier
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. 3D Topology Canvas Stage */}
      <Card ref={setStageWrapEl} className="overflow-hidden border-border/70 bg-slate-950">
        <CardContent className="p-0">
          <div className="h-[560px] w-full">
            {isConnected !== undefined ? (
              <LANVisualization
                layoutMode={layoutMode}
                filterMode={filterMode}
                nodeTypeFilter={nodeTypeFilter}
                showLabels={showLabels}
                resetCounter={resetCounter}
                selectedDeviceId={inspectedDevice?.id || null}
                onDeviceSelect={handleDeviceSelect}
                onGraphStatsChange={handleGraphStatsChange}
                onCanvasReady={setCanvasEl}
              />
            ) : (
              <Skeleton className="h-full w-full" />
            )}
          </div>
        </CardContent>
      </Card>

      {/* 4. Slide-Over Node Inspector Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-[440px] overflow-y-auto">
          {!inspectedDevice ? (
            <div className="py-8 text-sm text-muted-foreground">Select a node on the 3D map to inspect.</div>
          ) : (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="uppercase font-mono text-[10px]">
                    {inspectedDevice.type}
                  </Badge>
                  <Badge
                    variant={
                      inspectedDevice.threat_level === 'critical' || inspectedDevice.threat_level === 'high'
                        ? 'destructive'
                        : 'secondary'
                    }
                    className="uppercase font-mono text-[10px]"
                  >
                    Risk: {inspectedDevice.threat_level}
                  </Badge>
                  <Badge variant="outline" className="uppercase font-mono text-[10px]">
                    {inspectedDevice.status}
                  </Badge>
                </div>
                <SheetTitle className="text-lg font-mono">{inspectedDevice.name}</SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  IP: {inspectedDevice.ip} · MAC: {inspectedDevice.mac}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-5 space-y-5 text-xs">
                {/* Quick Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild size="sm" className="gap-1.5 text-xs">
                    <Link href={`/device-inspector?ip=${encodeURIComponent(inspectedDevice.ip)}`}>
                      Open in Devices <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <RoleGuardButton
                    userRole={role || 'viewer'}
                    requiredRoles={['admin', 'analyst']}
                    label="Isolate Endpoint"
                  />
                </div>

                {/* Telemetry Attributes */}
                <div className="space-y-1.5">
                  <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Observed Telemetry
                  </h4>
                  <div className="rounded-md border border-border/60 bg-muted/20 divide-y divide-border/40">
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-muted-foreground">Inbound Rate</span>
                      <span className="font-mono">{Math.round(inspectedDevice.traffic_in)} Mbps</span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-muted-foreground">Outbound Rate</span>
                      <span className="font-mono">{Math.round(inspectedDevice.traffic_out)} Mbps</span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-muted-foreground">Active Peer Links</span>
                      <span className="font-mono">{devicePeers.length}</span>
                    </div>
                  </div>
                </div>

                {/* Open Ports */}
                <div className="space-y-1.5">
                  <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Observed Open Services / Ports
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {getOpenPortsForDevice(inspectedDevice).map((port) => (
                      <Badge key={port} variant="outline" className="font-mono text-[11px]">
                        {port}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Connected Edges */}
                {devicePeers.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Active Connections
                    </h4>
                    <div className="rounded-md border border-border/60 divide-y divide-border/40">
                      {devicePeers.map((c, i) => {
                        const peerId = c.source_id === inspectedDevice.id ? c.target_id : c.source_id;
                        const peer = graphSummary.devices.get(peerId);
                        const dir = c.source_id === inspectedDevice.id ? '→' : '←';
                        return (
                          <div key={i} className="flex items-center justify-between px-3 py-2 font-mono text-[11px]">
                            <span>
                              {dir} {peer?.name || peerId} ({c.protocol})
                            </span>
                            <span className="text-cyan-300">{Math.round(c.bandwidth)} Mbps</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Active Alerts */}
                <div className="space-y-1.5">
                  <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Associated Alerts ({deviceAlerts.length})
                  </h4>
                  {deviceAlerts.length === 0 ? (
                    <div className="rounded-md border border-border/50 bg-muted/10 p-3 text-muted-foreground">
                      No active security alerts tied to this endpoint.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {deviceAlerts.map((a) => (
                        <div key={a.id} className="rounded-md border border-rose-500/40 bg-rose-500/10 p-2.5 space-y-1">
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span className="text-rose-300 uppercase">{a.severity} · {a.id}</span>
                            <span className="text-muted-foreground">{a.timestamp}</span>
                          </div>
                          <p className="text-foreground font-medium">{a.title}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
