'use client';

import React from 'react';
import { GuestProvider } from '@/contexts/GuestContext';
import GuestShell from '@/components/guest/GuestShell';

export default function GuestLayout({ children }: { children: React.ReactNode }) {
  return (
    <GuestProvider>
      <GuestShell>{children}</GuestShell>
    </GuestProvider>
  );
}
