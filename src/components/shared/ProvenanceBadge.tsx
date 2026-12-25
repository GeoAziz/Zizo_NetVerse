'use client';

import { Badge } from '@/components/ui/badge';

export type ProvenanceMode =
  | 'LIVE'
  | 'DEMO'
  | 'SIMULATION'
  | 'STALE'
  | 'DEGRADED'
  | 'NO_DATA'
  | 'RESTRICTED'
  | 'ERROR';

const PROVENANCE_STYLES: Record<ProvenanceMode, string> = {
  LIVE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  DEMO: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  SIMULATION: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  STALE: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  DEGRADED: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  NO_DATA: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  RESTRICTED: 'bg-red-500/15 text-red-400 border-red-500/30',
  ERROR: 'bg-destructive/15 text-destructive border-destructive/30',
};

interface ProvenanceBadgeProps {
  mode: ProvenanceMode;
  label?: string;
}

export function ProvenanceBadge({ mode, label }: ProvenanceBadgeProps) {
  return (
    <Badge variant="outline" className={`font-mono text-[10px] tracking-wider ${PROVENANCE_STYLES[mode]}`}>
      {label ?? mode}
    </Badge>
  );
}
