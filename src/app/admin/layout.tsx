'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { NorthstarProvider } from '@/contexts/NorthstarContext';
import NorthstarShell from '@/components/northstar/NorthstarShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth();
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-[#05080f] text-xs text-slate-400">
        Initializing Northstar Operations…
      </div>
    );
  }

  if (role !== 'admin' && role !== 'network_admin') {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-3 bg-[#05080f] text-slate-200">
        <div className="text-sm font-semibold text-red-400">Access Restricted</div>
        <p className="text-xs text-slate-400">
          Northstar Admin Experience requires <code className="font-mono">admin</code> or{' '}
          <code className="font-mono">network_admin</code> role.
        </p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <NorthstarProvider>
        <NorthstarShell>{children}</NorthstarShell>
      </NorthstarProvider>
    </QueryClientProvider>
  );
}
