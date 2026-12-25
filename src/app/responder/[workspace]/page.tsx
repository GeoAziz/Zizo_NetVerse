'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import { RESPONDER_WORKSPACES, ResponderWorkspaceId } from '@/contexts/ResponderContext';
import ResponderWorkspaceRouter from '@/components/responder/workspaces/ResponderViews';

export default function ResponderWorkspacePage() {
  const params = useParams<{ workspace: string }>();
  const wsId = params?.workspace as ResponderWorkspaceId;
  const meta = RESPONDER_WORKSPACES.find((w) => w.id === wsId);

  if (!meta) notFound();

  return <ResponderWorkspaceRouter workspace={wsId} />;
}
