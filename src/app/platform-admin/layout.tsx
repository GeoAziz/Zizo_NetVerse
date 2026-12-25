'use client';

import React from 'react';
import { PlatformAdminProvider } from '@/contexts/PlatformAdminContext';
import PlatformAdminShell from '@/components/platform-admin/PlatformAdminShell';

export default function PlatformAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <PlatformAdminProvider>
      <PlatformAdminShell>{children}</PlatformAdminShell>
    </PlatformAdminProvider>
  );
}
