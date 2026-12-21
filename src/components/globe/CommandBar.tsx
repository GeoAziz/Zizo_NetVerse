'use client';

import React from 'react';
import { Maximize2, Minimize2, PanelLeft, PanelRight, PanelBottom } from 'lucide-react';
import { useGlobeWorkstation, WorkstationMode } from './GlobeWorkstationProvider';
import { ExportPanel } from '@/components/visualizations/ExportPanel';
import { ViewProjection } from './GlobeSurface';
import { GlobeObservation } from '@/lib/globeObservations';

export type LiveConnectionState = 'loading' | 'connected' | 'disconnected';

interface CommandBarProps {
  threats: GlobeObservation[];
  connectionState: LiveConnectionState;
  isSnapshot: boolean;
  viewProjection: ViewProjection;
  onToggleProjection: () => void;
  onToggleSnapshot: () => void;
}

export function CommandBar({
  threats,
  connectionState,
  isSnapshot,
  viewProjection,
  onToggleProjection,
  onToggleSnapshot,
}: CommandBarProps) {
  const { mode, setMode, panels, togglePanel, focusMode, toggleFocusMode } = useGlobeWorkstation();
  const threatEvents = threats.filter((observation) => observation.kind === 'threat');

  return (
    <header className="h-[52px] shrink-0 bg-slate-950 border-b border-slate-800 px-3 flex items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-cyan-400 tracking-wide">GLOBE WORKSTATION</span>
        <div className="flex bg-slate-900 rounded p-0.5 border border-slate-800" role="tablist" aria-label="Operational Mode">
          {(['threat', 'netops', 'incident'] as WorkstationMode[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`px-2.5 py-1 rounded capitalize transition-colors ${
                mode === m ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m === 'threat' ? 'Threat Intel' : m === 'netops' ? 'Network Ops' : 'Incident'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className={`px-2 py-0.5 rounded border ${
          connectionState === 'connected'
            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
            : connectionState === 'loading'
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
        }`} role="status" aria-live="polite">
          {connectionState === 'connected' ? 'Connected' : connectionState === 'loading' ? 'Connecting…' : 'Disconnected'}
        </span>
        <button
          onClick={onToggleSnapshot}
          aria-pressed={isSnapshot}
          className="px-2 py-1 rounded border border-slate-700 bg-slate-900 text-slate-300 hover:text-cyan-300"
        >
          {isSnapshot ? 'Resume live' : 'Capture snapshot'}
        </button>
        <button
          onClick={onToggleProjection}
          aria-label="Toggle 3D or 2D View"
          className="px-2 py-1 rounded border border-slate-700 bg-slate-900 text-slate-300 hover:text-cyan-300"
        >
          {viewProjection === 'globe' ? '3D Globe' : '2D Table'}
        </button>
        <ExportPanel threats={threatEvents} canvasRef={null} title="Globe-Workstation" />
        <button
          onClick={() => togglePanel('leftOpen')}
          aria-label="Toggle Left Panel"
          className={`p-1.5 rounded border ${panels.leftOpen ? 'border-cyan-500/40 text-cyan-300' : 'border-slate-800 text-slate-400'}`}
        >
          <PanelLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => togglePanel('rightOpen')}
          aria-label="Toggle Right Panel"
          className={`p-1.5 rounded border ${panels.rightOpen ? 'border-cyan-500/40 text-cyan-300' : 'border-slate-800 text-slate-400'}`}
        >
          <PanelRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => togglePanel('bottomOpen')}
          aria-label="Toggle Timeline"
          className={`p-1.5 rounded border ${panels.bottomOpen ? 'border-cyan-500/40 text-cyan-300' : 'border-slate-800 text-slate-400'}`}
        >
          <PanelBottom className="w-4 h-4" />
        </button>
        <button
          onClick={toggleFocusMode}
          aria-label="Toggle Focus Mode"
          className="p-1.5 rounded border border-slate-800 text-slate-300 hover:bg-slate-900"
        >
          {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
