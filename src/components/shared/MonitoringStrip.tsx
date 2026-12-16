"use client";

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Activity, Database, Radio, RefreshCw, Server, Sparkles } from 'lucide-react';
import { getWebSocketClient } from '@/lib/websocketClient';

export type CanonicalMonitorState =
  | 'available'
  | 'simulated'
  | 'unavailable'
  | 'unverified'
  | 'degraded'
  | 'stale'
  | 'disconnected'
  | 'unknown';

interface MonitoringStripProps {
  wsState?: 'available' | 'disconnected' | 'unavailable';
  lastObservedAt?: string | null;
  lastObservedScope?: 'global' | 'stream' | 'entity' | 'filtered';
  demoMode?: boolean;
  onDemoModeChange?: (enabled: boolean) => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000/api/v1';
const ROOT_BASE = API_BASE.replace(/\/api\/v1\/?$/, '');

function stateBadgeClass(state: CanonicalMonitorState): string {
  switch (state) {
    case 'available':
      return 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10';
    case 'simulated':
      return 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10';
    case 'degraded':
    case 'stale':
      return 'border-amber-500/40 text-amber-300 bg-amber-500/10';
    case 'unavailable':
    case 'disconnected':
      return 'border-rose-500/40 text-rose-300 bg-rose-500/10';
    default:
      return 'border-slate-500/40 text-slate-300 bg-slate-500/10';
  }
}

export default function MonitoringStrip({
  wsState = 'disconnected',
  lastObservedAt = null,
  lastObservedScope = 'global',
  demoMode: controlledDemoMode,
  onDemoModeChange,
}: MonitoringStripProps) {
  const [liveness, setLiveness] = useState<CanonicalMonitorState>('unknown');
  const [redisState, setRedisState] = useState<CanonicalMonitorState>('unverified');
  const [liveWsConnected, setLiveWsConnected] = useState<boolean>(false);
  const [reconnecting, setReconnecting] = useState<boolean>(false);
  const [internalDemoMode, setInternalDemoMode] = useState<boolean>(false);
  const [simObservedAt, setSimObservedAt] = useState<string | null>(null);

  const isDemo = controlledDemoMode !== undefined ? controlledDemoMode : internalDemoMode;

  const setDemo = (next: boolean) => {
    setInternalDemoMode(next);
    if (next) setSimObservedAt(new Date().toISOString());
    onDemoModeChange?.(next);
  };

  const checkHealth = useCallback(async () => {
    try {
      const liveRes = await fetch(`${ROOT_BASE}/health/live`);
      setLiveness(liveRes.ok ? 'available' : 'unavailable');
    } catch {
      setLiveness('unavailable');
    }

    try {
      const readyRes = await fetch(`${ROOT_BASE}/health/ready`);
      const data = await readyRes.json().catch(() => ({}));
      const rStatus = data?.dependencies?.redis;
      if (rStatus === 'connected') {
        setRedisState(readyRes.ok ? 'available' : 'degraded');
      } else {
        setRedisState(readyRes.ok ? 'available' : 'unavailable');
      }
    } catch {
      setRedisState('unavailable');
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const ws = getWebSocketClient();
    setLiveWsConnected(ws.isConnected());
    const timer = setInterval(() => {
      checkHealth();
      setLiveWsConnected(ws.isConnected());
    }, 30000);
    return () => clearInterval(timer);
  }, [checkHealth]);

  const handleReconnect = async () => {
    setReconnecting(true);
    try {
      await checkHealth();
      const ws = getWebSocketClient();
      if (!ws.isConnected()) {
        await Promise.race([
          ws.connect(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1500)),
        ]);
      }
      setLiveWsConnected(ws.isConnected());
    } catch {
      setLiveWsConnected(false);
    } finally {
      setReconnecting(false);
    }
  };

  const effectiveWsState: CanonicalMonitorState = isDemo
    ? 'simulated'
    : liveWsConnected || wsState === 'available'
      ? 'available'
      : wsState;

  const effectiveObservedAt = isDemo ? simObservedAt || new Date().toISOString() : lastObservedAt;

  const freshness: CanonicalMonitorState = (() => {
    if (isDemo) return 'simulated';
    if (!effectiveObservedAt) return 'unavailable';
    const ageSec = (Date.now() - new Date(effectiveObservedAt).getTime()) / 1000;
    if (Number.isNaN(ageSec)) return 'unknown';
    if (ageSec < 60) return 'available';
    if (ageSec <= 300) return 'degraded';
    return 'stale';
  })();

  const showStreamActions =
    isDemo ||
    effectiveWsState === 'disconnected' ||
    effectiveWsState === 'unavailable' ||
    freshness === 'unavailable';

  return (
    <div
      aria-label="Monitoring and data freshness indicators"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 bg-card/70 px-4 py-2.5 text-xs"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Server className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">API:</span>
          <Badge variant="outline" className={stateBadgeClass(liveness)}>
            {liveness}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Database className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">Redis:</span>
          <Badge variant="outline" className={stateBadgeClass(redisState)}>
            {redisState}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Radio className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">Stream:</span>
          <Badge variant="outline" className={stateBadgeClass(effectiveWsState)}>
            {effectiveWsState}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">Freshness ({lastObservedScope}):</span>
          <Badge variant="outline" className={stateBadgeClass(freshness)}>
            {freshness}
          </Badge>
        </div>
      </div>

      {showStreamActions && (
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={handleReconnect}
            disabled={reconnecting}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/80 px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-50 transition"
          >
            <RefreshCw className={`h-3 w-3 ${reconnecting ? 'animate-spin' : ''}`} />
            {reconnecting ? 'Reconnecting…' : 'Reconnect'}
          </button>

          <button
            type="button"
            aria-pressed={isDemo}
            onClick={() => setDemo(!isDemo)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
              isDemo
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {isDemo ? 'Simulated Demo: ON' : 'Simulated Demo Mode'}
          </button>
        </div>
      )}
    </div>
  );
}
