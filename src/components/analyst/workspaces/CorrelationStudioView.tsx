'use client';

import React, { useState, useRef } from 'react';
import { useAnalyst } from '@/contexts/AnalystContext';
import { INITIAL_CORRELATION_NODES, INITIAL_CORRELATION_EDGES, CorrelationNode } from '@/lib/analystDemoData';
import { RotateCcw } from 'lucide-react';

const EDGE_COLOR: Record<string, string> = {
  causal: '#ef4444',
  temporal: '#a855f7',
  topology: '#22d3ee',
};

export default function CorrelationStudioView() {
  const { selectEntity } = useAnalyst();
  const [nodes, setNodes] = useState<CorrelationNode[]>(INITIAL_CORRELATION_NODES);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(85, Math.min(555, ((e.clientX - rect.left) / rect.width) * 640));
    const y = Math.max(30, Math.min(230, ((e.clientY - rect.top) / rect.height) * 260));
    setNodes((prev) => prev.map((n) => (n.id === draggingId ? { ...n, x, y } : n)));
  };

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 xl:col-span-2">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Interactive Correlation Graph
            </h2>
            <p className="text-[11px] text-slate-400">Drag nodes to rearrange; click any node to inspect.</p>
          </div>
          <button
            type="button"
            onClick={() => setNodes(INITIAL_CORRELATION_NODES)}
            className="inline-flex items-center gap-1 rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Layout
          </button>
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 640 260"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingId(null)}
          onPointerLeave={() => setDraggingId(null)}
          className="h-[320px] w-full select-none rounded bg-[#04070e]"
        >
          {INITIAL_CORRELATION_EDGES.map((edge) => {
            const from = nodes.find((n) => n.id === edge.from);
            const to = nodes.find((n) => n.id === edge.to);
            if (!from || !to) return null;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2 - 6;
            return (
              <g key={edge.id}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={EDGE_COLOR[edge.kind]}
                  strokeWidth={2}
                  strokeOpacity={0.7}
                />
                <text x={mx} y={my} textAnchor="middle" fill="#9fb0c7" fontSize={9} fontFamily="JetBrains Mono, monospace">
                  {edge.label}
                </text>
              </g>
            );
          })}

          {nodes.map((n) => (
            <g
              key={n.id}
              transform={`translate(${n.x}, ${n.y})`}
              onPointerDown={(e) => {
                e.stopPropagation();
                setDraggingId(n.id);
              }}
              onClick={() =>
                selectEntity({
                  type: n.kind === 'incident' ? 'incident' : 'signal',
                  id: n.id,
                  label: n.label,
                  data: { kind: n.kind, severity: n.severity, timeOffset: n.timeOffset },
                })
              }
              className="cursor-grab active:cursor-grabbing"
            >
              <rect
                x={-80}
                y={-22}
                width={160}
                height={44}
                rx={8}
                fill="#0f1829"
                stroke={n.severity === 'critical' ? '#ef4444' : '#22d3ee'}
                strokeWidth={1.5}
              />
              <text textAnchor="middle" y={-2} fill="#edf2f9" fontSize={10} fontFamily="JetBrains Mono, monospace">
                {n.label}
              </text>
              <text textAnchor="middle" y={12} fill="#667891" fontSize={9} fontFamily="JetBrains Mono, monospace">
                {n.kind.toUpperCase()} · {n.timeOffset}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Hypothesis Rail */}
      <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
        <h3 className="font-semibold uppercase tracking-wider text-slate-300">Causal Chain & Legend</h3>
        <div className="flex flex-wrap gap-3 text-[11px]">
          <span className="flex items-center gap-1.5 text-red-300"><span className="h-2 w-2 rounded-full bg-red-500" /> Causal</span>
          <span className="flex items-center gap-1.5 text-purple-300"><span className="h-2 w-2 rounded-full bg-purple-500" /> Temporal</span>
          <span className="flex items-center gap-1.5 text-cyan-300"><span className="h-2 w-2 rounded-full bg-cyan-400" /> Topology</span>
        </div>
        <div className="rounded border border-slate-400/15 bg-[#070c16] p-3 text-slate-300">
          <div className="font-mono text-[11px] text-cyan-300">Primary Hypothesis (94% confidence)</div>
          <p className="mt-1 text-slate-400">
            Config drift <span className="font-mono text-slate-200">cfg-nbo-bgp-04</span> at -62m triggered BGP session resets (<span className="font-mono text-slate-200">SIG-901</span>) and isolated <span className="font-mono text-slate-200">agt-nbo-01</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
