// src/lib/hopTracingApi.ts
/**
 * Hop Tracing API Client
 * Frontend integration for traceroute endpoint
 */

import { apiClient, handleApiCall, ApiError } from './apiClient';
import type {
  TracerouteResponse,
  TraceJsonResponse,
  HopVisualization,
  convertTracerouteToVisualization,
  convertHopForVisualization,
} from './hopTracingTypes';

export interface PersistedTraceHop {
  hop_number: number;
  ip: string | null;
  hostname: string | null;
  rtts_ms: number[];
  probes_sent: number;
  responses_received: number;
  timeouts: number;
  probe_timeout_pct: number;
  probe_status: 'responded' | 'timeout' | 'filtered' | 'unreachable';
  destination_reachable: boolean;
  measurement_confidence: 'high' | 'partial' | 'low';
  geo_representation: 'observed_geo' | 'estimated_geo' | 'logical_local' | 'visual_interpolation' | 'unknown';
  enrichment?: {
    country?: string | null;
    city?: string | null;
    lat?: number | null;
    lon?: number | null;
    geo_representation?: string;
    confidence?: string;
  } | null;
}

export interface PersistedTrace {
  schema_version: string;
  trace_id: string;
  destination: string;
  resolved_ip: string;
  protocol: 'icmp' | 'udp' | 'tcp';
  status: 'queued' | 'running' | 'completed' | 'cancelled' | 'failed';
  requested_by: string;
  created_at: string;
  completed_at?: string | null;
  hops: PersistedTraceHop[];
}

export interface StartTraceResponse {
  schema_version: string;
  trace_id: string;
  status: 'queued';
  resolved_ip: string;
}

export async function startTrace(
  destination: string,
  options?: { protocol?: 'icmp' | 'udp' | 'tcp'; maxHops?: number; timeoutMs?: number },
  signal?: AbortSignal
): Promise<StartTraceResponse> {
  try {
    return await handleApiCall(
      apiClient.post('/network/trace', {
        destination,
        protocol: options?.protocol ?? 'icmp',
        max_hops: options?.maxHops ?? 30,
        timeout_ms: options?.timeoutMs ?? 2000,
      }, { signal }),
      'Failed to start route trace'
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, 'TRACE_START_FAILED', 'Failed to start route trace', error);
  }
}

export async function fetchTrace(traceId: string, signal?: AbortSignal): Promise<PersistedTrace> {
  try {
    return await handleApiCall(
      apiClient.get(`/network/trace/${encodeURIComponent(traceId)}`, { signal }),
      'Failed to fetch route trace'
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, 'TRACE_FETCH_FAILED', 'Failed to fetch route trace', error);
  }
}

export async function cancelTrace(traceId: string, signal?: AbortSignal): Promise<{ trace_id: string; status: string }> {
  try {
    return await handleApiCall(
      apiClient.delete(`/network/trace/${encodeURIComponent(traceId)}`, { signal }),
      'Failed to cancel route trace'
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(500, 'TRACE_CANCEL_FAILED', 'Failed to cancel route trace', error);
  }
}

/**
 * Initiate a traceroute to a destination
 */
export async function traceRoute(
  destination: string,
  options?: {
    sourceIp?: string;
    maxHops?: number;
    timeout?: number;
  }
): Promise<TracerouteResponse> {
  try {
    const body = {
      destination,
      source_ip: options?.sourceIp,
      max_hops: options?.maxHops || 30,
      timeout: options?.timeout || 5,
    };

    const response = await handleApiCall(
      apiClient.post('/network/trace', body),
      'Failed to trace route'
    );

    return response as TracerouteResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(500, 'TRACE_FAILED', 'Failed to trace route', error);
  }
}

/**
 * Quick traceroute with default parameters
 */
export async function quickTrace(
  destination: string,
  maxHops: number = 30
): Promise<TracerouteResponse> {
  try {
    const response = await handleApiCall(
      apiClient.get(`/network/trace/${destination}`, {
        params: { max_hops: maxHops },
      }),
      'Failed to quick trace'
    );

    return response as TracerouteResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(500, 'QUICK_TRACE_FAILED', 'Quick trace failed', error);
  }
}

/**
 * Get traceroute data optimized for globe visualization
 */
export async function getTraceForVisualization(
  destination: string
): Promise<TraceJsonResponse> {
  try {
    const response = await handleApiCall(
      apiClient.get('/network/tracejson', {
        params: { destination },
      }),
      'Failed to get trace visualization data'
    );

    return response as TraceJsonResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      500,
      'TRACE_VIZ_FAILED',
      'Failed to get trace visualization data',
      error
    );
  }
}

// Re-export types and utilities
export type { TracerouteResponse, TraceJsonResponse, HopVisualization } from './hopTracingTypes';
export {
  convertTracerouteToVisualization,
  convertHopForVisualization,
  getHopColor,
  HOP_COLOR_SCHEME,
} from './hopTracingTypes';
