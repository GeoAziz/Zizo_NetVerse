'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { AnalystProvider } from '@/contexts/AnalystContext';
import AnalystShell from '@/components/analyst/AnalystShell';

export default function AnalystLayout({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth();
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-[#05080f] text-xs text-slate-400">
        Initializing Network Analyst Workspace…
      </div>
    );
  }

  if (role !== 'admin' && role !== 'network_admin' && role !== 'analyst' && role !== 'network_analyst') {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-2 bg-[#05080f] text-xs text-red-400">
        Access Restricted: Analyst or Admin role required.
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AnalystProvider>
        <AnalystShell>{children}</AnalystShell>
      </AnalystProvider>
    </QueryClientProvider>
  );
}

