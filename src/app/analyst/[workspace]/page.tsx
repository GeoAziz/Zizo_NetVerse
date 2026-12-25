'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import { ANALYST_WORKSPACES, AnalystWorkspaceId } from '@/contexts/AnalystContext';
import { NorthstarProvider } from '@/contexts/NorthstarContext';
import GlobalNetworkView from '@/components/northstar/workspaces/GlobalNetworkView';
import AnalystGlobalNetworkView from '@/components/analyst/workspaces/AnalystGlobalNetworkView';
import TopologyView from '@/components/northstar/workspaces/TopologyView';
import IncidentsView from '@/components/northstar/workspaces/IncidentsView';
import AuditView from '@/components/northstar/workspaces/AuditView';
import IntelligenceCentreView from '@/components/analyst/workspaces/IntelligenceCentreView';
import SignalExplorerView from '@/components/analyst/workspaces/SignalExplorerView';
import NetworkAnalysisView from '@/components/analyst/workspaces/NetworkAnalysisView';
import CorrelationStudioView from '@/components/analyst/workspaces/CorrelationStudioView';
import InvestigationsPortfolioView from '@/components/analyst/workspaces/InvestigationsPortfolioView';
import InvestigationWorkspaceView from '@/components/analyst/workspaces/InvestigationWorkspaceView';
import EvidenceView from '@/components/analyst/workspaces/EvidenceView';
import HistoricalView from '@/components/analyst/workspaces/HistoricalView';
import ReportsView from '@/components/analyst/workspaces/ReportsView';

export default function AnalystWorkspacePage() {
  const params = useParams<{ workspace: string }>();
  const wsId = params?.workspace as AnalystWorkspaceId;
  const meta = ANALYST_WORKSPACES.find((w) => w.id === wsId);

  if (!meta) notFound();

  switch (wsId) {
    case 'intelligence-centre':
      return <IntelligenceCentreView />;
    case 'signal-explorer':
      return <SignalExplorerView />;
    case 'network-analysis':
      return <NetworkAnalysisView />;
    case 'correlation-studio':
      return <CorrelationStudioView />;
    case 'investigations':
      return <InvestigationsPortfolioView />;
    case 'investigation-workspace':
      return <InvestigationWorkspaceView />;
    case 'evidence':
      return <EvidenceView />;
    case 'historical':
      return <HistoricalView />;
    case 'reports':
      return <ReportsView />;
    case 'global-network':
      return <AnalystGlobalNetworkView />;
    case 'topology':
      return (
        <NorthstarProvider>
          <TopologyView />
        </NorthstarProvider>
      );
    case 'incidents':
      return (
        <NorthstarProvider>
          <IncidentsView />
        </NorthstarProvider>
      );
    case 'audit':
      return (
        <NorthstarProvider>
          <AuditView />
        </NorthstarProvider>
      );
  }
}
