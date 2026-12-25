'use client';

import React from 'react';
import { VIEWER_GRAPH_NODES, VIEWER_GRAPH_EDGES } from '@/lib/viewerDemoData';
import { useViewer } from '@/contexts/ViewerContext';

export default function ViewerGraphView() {
  const { selectEntity } = useViewer();

  return (
    <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
        Operational Knowledge Graph (Click node to inspect)
      </div>
      <svg viewBox="0 0 680 260" className="h-[320px] w-full rounded bg-[#04070e]">
        {VIEWER_GRAPH_EDGES.map((e, idx) => {
          const from = VIEWER_GRAPH_NODES.find((n) => n.id === e.from);
          const to = VIEWER_GRAPH_NODES.find((n) => n.id === e.to);
          if (!from || !to) return null;
          return (
            <g key={idx}>
              <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#10b981" strokeWidth={1.75} strokeOpacity={0.6} />
              <text x={(from.x + to.x) / 2} y={(from.y + to.y) / 2 - 6} textAnchor="middle" fill="#9fb0c7" fontSize={9} fontFamily="JetBrains Mono, monospace">
                {e.label}
              </text>
            </g>
          );
        })}
        {VIEWER_GRAPH_NODES.map((n) => (
          <g
            key={n.id}
            transform={`translate(${n.x}, ${n.y})`}
            onClick={() =>
              selectEntity({
                type: n.kind as 'site' | 'service' | 'incident',
                id: n.id,
                label: n.label,
              })
            }
            className="cursor-pointer"
          >
            <rect x={-76} y={-20} width={152} height={40} rx={8} fill="#0f1829" stroke="#10b981" strokeWidth={1.5} />
            <text textAnchor="middle" y={4} fill="#edf2f9" fontSize={10} fontFamily="JetBrains Mono, monospace">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
