'use client';

import React, { useState } from 'react';
import { ANALYST_SITES } from '@/lib/analystDemoData';

const HOPS = [
  { hop: 1, node: 'nbo-core-rtr-01', rtt: '4.2 ms', delta: '+0.4 ms', loss: '0.0%', status: 'ok' },
  { hop: 2, node: 'nbo-peering-ix-02', rtt: '48.6 ms', delta: '+34.1 ms', loss: '4.8%', status: 'degraded' },
  { hop: 3, node: 'mrs-subsea-gw-01', rtt: '112.4 ms', delta: '+68.2 ms', loss: '3.2%', status: 'degraded' },
  { hop: 4, node: 'fra-edge-fw-02', rtt: '142.0 ms', delta: '+104.0 ms', loss: '4.8%', status: 'degraded' },
];

export default function NetworkAnalysisView() {
  const [siteA, setSiteA] = useState('site-nbo');
  const [siteB, setSiteB] = useState('site-fra');
  const [windowRange, setWindowRange] = useState<'1h' | '6h' | '24h' | '7d'>('6h');

  const sA = ANALYST_SITES.find((s) => s.id === siteA) ?? ANALYST_SITES[0];
  const sB = ANALYST_SITES.find((s) => s.id === siteB) ?? ANALYST_SITES[1];

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-slate-400">Path Comparison:</span>
          <select value={siteA} onChange={(e) => setSiteA(e.target.value)} className="rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-slate-200">
            {ANALYST_SITES.map((s) => (
              <option key={s.id} value={s.id}>{s.code} · {s.name}</option>
            ))}
          </select>
          <span className="font-mono text-cyan-400">⇄</span>
          <select value={siteB} onChange={(e) => setSiteB(e.target.value)} className="rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-slate-200">
            {ANALYST_SITES.map((s) => (
              <option key={s.id} value={s.id}>{s.code} · {s.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1 rounded border border-slate-400/20 bg-[#04070e] p-0.5">
          {(['1h', '6h', '24h', '7d'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWindowRange(w)}
              className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                windowRange === w ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {/* Delta Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div className="text-[11px] text-slate-400">Observed RTT ({sA.code} ⇄ {sB.code})</div>
          <div className="mt-1 font-mono text-lg font-semibold text-red-400">{sA.rttMs + sB.rttMs} ms</div>
          <div className="text-[11px] text-slate-500">Baseline: 76 ms (+104 ms delta)</div>
        </div>
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div className="text-[11px] text-slate-400">Packet Loss</div>
          <div className="mt-1 font-mono text-lg font-semibold text-orange-300">{Math.max(sA.lossPct, sB.lossPct)}%</div>
          <div className="text-[11px] text-slate-500">Baseline: 0.05%</div>
        </div>
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
          <div className="text-[11px] text-slate-400">Jitter (P95)</div>
          <div className="mt-1 font-mono text-lg font-semibold text-amber-300">{Math.max(sA.jitterMs, sB.jitterMs)} ms</div>
          <div className="text-[11px] text-slate-500">Window: {windowRange}</div>
        </div>
      </div>

      {/* Baseline vs Observed Chart */}
      <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">Baseline vs Observed RTT ({sA.code} ⇄ {sB.code})</span>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1 text-cyan-300"><span className="h-0.5 w-3 bg-cyan-400" /> Baseline</span>
            <span className="flex items-center gap-1 text-red-400"><span className="h-0.5 w-3 bg-red-500" /> Observed</span>
          </div>
        </div>
        <svg viewBox="0 0 600 140" className="h-40 w-full rounded bg-[#04070e] p-2">
          <line x1="0" y1="35" x2="600" y2="35" stroke="rgba(148,163,184,0.1)" strokeDasharray="4 4" />
          <line x1="0" y1="70" x2="600" y2="70" stroke="rgba(148,163,184,0.1)" strokeDasharray="4 4" />
          <line x1="0" y1="105" x2="600" y2="105" stroke="rgba(148,163,184,0.1)" strokeDasharray="4 4" />
          <path d="M0,104 L100,102 L200,105 L300,99 L400,103 L500,100 L600,102" fill="none" stroke="#22d3ee" strokeWidth={2} />
          <path d="M0,98 L100,92 L200,58 L300,26 L400,22 L500,34 L600,28" fill="none" stroke="#ef4444" strokeWidth={2.5} />
        </svg>
      </div>

      {/* Hop-by-Hop Table */}
      <div className="overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f]">
        <div className="border-b border-slate-400/15 bg-[#070c16] px-4 py-2.5 text-xs font-semibold text-slate-200">
          Hop-by-Hop Path Breakdown
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-400/10 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="px-4 py-2">Hop</th>
              <th className="px-4 py-2">Node</th>
              <th className="px-4 py-2">RTT</th>
              <th className="px-4 py-2">Delta</th>
              <th className="px-4 py-2">Loss</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400/10 font-mono">
            {HOPS.map((h) => (
              <tr key={h.hop} className="hover:bg-white/5">
                <td className="px-4 py-2 text-slate-400">#{h.hop}</td>
                <td className="px-4 py-2 text-slate-200">{h.node}</td>
                <td className="px-4 py-2 text-slate-200">{h.rtt}</td>
                <td className={`px-4 py-2 ${h.status === 'degraded' ? 'text-red-400' : 'text-emerald-400'}`}>{h.delta}</td>
                <td className={`px-4 py-2 ${h.status === 'degraded' ? 'text-orange-300' : 'text-slate-400'}`}>{h.loss}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
