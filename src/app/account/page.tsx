'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/shared/PageHeader';
import MonitoringStrip from '@/components/shared/MonitoringStrip';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Palette } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function AccountPage() {
  const { user, role } = useAuth();
  const [requested, setRequested] = useState(false);

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="Viewer Account & Access"
          description="Manage your session role, display preferences, and analyst elevation requests."
          icon={Users}
        />
        <MonitoringStrip />

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Current Role & Permissions</CardTitle>
              <CardDescription>{user?.email || 'Demo Session'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                You are signed in with <span className="font-mono text-cyan-400">{role || 'viewer'}</span> permissions (read-only).
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRequested(true)}
                disabled={requested}
              >
                {requested ? 'Analyst Access Requested ✓' : 'Request Analyst Access'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Palette className="h-4 w-4 text-cyan-400" />
                Appearance & Accessibility
              </CardTitle>
              <CardDescription>Theme, density, reduced motion, and high-contrast controls.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="default">
                <Link href="/settings">Open Preferences →</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
