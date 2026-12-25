'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import { PLATFORM_ADMIN_WORKSPACES, PlatformAdminWorkspaceId } from '@/contexts/PlatformAdminContext';
import PlatformAdminWorkspaceRouter from '@/components/platform-admin/workspaces/PlatformAdminViews';

export default function PlatformAdminWorkspacePage() {
  const params = useParams<{ workspace: string }>();
  const wsId = params?.workspace as PlatformAdminWorkspaceId;
  const meta = PLATFORM_ADMIN_WORKSPACES.find((w) => w.id === wsId);

  if (!meta) notFound();

  return <PlatformAdminWorkspaceRouter workspace={wsId} />;
}
