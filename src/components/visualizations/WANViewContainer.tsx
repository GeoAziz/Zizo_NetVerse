'use client';

import React, { useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ExportPanel } from './ExportPanel';
import { useWebSocketConnection } from '@/hooks/useVisualization';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Globe,
  Loader2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  RotateCw,
  Route,
  ShieldAlert,
} from 'lucide-react';
import { getTraceForVisualization, convertTracerouteToVisualization, getHopColor } from '@/lib/hopTracingApi';
import type { HopVisualization } from '@/lib/hopTracingTypes';
import type {
  WANFlowRecord,
  WANLayerVisibility,
  WANPopNode,
  WANStatsSummary,
} from './WANVisualization';

const WANVisualization = dynamic(() => import('./WANVisualization'), { ssr: false });

interface WANViewContainerProps {
  enableExport?: boolean;
  showStats?: boolean;
}

interface EnrichedTraceRecord {
  viz: HopVisualization;
  destinationLabel: string;
  hopMeta: Array<{
    hopNumber: number;
    ip: string;
    hostname: string;
    asn: string;
    location: string;
    rttMs: number;
    lossPct: number;
  }>;
}

const TRACE_PRESETS = [
  { label: '8.8.8.8', value: '8.8.8.8' },
  { label: '1.1.1.1', value: '1.1.1.1' },
  { label: 'NBO -> FRA', value: 'NBO -> FRA' },
] as const;

function buildSimulatedTrace(destinationRaw: string): EnrichedTraceRecord {
  const dest = destinationRaw.trim() || '8.8.8.8';
  const upper = dest.toUpperCase();

  let waypoints: Array<{
    ip: string;
    hostname: string;
    asn: string;
    location: string;
    lat: number;
    lon: number;
    rtt: number;
    loss: number;
  }>;

  if (upper.includes('1.1.1.1')) {
    waypoints = [
      { ip: '197.248.12.1', hostname: 'gw-nbo-core1.znv.net', asn: 'AS36914', location: 'Nairobi, KE', lat: -1.2921, lon: 36.8219, rtt: 1.4, loss: 0 },
      { ip: '41.206.132.9', hostname: 'te0-2-0.mba-subsea.seacom.net', asn: 'AS37100', location: 'Mombasa, KE', lat: -4.0435, lon: 39.6682, rtt: 8.6, loss: 0 },
      { ip: '196.223.14.2', hostname: 'core-jnb-ix1.teraco.za', asn: 'AS37100', location: 'Johannesburg, ZA', lat: -26.2041, lon: 28.0473, rtt: 49.2, loss: 0 },
      { ip: '195.66.224.21', hostname: 'linx-lon1.cloudflare.com', asn: 'AS13335', location: 'London, GB', lat: 51.5074, lon: -0.1278, rtt: 152.4, loss: 0 },
      { ip: '1.1.1.1', hostname: 'one.one.one.one', asn: 'AS13335', location: 'London Anycast, GB', lat: 51.52, lon: -0.1, rtt: 154.1, loss: 0 },
    ];
  } else if (upper.includes('NBO') || upper.includes('FRA')) {
    waypoints = [
      { ip: '197.248.12.1', hostname: 'gw-nbo-core1.znv.net', asn: 'AS36914', location: 'Nairobi, KE', lat: -1.2921, lon: 36.8219, rtt: 1.1, loss: 0 },
      { ip: '196.29.185.14', hostname: 'eassy-jib-cls1.djtelecom.dj', asn: 'AS30990', location: 'Djibouti, DJ', lat: 11.5721, lon: 43.1456, rtt: 26.8, loss: 0 },
      { ip: '195.14.62.88', hostname: 'mrs-ix2.jaguar-network.com', asn: 'AS30781', location: 'Marseille, FR', lat: 43.2965, lon: 5.3698, rtt: 94.5, loss: 0 },
      { ip: '80.81.192.44', hostname: 'decix-fra1.backbone.eu', asn: 'AS6695', location: 'Frankfurt, DE', lat: 50.1109, lon: 8.6821, rtt: 116.2, loss: 0 },
    ];
  } else {
    // Default (8.8.8.8 or custom IP/domain)
    waypoints = [
      { ip: '197.248.12.1', hostname: 'gw-nbo-core1.znv.net', asn: 'AS36914', location: 'Nairobi, KE', lat: -1.2921, lon: 36.8219, rtt: 1.3, loss: 0 },
      { ip: '154.54.112.5', hostname: 'suez-cls.cogentco.com', asn: 'AS174', location: 'Cairo / Suez, EG', lat: 30.0444, lon: 31.2357, rtt: 54.0, loss: 0 },
      { ip: '80.81.192.44', hostname: 'decix-fra.google-peer.net', asn: 'AS15169', location: 'Frankfurt, DE', lat: 50.1109, lon: 8.6821, rtt: 114.6, loss: 0 },
      { ip: '108.170.250.1', hostname: 'iad-core2.1e100.net', asn: 'AS15169', location: 'Ashburn, US', lat: 39.0438, lon: -77.4874, rtt: 196.4, loss: 0.4 },
      { ip: /^\d+\.\d+\.\d+\.\d+$/.test(dest) ? dest : '8.8.8.8', hostname: dest === '8.8.8.8' ? 'dns.google' : dest, asn: 'AS15169', location: 'Ashburn Anycast, US', lat: 39.05, lon: -77.45, rtt: 198.1, loss: 0 },
    ];
  }

  const hops = waypoints.map((w, idx) => ({
    hopNumber: idx + 1,
    ip: w.ip,
    hostname: w.hostname,
    latitude: w.lat,
    longitude: w.lon,
    rtts: [w.rtt],
    packetLoss: w.loss,
    color: getHopColor(w.rtt, w.loss),
  }));

  const first = waypoints[0];
  const last = waypoints[waypoints.length - 1];
  const avgRTT = Number((waypoints.reduce((s, w) => s + w.rtt, 0) / waypoints.length).toFixed(1));
  const avgLoss = Number((waypoints.reduce((s, w) => s + w.loss, 0) / waypoints.length).toFixed(2));

  const viz: HopVisualization = {
    id: `trace-${Date.now()}`,
    sourceLat: first.lat,
    sourceLon: first.lon,
    destLat: last.lat,
    destLon: last.lon,
    hops,
    metrics: {
      totalHops: hops.length,
      avgRTT,
      packetLoss: avgLoss,
      startTime: new Date(),
      endTime: new Date(),
    },
    status: 'complete',
  };

  return {
    viz,
    destinationLabel: dest,
    hopMeta: waypoints.map((w, idx) => ({
      hopNumber: idx + 1,
      ip: w.ip,
      hostname: w.hostname,
      asn: w.asn,
      location: w.location,
      rttMs: w.rtt,
      lossPct: w.loss,
    })),
  };
}

type DrawerTarget =
  | { kind: 'flow'; flow: WANFlowRecord }
  | { kind: 'pop'; pop: WANPopNode }
  | { kind: 'trace'; trace: EnrichedTraceRecord }
  | null;

export function WANViewContainer({ enableExport = true, showStats = true }: WANViewContainerProps) {
  const { isConnected } = useWebSocketConnection();

  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [stageWrapEl, setStageWrapEl] = useState<HTMLDivElement | null>(null);

  const [wanSummary, setWanSummary] = useState<WANStatsSummary>({
    flows: [],
    pops: [],
    activeTrafficCount: 0,
    threatCount: 0,
  });

  // Controls state
  const [viewMode, setViewMode] = useState<'globe' | '2d'>('globe');
  const [cameraPreset, setCameraPreset] = useState<'global' | 'emea' | 'ea' | 'apac'>('global');
  const [layerVisibility, setLayerVisibility] = useState<WANLayerVisibility>({
    healthy: true,
    high_latency: true,
    threat: true,
  });
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [resetCounter, setResetCounter] = useState<number>(0);

  // Traceroute state
  const [traceTarget, setTraceTarget] = useState<string>('');
  const [isTracing, setIsTracing] = useState<boolean>(false);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [traceSuccess, setTraceSuccess] = useState<boolean>(false);
  const [traces, setTraces] = useState<EnrichedTraceRecord[]>([]);

  // Unified Inspector Drawer state
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const hopVisualizations = useMemo(() => traces.map((t) => t.viz), [traces]);

  const handleWanStatsChange = useCallback((summary: WANStatsSummary) => {
    setWanSummary(summary);
  }, []);

  const handleToggleFullscreen = () => {
    if (!stageWrapEl) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      stageWrapEl.requestFullscreen?.().catch(() => {});
    }
  };

  const toggleLayer = (key: keyof WANLayerVisibility) => {
    setLayerVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const runTraceForDestination = async (rawTarget: string) => {
    const dest = rawTarget.trim();
    if (!dest) {
      setTraceError('Enter a destination IP, hostname, or select a preset chip.');
      return;
    }

    setIsTracing(true);
    setTraceError(null);
    setTraceSuccess(false);

    try {
      let record: EnrichedTraceRecord;

      if (isConnected && !dest.includes('->')) {
        try {
          const traceData = await getTraceForVisualization(dest);
          const viz = convertTracerouteToVisualization(traceData);
          record = {
            viz,
            destinationLabel: dest,
            hopMeta: viz.hops.map((h) => ({
              hopNumber: h.hopNumber,
              ip: h.ip || '*',
              hostname: h.hostname || 'router-hop',
              asn: 'AS-TRANSIT',
              location: `${h.latitude.toFixed(1)}°, ${h.longitude.toFixed(1)}°`,
              rttMs: h.rtts[0] ? Number(h.rtts[0].toFixed(1)) : 0,
              lossPct: h.packetLoss,
            })),
          };
        } catch {
          record = buildSimulatedTrace(dest);
        }
      } else {
        record = buildSimulatedTrace(dest);
      }

      setTraces((prev) => [...prev, record]);
      setTraceSuccess(true);
      if (dest.toUpperCase().includes('FRA') || dest.toUpperCase().includes('NBO')) {
        setCameraPreset('emea');
      }
      setDrawerTarget({ kind: 'trace', trace: record });
      setDrawerOpen(true);

      setTimeout(() => setTraceSuccess(false), 3500);
    } catch (err: any) {
      setTraceError(err?.message || 'Failed to trace route.');
    } finally {
      setIsTracing(false);
    }
  };

  const threatFlows = useMemo(
    () => wanSummary.flows.filter((f) => f.severity === 'threat'),
    [wanSummary.flows]
  );

  const popConnectedFlows = useMemo(() => {
    if (drawerTarget?.kind !== 'pop') return [];
    const { city } = drawerTarget.pop;
    return wanSummary.flows.filter((f) => f.source_city === city || f.dest_city === city);
  }, [drawerTarget, wanSummary.flows]);

  return (
    <div className="relative space-y-3">
      {/* 1. Compact Top Controls & Interactive Traceroute Bar */}
      {enableExport && (
        <Card className="border-border/70">
          <CardContent className="p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Traceroute Input + Quick-Test Preset Chips */}
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
                <span className="text-xs font-semibold flex items-center gap-1.5 shrink-0">
                  <Route className="h-4 w-4 text-cyan-400" />
                  Trace Route:
                </span>
                <Input
                  placeholder="Enter IP or host (e.g. 8.8.8.8)"
                  aria-label="Trace route destination IP or hostname"
                  value={traceTarget}
                  onChange={(e) => setTraceTarget(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') runTraceForDestination(traceTarget);
                  }}
                  disabled={isTracing}
                  className="h-8 max-w-xs text-xs font-mono"
                />
                <Button
                  type="button"
                  onClick={() => runTraceForDestination(traceTarget)}
                  disabled={isTracing || !traceTarget.trim()}
                  size="sm"
                  className="h-8 px-3 text-xs"
                >
                  {isTracing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      Tracing…
                    </>
                  ) : (
                    'Trace'
                  )}
                </Button>

                {/* Preset Quick-Test Chips */}
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Traceroute quick presets">
                  {TRACE_PRESETS.map((chip) => (
                    <button
                      key={chip.value}
                      type="button"
                      disabled={isTracing}
                      onClick={() => {
                        setTraceTarget(chip.value);
                        runTraceForDestination(chip.value);
                      }}
                      className="rounded-full border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-0.5 font-mono text-[11px] text-cyan-300 transition"
                    >
                      {chip.label}
                    </button>
                  ))}
                  {traces.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTraces([])}
                      className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground transition"
                    >
                      Clear ({traces.length})
                    </button>
                  )}
                </div>
              </div>

              {/* Right Toolbar: Export + Tooltipped Snapshot, Record, Fullscreen & Guide */}
              <div className="flex items-center gap-2 ml-auto">
                <ExportPanel
                  traffic={wanSummary.flows}
                  threats={threatFlows}
                  canvasRef={canvasEl}
                  title="WAN-View"
                  onToggleFullscreen={handleToggleFullscreen}
                />
              </div>
            </div>

            {traceError && (
              <div className="flex items-center gap-2 text-xs text-rose-400">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>{traceError}</span>
              </div>
            )}

            {traceSuccess && (
              <div className="flex items-center gap-2 text-xs text-emerald-400">
                <CheckCircle className="h-3.5 w-3.5" />
                <span>Sequential hop path plotted on 3D globe and opened in Hop Inspector.</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 2. 3D Globe Workstation Stage + Layer/Playback Bar + Bottom-Docked Telemetry HUD */}
      <Card ref={setStageWrapEl} className="overflow-hidden border-border/70 bg-[#050911]">
        <CardContent className="p-0 relative">
          {/* Top Globe Toolbar: Region Presets + Traffic Layer Filter Legend + Live/Paused + Auto-Rotate */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
            {/* View Mode + Region Camera Presets */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Globe view mode and region presets">
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'globe' ? 'default' : 'outline'}
                aria-pressed={viewMode === 'globe'}
                onClick={() => setViewMode('globe')}
                className="h-7 px-2 text-[11px] font-mono"
              >
                3D Globe
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === '2d' ? 'default' : 'outline'}
                aria-pressed={viewMode === '2d'}
                onClick={() => setViewMode('2d')}
                className="h-7 px-2 text-[11px] font-mono mr-1.5"
              >
                2D Map
              </Button>
              {(['global', 'emea', 'ea', 'apac'] as const).map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="sm"
                  variant={cameraPreset === preset ? 'default' : 'outline'}
                  aria-pressed={cameraPreset === preset}
                  onClick={() => setCameraPreset(preset)}
                  className="h-7 px-2.5 text-[11px] uppercase font-mono"
                >
                  {preset === 'ea' ? 'E.Africa' : preset}
                </Button>
              ))}
            </div>

            {/* Traffic Layer Toggles + Inline Color Legend */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Traffic severity layer filters">
              <span className="text-[10px] font-mono uppercase text-muted-foreground mr-0.5">Layers:</span>
              <button
                type="button"
                aria-pressed={layerVisibility.healthy}
                onClick={() => toggleLayer('healthy')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                  layerVisibility.healthy
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-900/40 text-slate-500'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-[#22d3ee]" />
                Healthy
              </button>

              <button
                type="button"
                aria-pressed={layerVisibility.high_latency}
                onClick={() => toggleLayer('high_latency')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                  layerVisibility.high_latency
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 bg-slate-900/40 text-slate-500'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                High Latency
              </button>

              <button
                type="button"
                aria-pressed={layerVisibility.threat}
                onClick={() => toggleLayer('threat')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                  layerVisibility.threat
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                    : 'border-slate-800 bg-slate-900/40 text-slate-500'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                Threats
              </button>
            </div>

            {/* Live / Paused + Auto-Rotate + Reset + Keyboard Hint */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={isPaused ? 'secondary' : 'outline'}
                aria-pressed={isPaused}
                onClick={() => setIsPaused((p) => !p)}
                className="h-7 px-2 text-[11px] font-mono gap-1"
              >
                {isPaused ? <Play className="h-3 w-3 text-emerald-400" /> : <Pause className="h-3 w-3 text-amber-300" />}
                {isPaused ? 'Paused' : 'Live'}
              </Button>

              <Button
                type="button"
                size="sm"
                variant={autoRotate ? 'secondary' : 'outline'}
                aria-pressed={autoRotate}
                onClick={() => setAutoRotate((r) => !r)}
                className="h-7 px-2 text-[11px] font-mono gap-1"
              >
                <RotateCw className="h-3 w-3" />
                Orbit
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setCameraPreset('global');
                  setResetCounter((c) => c + 1);
                }}
                title="Reset globe camera (R)"
                className="h-7 px-2 text-[11px] font-mono gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </Button>

              <span className="hidden xl:inline text-[10px] font-mono text-slate-400 ml-1">
                Arrows: orbit · +/-: zoom · R: reset
              </span>
            </div>
          </div>

          {/* 3D Globe Canvas */}
          <div className="h-[600px] w-full relative">
            {isConnected !== undefined ? (
              <WANVisualization
                hopVisualizations={hopVisualizations}
                viewMode={viewMode}
                cameraPreset={cameraPreset}
                layerVisibility={layerVisibility}
                isPaused={isPaused}
                autoRotate={autoRotate}
                resetCounter={resetCounter}
                selectedFlowId={drawerTarget?.kind === 'flow' ? drawerTarget.flow.id : null}
                selectedPopId={drawerTarget?.kind === 'pop' ? drawerTarget.pop.id : null}
                onResetCamera={() => {
                  setCameraPreset('global');
                  setResetCounter((c) => c + 1);
                }}
                onTrafficSelect={(flow) => {
                  setDrawerTarget({ kind: 'flow', flow });
                  setDrawerOpen(true);
                }}
                onPopSelect={(pop) => {
                  setDrawerTarget({ kind: 'pop', pop });
                  setDrawerOpen(true);
                }}
                onWanStatsChange={handleWanStatsChange}
                onCanvasReady={setCanvasEl}
              />
            ) : (
              <Skeleton className="h-full w-full" />
            )}

            {/* Bottom-Docked Translucent WAN Telemetry HUD Strip */}
            {showStats && (
              <div
                aria-label="WAN live telemetry HUD"
                className="absolute bottom-3 left-3 right-3 z-20 rounded-lg border border-cyan-500/25 bg-slate-950/78 backdrop-blur-md px-4 py-2.5 shadow-xl"
              >
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4 text-xs">
                  {/* Active Traffic */}
                  <button
                    type="button"
                    onClick={() => setLayerVisibility({ healthy: true, high_latency: true, threat: true })}
                    className="text-left group flex items-center justify-between border-r border-slate-800/80 pr-3"
                  >
                    <div>
                      <p className="text-[10px] font-mono uppercase text-slate-400">Active Traffic</p>
                      <p className="text-lg font-semibold font-mono text-cyan-300">
                        {wanSummary.activeTrafficCount} <span className="text-[11px] text-slate-400">flows</span>
                      </p>
                    </div>
                    <Activity className="h-4 w-4 text-cyan-400/80" />
                  </button>

                  {/* Active Threats */}
                  <button
                    type="button"
                    onClick={() =>
                      setLayerVisibility((prev) =>
                        prev.threat && !prev.healthy && !prev.high_latency
                          ? { healthy: true, high_latency: true, threat: true }
                          : { healthy: false, high_latency: false, threat: true }
                      )
                    }
                    className="text-left group flex items-center justify-between md:border-r border-slate-800/80 pr-3"
                  >
                    <div>
                      <p className="text-[10px] font-mono uppercase text-slate-400">Active Threats</p>
                      <p className="text-lg font-semibold font-mono text-rose-400">
                        {wanSummary.threatCount}{' '}
                        <span className="text-[10px] text-cyan-400 group-hover:underline">isolate →</span>
                      </p>
                    </div>
                    <ShieldAlert className="h-4 w-4 text-rose-400/90" />
                  </button>

                  {/* Hop Traces */}
                  <button
                    type="button"
                    onClick={() => {
                      if (traces.length > 0) {
                        setDrawerTarget({ kind: 'trace', trace: traces[traces.length - 1] });
                        setDrawerOpen(true);
                      } else {
                        setTraceTarget('8.8.8.8');
                        runTraceForDestination('8.8.8.8');
                      }
                    }}
                    className="text-left group flex items-center justify-between border-r border-slate-800/80 pr-3"
                  >
                    <div>
                      <p className="text-[10px] font-mono uppercase text-slate-400">Hop Traces</p>
                      <p className="text-lg font-semibold font-mono text-slate-100">
                        {traces.length}{' '}
                        <span className="text-[10px] text-cyan-400 group-hover:underline">
                          {traces.length > 0 ? 'inspect →' : 'run 8.8.8.8 →'}
                        </span>
                      </p>
                    </div>
                    <Globe className="h-4 w-4 text-sky-400/80" />
                  </button>

                  {/* Connection Status */}
                  <div className="flex items-center justify-between pl-1">
                    <div>
                      <p className="text-[10px] font-mono uppercase text-slate-400">Connection</p>
                      <p className={`text-lg font-semibold font-mono ${isConnected ? 'text-emerald-400' : 'text-amber-300'}`}>
                        {isConnected ? 'Online' : 'Simulated'}
                      </p>
                    </div>
                    <Radio className={`h-4 w-4 ${isConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 3. Slide-Over Inspector Drawer (WAN Flow Arc, POP Hotspot, or Hop-by-Hop Traceroute) */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-[460px] overflow-y-auto">
          {!drawerTarget ? (
            <div className="py-8 text-sm text-muted-foreground">
              Click any traffic arc, POP ring, or run a traceroute to inspect telemetry.
            </div>
          ) : drawerTarget.kind === 'flow' ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={drawerTarget.flow.severity === 'threat' ? 'destructive' : 'outline'}
                    className="uppercase font-mono text-[10px]"
                  >
                    {drawerTarget.flow.severity.replace('_', ' ')}
                  </Badge>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {drawerTarget.flow.protocol}
                  </Badge>
                </div>
                <SheetTitle className="text-lg font-mono">
                  {drawerTarget.flow.source_city} → {drawerTarget.flow.dest_city}
                </SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  {drawerTarget.flow.source_ip} → {drawerTarget.flow.dest_ip}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-5 space-y-4 text-xs">
                <div className="rounded-md border border-border/60 bg-muted/20 divide-y divide-border/40">
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-muted-foreground">Source ASN</span>
                    <span className="font-mono">{drawerTarget.flow.source_asn}</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-muted-foreground">Destination ASN</span>
                    <span className="font-mono">{drawerTarget.flow.dest_asn}</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-muted-foreground">Throughput Rate</span>
                    <span className="font-mono text-cyan-300">{drawerTarget.flow.mbps} Mbps</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-muted-foreground">Round-Trip Latency</span>
                    <span className="font-mono text-amber-300">{drawerTarget.flow.latency_ms} ms</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-muted-foreground">Heuristic Threat Score</span>
                    <span className="font-mono">
                      {Math.round(drawerTarget.flow.threat_score * 100)} / 100
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setTraceTarget(drawerTarget.flow.dest_ip);
                    runTraceForDestination(drawerTarget.flow.dest_ip);
                  }}
                  className="w-full gap-2 text-xs"
                >
                  <Route className="h-3.5 w-3.5" />
                  Run Hop-by-Hop Traceroute to {drawerTarget.flow.dest_ip}
                </Button>
              </div>
            </>
          ) : drawerTarget.kind === 'pop' ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={drawerTarget.pop.isThreatHotspot ? 'destructive' : 'outline'}
                    className="uppercase font-mono text-[10px]"
                  >
                    {drawerTarget.pop.isThreatHotspot ? 'Threat Hotspot' : 'WAN POP / IXP'}
                  </Badge>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {drawerTarget.pop.asn}
                  </Badge>
                </div>
                <SheetTitle className="text-lg font-mono">{drawerTarget.pop.city}</SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  Country: {drawerTarget.pop.country} · Coords: {drawerTarget.pop.lat.toFixed(2)}°, {drawerTarget.pop.lon.toFixed(2)}°
                </SheetDescription>
              </SheetHeader>

              <div className="mt-5 space-y-4 text-xs">
                <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Active Flows Through This POP ({popConnectedFlows.length})
                </h4>
                <div className="space-y-2">
                  {popConnectedFlows.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setDrawerTarget({ kind: 'flow', flow: f })}
                      className="w-full text-left rounded-md border border-border/60 bg-muted/15 hover:border-cyan-500/50 p-2.5 transition"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-foreground">
                          {f.source_city} → {f.dest_city}
                        </span>
                        <span className="text-cyan-300">{f.mbps} Mbps</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        {f.protocol} · RTT {f.latency_ms} ms · {f.severity.replace('_', ' ').toUpperCase()}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="uppercase font-mono text-[10px] border-cyan-500/40 text-cyan-300">
                    Hop-by-Hop Trace
                  </Badge>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {drawerTarget.trace.viz.metrics.totalHops} Hops · Avg {drawerTarget.trace.viz.metrics.avgRTT} ms
                  </Badge>
                </div>
                <SheetTitle className="text-lg font-mono">
                  Target: {drawerTarget.trace.destinationLabel}
                </SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  Avg Packet Loss: {drawerTarget.trace.viz.metrics.packetLoss}% · Plotted on 3D Globe
                </SheetDescription>
              </SheetHeader>

              <div className="mt-5 space-y-2 text-xs">
                <div className="rounded-md border border-border/70 overflow-hidden">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead className="border-b border-border bg-muted/40 text-[10px] uppercase text-muted-foreground">
                      <tr>
                        <th className="px-2.5 py-2">#</th>
                        <th className="px-2.5 py-2">Hop / ASN</th>
                        <th className="px-2.5 py-2 text-right">RTT</th>
                        <th className="px-2.5 py-2 text-right">Loss</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {drawerTarget.trace.hopMeta.map((h) => (
                        <tr key={h.hopNumber} className="hover:bg-muted/20">
                          <td className="px-2.5 py-2 text-cyan-300">{h.hopNumber}</td>
                          <td className="px-2.5 py-2">
                            <div className="text-foreground font-medium truncate max-w-[200px]">
                              {h.hostname}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {h.ip} · {h.asn} · {h.location}
                            </div>
                          </td>
                          <td className="px-2.5 py-2 text-right text-amber-300 whitespace-nowrap">
                            {h.rttMs} ms
                          </td>
                          <td className="px-2.5 py-2 text-right whitespace-nowrap">
                            {h.lossPct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
