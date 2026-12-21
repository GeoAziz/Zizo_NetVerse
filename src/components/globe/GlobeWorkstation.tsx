'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { GlobeWorkstationProvider, useGlobeWorkstation } from './GlobeWorkstationProvider';
import { CommandBar, LiveConnectionState } from './CommandBar';
import { useWebSocketConnection } from '@/hooks/useVisualization';
import { adaptDeviceObservation, adaptNetworkLogObservation, adaptThreatEvent, GlobeObservation } from '@/lib/globeObservations';
import { fetchDiscoveredDevices } from '@/lib/deviceApi';
import { fetchNetworkLogs } from '@/lib/logsApi';
import { cancelTrace, fetchTrace, PersistedTrace, startTrace } from '@/lib/hopTracingApi';
import { ThreatEvent } from '@/lib/websocketClient';
import { GlobeSurfaceHandle, RouteHop, ViewProjection } from './GlobeSurface';

const GlobeSurface = dynamic(
  () => import('./GlobeSurface').then((m) => m.GlobeSurface),
  { ssr: false }
);

const MAX_OBSERVATIONS = 200;
const MAX_HISTORY_HOURS = 24;
const HISTORY_LIMIT = 200;

type DiscoveryState = 'loading' | 'available' | 'empty' | 'unavailable';
type TimelineMode = 'live' | 'historical';

function routeHopsFor(trace: PersistedTrace | null): RouteHop[] {
  if (!trace) return [];
  return trace.hops.map((hop) => ({
    id: `${trace.trace_id}:${hop.hop_number}`,
    hopNumber: hop.hop_number,
    ip: hop.ip,
    hostname: hop.hostname,
    latitude: hop.enrichment?.lat ?? null,
    longitude: hop.enrichment?.lon ?? null,
    rttsMs: hop.rtts_ms,
    packetLoss: hop.probe_timeout_pct,
    status: hop.probe_status,
    confidence: hop.measurement_confidence,
    geoRepresentation: hop.geo_representation,
  }));
}

function formatTime(value: string | null): string {
  if (!value) return 'Unknown time';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString();
}

function WorkstationInner() {
  const { mode, selectedId, setSelectedId, severityFilter, setSeverityFilter, panels } = useGlobeWorkstation();
  const { subscribe, isConnected, isConnecting, connectionError } = useWebSocketConnection();
  const [liveObservations, setLiveObservations] = useState<GlobeObservation[]>([]);
  const [snapshotMode, setSnapshotMode] = useState(false);
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [discoveryState, setDiscoveryState] = useState<DiscoveryState>('loading');
  const [discoveryObservations, setDiscoveryObservations] = useState<GlobeObservation[]>([]);
  const [historyObservations, setHistoryObservations] = useState<GlobeObservation[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyHours, setHistoryHours] = useState(6);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [timelineMode, setTimelineMode] = useState<TimelineMode>('live');
  const [lastLiveObservedAt, setLastLiveObservedAt] = useState<number | null>(null);
  const [clock, setClock] = useState(Date.now());
  const [pendingCount, setPendingCount] = useState(0);
  const [viewProjection, setViewProjection] = useState<ViewProjection>('globe');
  const [destination, setDestination] = useState('');
  const [trace, setTrace] = useState<PersistedTrace | null>(null);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [traceStarting, setTraceStarting] = useState(false);
  const [selectedHopId, setSelectedHopId] = useState<string | null>(null);
  const [traceUpdating, setTraceUpdating] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<GlobeSurfaceHandle>(null);
  const bufferedObservations = useRef<GlobeObservation[]>([]);
  const historyControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchDiscoveredDevices(controller.signal)
      .then((response) => {
        const adapted = response.devices.map(adaptDeviceObservation);
        setDiscoveryObservations(adapted);
        setDiscoveryState(response.availability === 'unavailable'
          ? 'unavailable'
          : adapted.length > 0 ? 'available' : 'empty');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setDiscoveryState('unavailable');
        setDiscoveryObservations([]);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribe?.('threat_event', (message) => {
      const observation = adaptThreatEvent(message.data as ThreatEvent, message.timestamp);
      if (!observation) return;
      setLastLiveObservedAt(Date.now());
      if (snapshotMode) {
        bufferedObservations.current = [observation, ...bufferedObservations.current].slice(0, MAX_OBSERVATIONS);
        setPendingCount((count) => count + 1);
        return;
      }
      setLiveObservations((current) => [observation, ...current].slice(0, MAX_OBSERVATIONS));
    });
    return () => unsubscribe?.();
  }, [subscribe, snapshotMode]);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => () => historyControllerRef.current?.abort(), []);

  const connectionState: LiveConnectionState = isConnecting
    ? 'loading'
    : isConnected ? 'connected' : 'disconnected';
  const isStale = isConnected && lastLiveObservedAt !== null && clock - lastLiveObservedAt > 60000;
  const traceRunning = trace?.status === 'queued' || trace?.status === 'running';
  const routeHops = useMemo(() => routeHopsFor(trace), [trace]);
  const observations = useMemo(
    () => timelineMode === 'historical'
      ? historyObservations
      : [...liveObservations, ...discoveryObservations],
    [timelineMode, historyObservations, liveObservations, discoveryObservations]
  );
  const filteredObservations = observations.filter(
    (item) => item.kind !== 'threat' || severityFilter === 'all' || item.severity === severityFilter
  );
  const selectedObservation = observations.find((item) => item.id === selectedId) ?? null;
  const selectedHop = routeHops.find((hop) => hop.id === selectedHopId) ?? null;

  const captureSnapshot = useCallback(() => {
    setSnapshotMode((current) => {
      if (!current) {
        bufferedObservations.current = [];
        setSnapshotAt(new Date().toISOString());
        setPendingCount(0);
        return true;
      }
      setLiveObservations((currentObservations) =>
        [...bufferedObservations.current, ...currentObservations]
          .slice(0, MAX_OBSERVATIONS)
      );
      bufferedObservations.current = [];
      setSnapshotAt(null);
      setPendingCount(0);
      return false;
    });
  }, []);

  const loadHistory = useCallback(async () => {
    historyControllerRef.current?.abort();
    const controller = new AbortController();
    historyControllerRef.current = controller;
    setHistoryLoading(true);
    setHistoryError(null);
    const end = new Date();
    const start = new Date(end.getTime() - Math.min(historyHours, MAX_HISTORY_HOURS) * 60 * 60 * 1000);
    try {
      const result = await fetchNetworkLogs({
        limit: HISTORY_LIMIT,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        signal: controller.signal,
      });
      setHistoryObservations(result.logs.map(adaptNetworkLogObservation));
      setTimelineMode('historical');
    } catch (error) {
      if (!controller.signal.aborted) {
        setHistoryObservations([]);
        setHistoryError(error instanceof Error ? error.message : 'Historical query unavailable.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setHistoryLoading(false);
        historyControllerRef.current = null;
      }
    }
  }, [historyHours]);

  const runTrace = useCallback(async () => {
    const target = destination.trim();
    if (!target || target.length > 253) {
      setTraceError('Enter a destination (maximum 253 characters).');
      return;
    }
    setTraceError(null);
    setTraceStarting(true);
    setTrace(null);
    setSelectedHopId(null);
    try {
      const started = await startTrace(target);
      setTrace({
        schema_version: started.schema_version,
        trace_id: started.trace_id,
        destination: target,
        resolved_ip: started.resolved_ip,
        protocol: 'icmp',
        status: started.status,
        requested_by: '',
        created_at: new Date().toISOString(),
        hops: [],
      });
    } catch (error) {
      setTraceError(error instanceof Error ? error.message : 'Route trace failed.');
    } finally {
      setTraceStarting(false);
    }
  }, [destination]);

  useEffect(() => {
    if (!trace || !traceRunning) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const controller = new AbortController();
    const poll = async () => {
      setTraceUpdating(true);
      try {
        const latest = await fetchTrace(trace.trace_id, controller.signal);
        if (!active) return;
        setTrace(latest);
        if (latest.status === 'failed') {
          setTraceError('The route trace failed. Inspect available hop evidence below.');
        }
        if (latest.status === 'queued' || latest.status === 'running') {
          timer = setTimeout(poll, 1500);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setTraceError(error instanceof Error ? error.message : 'Unable to retrieve route trace.');
          setTrace((current) => current ? { ...current, status: 'failed' } : current);
        }
      } finally {
        if (active) setTraceUpdating(false);
      }
    };
    timer = setTimeout(poll, 0);
    return () => {
      active = false;
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [trace?.trace_id, traceRunning]);

  const stopTrace = useCallback(async () => {
    if (!trace || !traceRunning) return;
    try {
      await cancelTrace(trace.trace_id);
      setTrace((current) => current ? { ...current, status: 'cancelled' } : current);
    } catch (error) {
      setTraceError(error instanceof Error ? error.message : 'Unable to cancel route trace.');
    }
  }, [trace, traceRunning]);

  const jumpToTop = () => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setPendingCount(0);
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#050911] text-slate-200 overflow-hidden">
      <CommandBar
        threats={filteredObservations}
        connectionState={connectionState}
        isSnapshot={snapshotMode}
        viewProjection={viewProjection}
        onToggleProjection={() => setViewProjection((projection) => projection === 'globe' ? 'flat' : 'globe')}
        onToggleSnapshot={captureSnapshot}
      />

      <div className="flex-1 flex min-h-0 relative">
        {panels.leftOpen && (
          <aside
            style={{ width: panels.leftWidth }}
            className="shrink-0 bg-[#0b111e] border-r border-slate-800 flex flex-col min-h-0"
          >
            <div className="p-2.5 border-b border-slate-800 flex items-center justify-between text-xs gap-2">
              <span className="font-semibold text-slate-300">Observations ({filteredObservations.length})</span>
              <select
                value={severityFilter}
                onChange={(event) => setSeverityFilter(event.target.value)}
                className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs"
                aria-label="Filter by severity"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            {pendingCount > 0 && (
              <button
                onClick={() => {
                  captureSnapshot();
                  jumpToTop();
                }}
                className="mx-2 mt-2 py-1 px-2 rounded bg-cyan-500/20 text-cyan-300 text-xs border border-cyan-500/40"
              >
                {pendingCount} new events buffered — Jump to top
              </button>
            )}
            <div ref={feedRef} className="flex-1 overflow-y-auto p-2 space-y-1.5 text-xs">
              {filteredObservations.length === 0 ? (
                <div className="text-slate-500 p-4 text-center">
                  {timelineMode === 'historical'
                    ? historyError ? 'Historical discovery unavailable.' : historyLoading ? 'Loading historical observations…' : 'No records in this time range.'
                    : connectionState === 'loading'
                      ? 'Connecting to the live observation stream…'
                      : connectionState === 'disconnected'
                        ? 'Disconnected — live observations are unavailable.'
                        : isStale ? 'Live stream is stale — no recent observations received.'
                          : 'Connected; waiting for observations.'}
                </div>
              ) : filteredObservations.map((observation) => (
                <button
                  key={`${observation.source}:${observation.id}`}
                  onClick={() => {
                    setSelectedId(observation.id);
                    setSelectedHopId(null);
                  }}
                  className={`w-full text-left p-2 rounded border transition-colors ${
                    selectedId === observation.id
                      ? 'bg-cyan-500/15 border-cyan-500/50'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex justify-between font-mono text-[11px] gap-2">
                    <span className="text-cyan-300 truncate">{observation.sourceIp ?? observation.id}</span>
                    <span className="uppercase text-slate-400">{observation.severity ?? observation.kind}</span>
                  </div>
                  <div className="text-slate-400 truncate mt-0.5">{observation.label}</div>
                  <div className="text-slate-600 mt-0.5">{formatTime(observation.observedAt)}</div>
                </button>
              ))}
            </div>
          </aside>
        )}

        <main className="flex-1 relative min-w-0 min-h-0">
          <GlobeSurface
            ref={surfaceRef}
            events={filteredObservations}
            routeHops={routeHops}
            mode={mode}
            viewProjection={viewProjection}
            selectedId={selectedId}
            selectedHopId={selectedHopId}
            onSelect={(id) => {
              setSelectedId(id);
              setSelectedHopId(null);
            }}
            onSelectHop={setSelectedHopId}
          />
          {timelineMode === 'historical' && (
            <div className="absolute top-3 left-3 rounded border border-violet-500/40 bg-violet-950/90 px-3 py-2 text-xs text-violet-200">
              Historical snapshot · last {historyHours}h · max {HISTORY_LIMIT} records
            </div>
          )}
        </main>

        {panels.rightOpen && (
          <aside
            style={{ width: panels.rightWidth }}
            className="shrink-0 bg-[#0b111e] border-l border-slate-800 p-3 overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="font-semibold text-slate-300">Evidence Inspector ({mode})</span>
              {(selectedObservation || selectedHop) && (
                <button
                  onClick={() => {
                    setSelectedId(null);
                    setSelectedHopId(null);
                  }}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>
            {selectedHop ? (
              <div className="mt-3 space-y-2 font-mono" aria-label="Selected route hop evidence">
                <div className="text-violet-300">Route hop {selectedHop.hopNumber}</div>
                <div><span className="text-slate-500">Address:</span> {selectedHop.ip ?? 'No response'}</div>
                <div><span className="text-slate-500">Hostname:</span> {selectedHop.hostname ?? 'Unknown'}</div>
                <div><span className="text-slate-500">Probe:</span> {selectedHop.status}</div>
                <div><span className="text-slate-500">Confidence:</span> {selectedHop.confidence}</div>
                <div><span className="text-slate-500">Geo:</span> {selectedHop.geoRepresentation}</div>
                <div><span className="text-slate-500">RTT samples:</span> {selectedHop.rttsMs.length ? `${selectedHop.rttsMs.join(', ')} ms` : 'None'}</div>
                <div><span className="text-slate-500">Probe timeout:</span> {selectedHop.packetLoss}%</div>
                {selectedHop.latitude !== null && selectedHop.longitude !== null && (
                  <div><span className="text-slate-500">Coordinates:</span> {selectedHop.latitude}, {selectedHop.longitude}</div>
                )}
              </div>
            ) : selectedObservation ? (
              <div className="mt-3 space-y-2 font-mono">
                <div><span className="text-slate-500">ID:</span> {selectedObservation.id}</div>
                <div><span className="text-slate-500">Kind/source:</span> {selectedObservation.kind} / {selectedObservation.source}</div>
                <div><span className="text-slate-500">Observed:</span> {formatTime(selectedObservation.observedAt)}</div>
                <div><span className="text-slate-500">Source:</span> {selectedObservation.sourceIp ?? '—'} {selectedObservation.sourceCountry ? `(${selectedObservation.sourceCountry})` : ''}</div>
                <div><span className="text-slate-500">Target:</span> {selectedObservation.targetIp ?? '—'} {selectedObservation.targetCountry ? `(${selectedObservation.targetCountry})` : ''}</div>
                <div><span className="text-slate-500">Severity:</span> {selectedObservation.severity ?? 'Not classified'}</div>
                <div className="font-sans text-slate-300 pt-1">{selectedObservation.label}</div>
                <details className="pt-2">
                  <summary className="cursor-pointer text-cyan-300">Raw evidence</summary>
                  <pre className="mt-2 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-950 p-2 text-[10px] text-slate-400">
                    {JSON.stringify(selectedObservation.evidence, null, 2)}
                  </pre>
                </details>
              </div>
            ) : (
              <div className="text-slate-500 mt-6 text-center">Select an observation or route hop to inspect its evidence.</div>
            )}
          </aside>
        )}
      </div>

      {panels.bottomOpen && (
        <section className="min-h-[150px] max-h-[220px] shrink-0 bg-[#0b111e] border-t border-slate-800 px-4 py-2 text-xs overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Timeline</span>
              <button
                onClick={() => setTimelineMode('live')}
                className={`rounded px-2 py-1 border ${timelineMode === 'live' ? 'border-cyan-500/50 text-cyan-300' : 'border-slate-700 text-slate-400'}`}
              >
                Live
              </button>
              <select
                aria-label="Historical time range"
                value={historyHours}
                onChange={(event) => setHistoryHours(Math.min(Number(event.target.value), MAX_HISTORY_HOURS))}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-300"
              >
                <option value={1}>Last 1 hour</option>
                <option value={6}>Last 6 hours</option>
                <option value={24}>Last 24 hours</option>
              </select>
              <button
                onClick={loadHistory}
                disabled={historyLoading}
                className="rounded border border-violet-500/40 px-2 py-1 text-violet-300 disabled:opacity-50"
              >
                {historyLoading ? 'Querying…' : 'Query history'}
              </button>
            </div>
            <div className="text-slate-400">
              {timelineMode === 'historical'
                ? `${historyObservations.length} network records`
                : snapshotMode
                  ? `Snapshot captured ${formatTime(snapshotAt)}${pendingCount ? ` · ${pendingCount} buffered` : ''}`
                  : isStale ? 'Stale live stream · last observation over 60s ago'
                    : connectionState === 'connected' ? 'Live stream connected'
                      : connectionState === 'loading' ? 'Loading live connection'
                        : `Disconnected${connectionError ? ` · ${connectionError}` : ''}`}
            </div>
          </div>
          {historyError && <p className="mt-2 text-rose-300" role="alert">Historical discovery unavailable: {historyError}</p>}
          {discoveryState === 'loading' && <p className="mt-2 text-slate-400">Loading discovered devices…</p>}
          {discoveryState === 'unavailable' && <p className="mt-2 text-amber-300">Discovery unavailable — device registry data could not be loaded.</p>}
          {discoveryState === 'empty' && <p className="mt-2 text-slate-500">Discovery returned no devices.</p>}
          {discoveryState === 'available' && <p className="mt-2 text-emerald-300">Discovery available · {discoveryObservations.length} devices observed.</p>}

          <div className="mt-3 border-t border-slate-800 pt-2">
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void runTrace();
              }}
            >
              <label htmlFor="route-destination" className="text-slate-400">Route trace destination</label>
              <input
                id="route-destination"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                maxLength={253}
                placeholder="Destination IP or hostname"
                className="min-w-[220px] rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                disabled={traceStarting || traceRunning}
              />
              <button
                type="submit"
                disabled={traceStarting || traceRunning || !destination.trim()}
                className="rounded border border-cyan-500/40 px-2 py-1 text-cyan-300 disabled:opacity-50"
              >
                {traceStarting ? 'Starting…' : traceRunning ? 'Trace running…' : 'Trace route'}
              </button>
              {traceRunning && (
                <button type="button" onClick={() => void stopTrace()} className="rounded border border-rose-500/40 px-2 py-1 text-rose-300">
                  Cancel trace
                </button>
              )}
              {trace && (
                <span className={`rounded border px-2 py-1 ${
                  trace.status === 'failed'
                    ? 'border-rose-500/40 text-rose-300'
                    : traceRunning
                      ? 'border-amber-500/40 text-amber-300'
                      : 'border-emerald-500/40 text-emerald-300'
                }`} role="status">
                  {trace.status === 'failed' ? 'Trace failed' : traceRunning ? 'Trace running' : `Trace ${trace.status}`}
                  {traceUpdating ? ' · refreshing' : ''}
                </span>
              )}
            </form>
            {traceError && <p className="mt-2 text-rose-300" role="alert">{traceError}</p>}
            {traceError && !trace && (
              <span className="mt-2 inline-flex rounded border border-rose-500/40 px-2 py-1 text-rose-300" role="status">
                Trace failed
              </span>
            )}
            {trace && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-slate-400">
                <span>Route {trace.destination} → {trace.resolved_ip}</span>
                <span>·</span>
                <span>{trace.hops.length} hops</span>
                <span>·</span>
                <span>{trace.hops.filter((hop) => hop.geo_representation !== 'unknown').length} with reported geo metadata</span>
              </div>
            )}
            {routeHops.length > 0 && (
              <ol className="mt-2 flex gap-2 overflow-x-auto pb-1" aria-label="Route hops">
                {routeHops.map((hop) => (
                  <li key={hop.id}>
                    <button
                      onClick={() => {
                        setSelectedId(null);
                        setSelectedHopId(hop.id);
                      }}
                      className={`min-w-[150px] rounded border p-2 text-left ${
                        selectedHopId === hop.id ? 'border-violet-400 bg-violet-500/15' : 'border-slate-800 bg-slate-950'
                      }`}
                    >
                      <span className="block text-violet-300">Hop {hop.hopNumber} · {hop.status}</span>
                      <span className="block truncate text-slate-300">{hop.ip ?? 'No response'}</span>
                      <span className="block text-slate-500">
                        {hop.rttsMs.length ? `${hop.rttsMs.join(', ')} ms` : 'No RTT evidence'}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {trace?.status === 'completed' && routeHops.length === 0 && (
              <p className="mt-2 text-slate-500">Trace completed without hop records.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export function GlobeWorkstation() {
  return (
    <GlobeWorkstationProvider>
      <WorkstationInner />
    </GlobeWorkstationProvider>
  );
}
