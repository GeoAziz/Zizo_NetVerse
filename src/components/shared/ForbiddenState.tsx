'use client';

import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

interface ForbiddenStateProps {
  title?: string;
  message?: string;
  fallbackPath?: string;
}

export function ForbiddenState({
  title = '403 — Access Restricted',
  message = 'Your current role does not have permission to view this workspace.',
  fallbackPath = '/',
}: ForbiddenStateProps) {
  const router = useRouter();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 rounded-full bg-destructive/10 p-4 text-destructive">
        <ShieldAlert className="h-10 w-10" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button className="mt-6" variant="outline" onClick={() => router.replace(fallbackPath)}>
        Return to Workspace
      </Button>
    </div>
  );
}
