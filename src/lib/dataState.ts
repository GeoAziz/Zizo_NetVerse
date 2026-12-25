export type DataState = 'LIVE' | 'DEMO' | 'SIMULATION' | 'STALE' | 'UNAVAILABLE' | 'NO_DATA' | 'ERROR' | 'RESTRICTED';

export interface FreshnessThresholds {
  liveMaxSeconds: number;
  staleMaxSeconds: number;
}

export const DEFAULT_FRESHNESS_THRESHOLDS: FreshnessThresholds = {
  liveMaxSeconds: 60,
  staleMaxSeconds: 300,
};

export function classifyDataState(opts: {
  httpStatus?: number;
  availability?: string;
  lastObservedAt?: string | null;
  hasRecords?: boolean;
  error?: unknown;
  thresholds?: FreshnessThresholds;
}): DataState {
  const {
    httpStatus,
    availability,
    lastObservedAt,
    hasRecords,
    error,
    thresholds = DEFAULT_FRESHNESS_THRESHOLDS,
  } = opts;

  if (httpStatus === 403 || httpStatus === 401) return 'RESTRICTED';
  if (httpStatus && httpStatus >= 500) return 'UNAVAILABLE';
  if (error) return 'ERROR';
  if (availability === 'unavailable') return 'UNAVAILABLE';

  if (lastObservedAt) {
    const ageSec = (Date.now() - new Date(lastObservedAt).getTime()) / 1000;
    if (!Number.isNaN(ageSec) && ageSec > thresholds.staleMaxSeconds) {
      return 'STALE';
    }
  }

  if (hasRecords === false) return 'NO_DATA';
  return 'LIVE';
}

export function dataStateBadgeClass(state: DataState): string {
  switch (state) {
    case 'LIVE':
      return 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10';
    case 'STALE':
      return 'border-amber-500/40 text-amber-300 bg-amber-500/10';
    case 'NO_DATA':
      return 'border-slate-500/40 text-slate-300 bg-slate-500/10';
    case 'RESTRICTED':
      return 'border-purple-500/40 text-purple-300 bg-purple-500/10';
    case 'UNAVAILABLE':
    case 'ERROR':
    default:
      return 'border-rose-500/40 text-rose-300 bg-rose-500/10';
  }
}
