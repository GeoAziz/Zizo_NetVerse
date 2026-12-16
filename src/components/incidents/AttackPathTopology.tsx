'use client';

import React from 'react';

interface AttackPathTopologyProps {
  onSelectNode?: (asset: string) => void;
}

export function AttackPathTopology({ onSelectNode }: AttackPathTopologyProps) {
  return (
    <div className="rounded-xl bg-zinc-900/85 border border-emerald-500/20 p-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-200">Network Topology</h2>
          <p className="text-[11px] text-zinc-400">
            Monitor and secure network infrastructure visibility.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="text-red-400">● Attack Path</span>
          <span className="text-emerald-400">● Normal</span>
        </div>
      </div>

      <svg
        viewBox="0 0 640 215"
        className="w-full h-48 bg-zinc-950/70 rounded-lg border border-zinc-800/70"
      >
        <defs>
          <filter id="nvGlowRed" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="nvGlowGreen" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Normal Paths */}
        <path
          d="M 60 110 C 105 110, 105 110, 150 110 C 195 110, 195 110, 240 110"
          fill="none"
          stroke="#10b981"
          strokeWidth="2"
          strokeOpacity="0.55"
        />
        <path
          d="M 240 110 C 295 110, 295 55, 355 55 C 420 55, 480 75, 550 88"
          fill="none"
          stroke="#10b981"
          strokeWidth="2"
          strokeOpacity="0.55"
        />
        <path
          d="M 355 55 C 400 55, 410 38, 455 38"
          fill="none"
          stroke="#10b981"
          strokeWidth="1.5"
          strokeOpacity="0.45"
        />

        {/* Attack Paths */}
        <path
          d="M 240 110 C 295 110, 295 158, 355 158 C 405 158, 410 118, 455 118 C 500 118, 510 95, 550 88"
          fill="none"
          stroke="#ef4444"
          strokeWidth="2.5"
          strokeDasharray="6,4"
          filter="url(#nvGlowRed)"
        />
        <path
          d="M 355 158 C 400 158, 410 180, 455 180"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="1.8"
          strokeDasharray="4,4"
        />

        {/* Nodes */}
        <g transform="translate(60,110)" filter="url(#nvGlowGreen)">
          <circle r="13" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text y="26" textAnchor="middle" fill="#9ca3af" fontSize="10">Internet</text>
        </g>
        <g transform="translate(150,110)" filter="url(#nvGlowGreen)">
          <circle r="13" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text y="26" textAnchor="middle" fill="#9ca3af" fontSize="10">Firewall</text>
        </g>
        <g transform="translate(240,110)" filter="url(#nvGlowGreen)">
          <circle r="13" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text y="26" textAnchor="middle" fill="#9ca3af" fontSize="10">Switch</text>
        </g>
        <g transform="translate(355,55)">
          <circle r="12" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text y="25" textAnchor="middle" fill="#9ca3af" fontSize="10">WS-002</text>
        </g>
        <g transform="translate(455,38)">
          <circle r="12" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text y="24" textAnchor="middle" fill="#9ca3af" fontSize="10">WS-001</text>
        </g>
        <g
          transform="translate(355,158)"
          className="cursor-pointer"
          onClick={() => onSelectNode?.('FIN-SRV')}
          filter="url(#nvGlowRed)"
        >
          <circle r="16" fill="#7f1d1d" stroke="#ef4444" strokeWidth="2.5" />
          <text y="29" textAnchor="middle" fill="#fca5a5" fontSize="10" fontWeight="700">
            FIN-SRV
          </text>
        </g>
        <g transform="translate(455,118)">
          <circle r="13" fill="#78350f" stroke="#f59e0b" strokeWidth="2" />
          <text y="26" textAnchor="middle" fill="#fcd34d" fontSize="10">DB-Prod</text>
        </g>
        <g transform="translate(455,180)">
          <circle r="12" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text y="24" textAnchor="middle" fill="#9ca3af" fontSize="10">WS-003</text>
        </g>
        <g transform="translate(550,88)">
          <circle r="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <text y="26" textAnchor="middle" fill="#9ca3af" fontSize="10">Cloud</text>
        </g>
      </svg>
    </div>
  );
}
