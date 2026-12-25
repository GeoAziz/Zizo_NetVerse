'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import {
  NORTHSTAR_WORKSPACES,
  NorthstarWorkspaceId,
  useNorthstar,
} from '@/contexts/NorthstarContext';
import CommandCentreView from '@/components/northstar/workspaces/CommandCentreView';
import GlobalNetworkView from '@/components/northstar/workspaces/GlobalNetworkView';
import TopologyView from '@/components/northstar/workspaces/TopologyView';
import InfrastructureView from '@/components/northstar/workspaces/InfrastructureView';
import SensorsView from '@/components/northstar/workspaces/SensorsView';
import TelemetryView from '@/components/northstar/workspaces/TelemetryView';
import IncidentsView from '@/components/northstar/workspaces/IncidentsView';
import ConfigGovernanceView from '@/components/northstar/workspaces/ConfigGovernanceView';
import AuditView from '@/components/northstar/workspaces/AuditView';

export default function AdminWorkspacePage() {
  const params = useParams<{ workspace: string }>();
  const wsId = params?.workspace as NorthstarWorkspaceId;
  const meta = NORTHSTAR_WORKSPACES.find((w) => w.id === wsId);
  const { focusSiteId, setFocusSiteId } = useNorthstar();

  if (!meta) {
    notFound();
  }

  const renderWorkspace = () => {
    switch (wsId) {
      case 'command':
        return <CommandCentreView />;
      case 'globe':
        return <GlobalNetworkView />;
      case 'topology':
        return <TopologyView />;
      case 'infrastructure':
        return <InfrastructureView />;
      case 'sensors':
        return <SensorsView />;
      case 'telemetry':
        return <TelemetryView />;
      case 'incidents':
        return <IncidentsView />;
      case 'config':
        return <ConfigGovernanceView />;
      case 'audit':
        return <AuditView />;
      default:
        return (
          <div className="rounded-lg border border-slate-400/15 bg-[#0c1320] p-4 text-xs text-slate-300">
            Workspace <code className="font-mono text-cyan-300">/admin/{meta.id}</code> is scheduled
            for Phase 3/4 live data wiring.
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-400/15 pb-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
            {meta.group}
          </div>
          <h1 className="text-lg font-semibold text-slate-100">{meta.label}</h1>
          <p className="mt-1 max-w-3xl text-xs text-slate-400">{meta.description}</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Site Focus:</span>
          <select
            aria-label="Site Focus"
            value={focusSiteId}
            onChange={(e) => setFocusSiteId(e.target.value)}
            className="rounded-md border border-slate-400/20 bg-[#0c1320] px-2.5 py-1 text-xs text-slate-200"
          >
            <option value="all">All Sites</option>
            <option value="site-nbo">Nairobi Regional Hub (NBO-01)</option>
            <option value="site-fra">Frankfurt Core POP (FRA-01)</option>
            <option value="site-sin">Singapore Transit Exchange (SIN-01)</option>
          </select>
        </div>
      </div>

      {renderWorkspace()}
    </div>
  );
}
