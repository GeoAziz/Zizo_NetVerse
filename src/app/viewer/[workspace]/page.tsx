'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import { VIEWER_WORKSPACES, ViewerWorkspaceId } from '@/contexts/ViewerContext';
import ViewerHomeView from '@/components/viewer/workspaces/ViewerHomeView';
import ViewerExploreView from '@/components/viewer/workspaces/ViewerExploreView';
import ViewerGlobeView from '@/components/viewer/workspaces/ViewerGlobeView';
import ViewerIncidentsView from '@/components/viewer/workspaces/ViewerIncidentsView';
import ViewerKnowledgeView from '@/components/viewer/workspaces/ViewerKnowledgeView';
import ViewerReportsView from '@/components/viewer/workspaces/ViewerReportsView';
import ViewerAwarenessView from '@/components/viewer/workspaces/ViewerAwarenessView';
import ViewerGraphView from '@/components/viewer/workspaces/ViewerGraphView';
import ViewerPersonalWorkspaceView from '@/components/viewer/workspaces/ViewerPersonalWorkspaceView';
import ViewerContributionsView from '@/components/viewer/workspaces/ViewerContributionsView';
import ViewerSubscriptionsView from '@/components/viewer/workspaces/ViewerSubscriptionsView';

export default function ViewerWorkspacePage() {
  const params = useParams<{ workspace: string }>();
  const wsId = params?.workspace as ViewerWorkspaceId;
  const meta = VIEWER_WORKSPACES.find((w) => w.id === wsId);

  if (!meta) notFound();

  switch (wsId) {
    case 'home':
      return <ViewerHomeView />;
    case 'explore':
      return <ViewerExploreView />;
    case 'globe':
      return <ViewerGlobeView />;
    case 'incidents':
      return <ViewerIncidentsView />;
    case 'knowledge':
      return <ViewerKnowledgeView />;
    case 'reports':
      return <ViewerReportsView />;
    case 'awareness':
      return <ViewerAwarenessView />;
    case 'graph':
      return <ViewerGraphView />;
    case 'workspace':
      return <ViewerPersonalWorkspaceView />;
    case 'contributions':
      return <ViewerContributionsView />;
    case 'subscriptions':
      return <ViewerSubscriptionsView />;
    default:
      return <ViewerHomeView />;
  }
}
