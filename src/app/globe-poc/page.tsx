'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArcRendererType, generatePocFixtures, PocMode } from '@/components/poc/pocFixtures';
import type { PocBenchmarkStats } from '@/components/poc/GlobePocCanvas';

const GlobePocCanvas = dynamic(
  () => import('@/components/poc/GlobePocCanvas').then((m) => m.GlobePocCanvas),
  { ssr: false }
);

export default function GlobePocPage() {
  const [preset, setPreset] = useState<'baseline' | 'stress'>('baseline');
  const [mode, setMode] = useState<PocMode>('threat');
  const [arcRenderer, setArcRenderer] = useState<ArcRendererType>('line_segments');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [continuousUpdates, setContinuousUpdates] = useState(true);
  const [mounted, setMounted] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [stats, setStats] = useState<PocBenchmarkStats | null>(null);

  const count = preset === 'baseline' ? 1200 : 5000;
  const { endpoints, arcs, missingGeoCount } = useMemo(() => generatePocFixtures(count), [count]);

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-100 flex flex-col">
      <div className="p-3 border-b border-slate-800 flex flex-wrap items-center gap-3 text-xs">
        <span className="font-bold text-cyan-400">ZN-GLOBE-POC-001 (R3F)</span>
        <button onClick={() => setPreset(preset === 'baseline' ? 'stress' : 'baseline')} className="px-2 py-1 bg-slate-800 rounded">
          Scale: {preset === 'baseline' ? '1,200 (Baseline)' : '5,000 (Stress)'}
        </button>
        <select value={mode} onChange={(e) => setMode(e.target.value as PocMode)} className="bg-slate-800 px-2 py-1 rounded">
          <option value="threat">Mode A: Threat Intel</option>
          <option value="netops">Mode B: Network Ops</option>
          <option value="incident">Mode C: Incident</option>
        </select>
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="bg-slate-800 px-2 py-1 rounded">
          <option value="all">Severity: All</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button onClick={() => setContinuousUpdates((v) => !v)} className="px-2 py-1 bg-slate-800 rounded">
          Updates: {continuousUpdates ? 'ON' : 'OFF'}
        </button>
        <button onClick={() => setMounted((v) => !v)} className="px-2 py-1 bg-slate-800 rounded">
          {mounted ? 'Unmount Canvas' : 'Mount Canvas'}
        </button>
        <span className="text-slate-400">Missing Geo: {missingGeoCount} | Selected: {selectedId ?? 'None'}</span>
      </div>

      <div className="flex-1 relative">
        {mounted && (
          <GlobePocCanvas
            endpoints={endpoints}
            arcs={arcs}
            mode={mode}
            arcRenderer={arcRenderer}
            severityFilter={severityFilter}
            selectedId={selectedId}
            onSelectEndpoint={setSelectedId}
            continuousUpdates={continuousUpdates}
            onStats={setStats}
          />
        )}
        {stats && (
          <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-slate-700 p-3 rounded text-xs font-mono space-y-1">
            <div>FPS: {stats.avgFps} | Dropped (&gt;33ms): {stats.droppedFrames}</div>
            <div>P50: {stats.p50Ms}ms | P95: {stats.p95Ms}ms | P99: {stats.p99Ms}ms | Max: {stats.maxMs}ms</div>
            <div>Draw Calls: {stats.drawCalls} | Geometries: {stats.geometries} | Textures: {stats.textures}</div>
            <div>JS Heap: {stats.jsHeapMB !== null ? `${stats.jsHeapMB} MB` : 'N/A'}</div>
          </div>
        )}
      </div>
    </div>
  );
}
