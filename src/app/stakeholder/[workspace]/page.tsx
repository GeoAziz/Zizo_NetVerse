'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import { STAKEHOLDER_WORKSPACES, StakeholderWorkspaceId } from '@/contexts/StakeholderContext';
import StakeholderWorkspaceRouter from '@/components/stakeholder/workspaces/StakeholderViews';

export default function StakeholderWorkspacePage() {
  const params = useParams<{ workspace: string }>();
  const wsId = params?.workspace as StakeholderWorkspaceId;
  const meta = STAKEHOLDER_WORKSPACES.find((w) => w.id === wsId);

  if (!meta) notFound();

  return <StakeholderWorkspaceRouter workspace={wsId} />;
}
