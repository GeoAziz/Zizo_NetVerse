'use client';

import React from 'react';
import { StakeholderProvider } from '@/contexts/StakeholderContext';
import StakeholderShell from '@/components/stakeholder/StakeholderShell';

export default function StakeholderLayout({ children }: { children: React.ReactNode }) {
  return (
    <StakeholderProvider>
      <StakeholderShell>{children}</StakeholderShell>
    </StakeholderProvider>
  );
}
