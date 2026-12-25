'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import { GUEST_WORKSPACES, GuestWorkspaceId } from '@/contexts/GuestContext';
import GuestWorkspaceRouter from '@/components/guest/workspaces/GuestViews';

export default function GuestWorkspacePage() {
  const params = useParams<{ workspace: string }>();
  const wsId = params?.workspace as GuestWorkspaceId;
  const meta = GUEST_WORKSPACES.find((w) => w.id === wsId);

  if (!meta) notFound();

  return <GuestWorkspaceRouter workspace={wsId} />;
}
