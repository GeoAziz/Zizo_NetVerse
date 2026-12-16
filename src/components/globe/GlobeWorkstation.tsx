'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { GlobeWorkstationProvider, useGlobeWorkstation } from './GlobeWorkstationProvider';
import { CommandBar } from './CommandBar';
import { useWebSocketConnection } from '@/hooks/useVisualization';
import { ThreatEvent } from '@/lib/websocketClient';
import { GlobeSurfaceHandle, ViewProjection } from './GlobeSurface';

const GlobeSurface = dynamic(
  () => import('./GlobeSurface').then((m) => m.GlobeSurface),
  { ssr: false }
);

function WorkstationInner() {
  const { mode, selectedId, setSelectedId, severityFilter, setSeverityFilter, panels } = useGlobeWorkstation();
  const { subscribe, isConnected } = useWebSocketConnection();
  const [threats, setThreats] = useState<ThreatEvent[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [viewProjection, setViewProjection] = useState<ViewProjection>('globe');
  const feedRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<GlobeSurfaceHandle>(null);

  useEffect(() => {
    if (!subscribe) return;
    const unsub = subscribe('threat_event', (msg) => {
      const ev = msg.data as ThreatEvent;
      if (!ev) return;
      const el = feedRef.current;
      const isScrolledDown = el ? el.scrollTop > 24 : false;
      setThreats((prev) => [ev, ...prev].slice(0, 200));
      if (isScrolledDown) setPendingCount((c) => c + 1);
    });
    return () => {
      unsub?.();
    };
  }, [subscribe]);

  const filteredThreats = threats.filter(
    (t) => severityFilter === 'all' || t.severity === severityFilter
  );
  const selectedThreat = threats.find((t) => t.id === selectedId) ?? null;

  const jumpToTop = () => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setPendingCount(0);
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#050911] text-slate-200 overflow-hidden">
      <CommandBar
        threats={filteredThreats}
        isConnected={Boolean(isConnected)}
        viewProjection={viewProjection}
        onToggleProjection={() => setViewProjection((p) => (p === 'globe' ? 'flat' : 'globe'))}
      />

      <div className="flex-1 flex min-h-0 relative">
        {panels.leftOpen && (
          <aside
            style={{ width: panels.leftWidth }}
            className="shrink-0 bg-[#0b111e] border-r border-slate-800 flex flex-col min-h-0"
          >
            <div className="p-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Event Feed ({filteredThreats.length})</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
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
                onClick={jumpToTop}
                className="mx-2 mt-2 py-1 px-2 rounded bg-cyan-500/20 text-cyan-300 text-xs border border-cyan-500/40"
              >
                {pendingCount} new events — Jump to top
              </button>
            )}
            <div ref={feedRef} className="flex-1 overflow-y-auto p-2 space-y-1.5 text-xs">
              {filteredThreats.length === 0 ? (
                <div className="text-slate-500 p-4 text-center">
                  {isConnected ? 'Waiting for live events...' : 'WebSocket disconnected — no live events.'}
                </div>
              ) : (
                filteredThreats.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left p-2 rounded border transition-colors ${
                      selectedId === t.id
                        ? 'bg-cyan-500/15 border-cyan-500/50'
                        : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className="text-cyan-300">{t.source_ip}</span>
                      <span className="uppercase text-slate-400">{t.severity}</span>
                    </div>
                    <div className="text-slate-400 truncate mt-0.5">{t.description || t.type}</div>
                  </button>
                ))
              )}
            </div>
          </aside>
        )}

        <main className="flex-1 relative min-w-0 min-h-0">
          <GlobeSurface
            ref={surfaceRef}
            events={filteredThreats}
            mode={mode}
            viewProjection={viewProjection}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </main>

        {panels.rightOpen && (
          <aside
            style={{ width: panels.rightWidth }}
            className="shrink-0 bg-[#0b111e] border-l border-slate-800 p-3 overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="font-semibold text-slate-300">Contextual Inspector ({mode})</span>
              {selectedThreat && (
                <button onClick={() => setSelectedId(null)} className="text-slate-400 hover:text-slate-200">
                  Clear
                </button>
              )}
            </div>
            {selectedThreat ? (
              <div className="mt-3 space-y-2 font-mono">
                <div><span className="text-slate-500">ID:</span> {selectedThreat.id}</div>
                <div><span className="text-slate-500">Source:</span> {selectedThreat.source_ip} ({selectedThreat.source_country})</div>
                <div><span className="text-slate-500">Target:</span> {selectedThreat.target_ip} ({selectedThreat.target_country})</div>
                <div><span className="text-slate-500">Severity:</span> {selectedThreat.severity}</div>
                <div className="font-sans text-slate-300 pt-1">{selectedThreat.description}</div>
              </div>
            ) : (
              <div className="text-slate-500 mt-6 text-center">Select an event from the feed to inspect.</div>
            )}
          </aside>
        )}
      </div>

      {panels.bottomOpen && (
        <div className="h-[100px] shrink-0 bg-[#0b111e] border-t border-slate-800 px-4 py-2 flex items-center justify-between text-xs">
          <span className="text-slate-400">
            Timeline: <strong className="text-emerald-400">Live Mode</strong> (Historical playback unavailable in Phase A — backend history API not yet implemented)
          </span>
        </div>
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
