'use client';

import React from 'react';
import { ResponderProvider } from '@/contexts/ResponderContext';
import ResponderShell from '@/components/responder/ResponderShell';

export default function ResponderLayout({ children }: { children: React.ReactNode }) {
  return (
    <ResponderProvider>
      <ResponderShell>{children}</ResponderShell>
    </ResponderProvider>
  );
}
