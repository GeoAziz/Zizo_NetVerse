'use client';

import React from 'react';
import { ViewerProvider } from '@/contexts/ViewerContext';
import ViewerShell from '@/components/viewer/ViewerShell';

export default function ViewerLayout({ children }: { children: React.ReactNode }) {
  return (
    <ViewerProvider>
      <ViewerShell>{children}</ViewerShell>
    </ViewerProvider>
  );
}
