'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WebGLErrorBoundaryProps {
  title?: string;
  children: React.ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Catches WebGL / Three.js initialization failures and renders an accessible 2D SVG fallback.
 */
export class WebGLErrorBoundary extends React.Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): WebGLErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'WebGL context unavailable',
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="w-full h-full min-h-[480px] flex flex-col items-center justify-center gap-4 bg-slate-950/90 p-6 text-center border border-border rounded-md"
        role="region"
        aria-label={this.props.title || '2D Fallback Visualization'}
      >
        <svg
          viewBox="0 0 360 160"
          className="w-full max-w-md h-36 opacity-80"
          role="img"
          aria-label="Simplified 2D network topology fallback"
        >
          <rect x="4" y="4" width="352" height="152" rx="10" fill="none" stroke="currentColor" strokeOpacity="0.2" />
          <line x1="70" y1="80" x2="180" y2="40" stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="180" y1="40" x2="290" y2="80" stroke="#06b6d4" strokeWidth="1.5" />
          <line x1="70" y1="80" x2="180" y2="120" stroke="#a78bfa" strokeWidth="1.5" />
          <line x1="180" y1="120" x2="290" y2="80" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="70" cy="80" r="8" fill="#06b6d4" />
          <circle cx="180" cy="40" r="10" fill="#22d3ee" />
          <circle cx="180" cy="120" r="8" fill="#a78bfa" />
          <circle cx="290" cy="80" r="8" fill="#f59e0b" />
        </svg>

        <div className="flex items-center gap-2 text-amber-400 text-sm font-medium">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <span>3D WebGL unavailable — showing 2D fallback</span>
        </div>
        <p className="text-xs text-muted-foreground max-w-md">
          {this.state.errorMessage}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => this.setState({ hasError: false, errorMessage: '' })}
          className="gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Retry 3D View
        </Button>
      </div>
    );
  }
}
