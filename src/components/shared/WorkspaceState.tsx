'use client';

import { AlertTriangle, Clock, Database, Loader2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type WorkspaceStateKind = 'loading' | 'empty' | 'stale' | 'degraded' | 'error' | 'forbidden';

interface WorkspaceStateProps {
  state: WorkspaceStateKind;
  title?: string;
  message?: string;
  onRetry?: () => void;
}

const DEFAULT_COPY: Record<WorkspaceStateKind, { title: string; message: string }> = {
  loading: { title: 'Loading...', message: 'Fetching telemetry and workspace state.' },
  empty: { title: 'No Data Available', message: 'No records match the current scope.' },
  stale: { title: 'Stale Data', message: 'Displayed telemetry is older than the freshness threshold.' },
  degraded: { title: 'Service Degraded', message: 'One or more backing dependencies are unavailable.' },
  error: { title: 'Unable to Load', message: 'An error occurred while communicating with the backend.' },
  forbidden: { title: '403 — Access Restricted', message: 'Your role does not permit access to this resource.' },
};

export function WorkspaceState({ state, title, message, onRetry }: WorkspaceStateProps) {
  const copy = DEFAULT_COPY[state];
  const Icon =
    state === 'loading'
      ? Loader2
      : state === 'forbidden'
        ? ShieldAlert
        : state === 'stale'
          ? Clock
          : state === 'empty'
            ? Database
            : AlertTriangle;

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border/60 bg-card/40 p-6 text-center">
      <Icon className={`mb-3 h-8 w-8 text-muted-foreground ${state === 'loading' ? 'animate-spin text-primary' : ''}`} />
      <p className="text-sm font-semibold">{title ?? copy.title}</p>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{message ?? copy.message}</p>
      {onRetry && state !== 'loading' && state !== 'forbidden' && (
        <Button className="mt-4" size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
