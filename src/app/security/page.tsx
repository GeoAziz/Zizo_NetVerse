"use client";

import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/shared/PageHeader';
import MonitoringStrip from '@/components/shared/MonitoringStrip';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldAlert, Map, Bell, ChevronRight } from 'lucide-react';

const securityDestinations = [
  { href: '/threat-intelligence', title: 'Threat Intelligence', desc: 'Curated profiles and external threat indicators.', icon: ShieldAlert },
  { href: '/threat-map', title: 'Threat Map', desc: 'Global threat markers with observed vs. approximate geo provenance.', icon: Map },
  { href: '/alerts', title: 'Security Alerts', desc: 'Deduplicated alert history and read-only evidence inspection.', icon: Bell },
];

export default function SecurityOverviewPage() {
  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="Security Overview"
          description="Threat awareness, intelligence feeds, and security alert posture (Read-Only)."
          icon={ShieldAlert}
        />
        <MonitoringStrip />
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Active Security Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-muted-foreground">Unavailable</div>
              <p className="text-xs text-muted-foreground">Alert history endpoint not connected</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Confirmed Incidents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-muted-foreground">Unavailable</div>
              <p className="text-xs text-muted-foreground">No verified incident source integrated</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Threat Intel Feeds</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-cyan-300">Curated Profiles</div>
              <p className="text-xs text-muted-foreground">Firestore profiles available</p>
            </CardContent>
          </Card>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {securityDestinations.map((d) => (
            <Link key={d.href} href={d.href}>
              <Card className="h-full hover:border-primary/60 transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <d.icon className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base">{d.title}</CardTitle>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <CardDescription>{d.desc}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
