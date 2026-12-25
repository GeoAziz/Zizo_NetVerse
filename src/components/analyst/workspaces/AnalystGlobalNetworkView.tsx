'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { ANALYST_SITES } from '@/lib/analystDemoData';
import { useAnalyst } from '@/contexts/AnalystContext';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';
import { Play, Pause, SunMedium } from 'lucide-react';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full items-center justify-center rounded bg-[#04070e] text-xs text-slate-400">
      Loading CesiumJS 3D Earth…
    </div>
  ),
});

const GLOBE_SITES: GlobeSite[] = ANALYST_SITES.map((s) => ({
  id: s.id,
  code: s.code,
  name: s.name,
  region: s.region,
  lat: s.lat,
  lon: s.lon,
  status: s.status === 'degraded' ? 'degraded' : 'healthy',
  loss: `${s.lossPct}%`,
  sensors: s.activeSignals + 2,
}));

const GLOBE_ARCS: Array<[string, string, 'degraded' | 'healthy']> = [
  ['site-fra', 'site-nbo', 'degraded'],
  ['site-fra', 'site-iad', 'healthy'],
  ['site-fra', 'site-sin', 'healthy'],
  ['site-iad', 'site-gru', 'healthy'],
];

export default function AnalystGlobalNetworkView() {
  const { selectEntity } = useAnalyst();
  const [playing, setPlaying] = useState(false);
  const [tick, setTick] = useState(42);
  const [terminator, setTerminator] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTick((t) => (t >= 100 ? 0 : t + 2)), 250);
    return () => clearInterval(id);
  }, [playing]);

  return (
    <div className="space-y-4">
      {/* Playback & Terminator Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded bg-cyan-600 px-2.5 py-1 font-medium text-white hover:bg-cyan-500"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={tick}
            onChange={(e) => setTick(Number(e.target.value))}
            className="w-40 accent-cyan-400"
          />
          <span className="font-mono text-slate-300">T-{100 - tick}m</span>
        </div>
        <button
          type="button"
          onClick={() => setTerminator((t) => !t)}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 ${
            terminator
              ? 'border-amber-400/35 bg-amber-500/15 text-amber-200'
              : 'border-slate-400/20 bg-[#04070e] text-slate-400'
          }`}
        >
          <SunMedium className="h-3.5 w-3.5" />
          Day/Night Terminator
        </button>
      </div>

      {/* 3D CesiumJS Globe */}
      <div className="h-[460px] w-full overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f] p-2">
        <CesiumGlobe
          sites={GLOBE_SITES}
          arcs={GLOBE_ARCS}
          focusSiteId="all"
          viewMode="globe"
          layers={{ sites: true, arcs: true, sensors: true, labels: true }}
          onSelectSite={(site) =>
            selectEntity({
              type: 'site',
              id: site.id,
              label: `${site.code} · ${site.name}`,
              data: { status: site.status, loss: site.loss, region: site.region },
            })
          }
        />
      </div>
    </div>
  );
}
