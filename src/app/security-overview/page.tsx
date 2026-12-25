'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/shared/PageHeader';
import MonitoringStrip from '@/components/shared/MonitoringStrip';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import InspectionDrawer, { type InspectionEntity } from '@/components/shared/InspectionDrawer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShieldAlert, BotMessageSquare, Map, ChevronRight, Database, Cpu } from 'lucide-react';
import {
  VIEWER_ALERTS,
  VIEWER_DEVICES,
  VIEWER_FEEDS,
  VIEWER_INDICATORS,
  VIEWER_DATASET_ID,
  alertToInspectionEntity,
} from '@/lib/viewerFixtures';

export default function SecurityOverviewPage() {
  const [inspectedEntity, setInspectedEntity] = useState<InspectionEntity | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openAlerts = VIEWER_ALERTS.filter((a) => a.status !== 'resolved');
  const criticalCount = openAlerts.filter((a) => a.severity === 'critical').length;
  const matchedIocs = VIEWER_INDICATORS.filter((i) => i.localMatch).length;

  const inspectAlert = (alert: (typeof VIEWER_ALERTS)[number]) => {
    setInspectedEntity(alertToInspectionEntity(alert));
    setDrawerOpen(true);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="mb-2 flex items-center gap-2">
          <ProvenanceBadge mode="DEMO" label="DEMO · VIEWER FIXTURES" />
        </div>
        <PageHeader
          title="Security Overview"
          description="Aggregated organizational security posture, feed provenance, and read-only alert awareness."
          icon={ShieldAlert}
        />

        <MonitoringStrip />

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-mono">Posture Status</CardDescription>
              <CardTitle className="text-2xl text-emerald-400">Guarded · 84/100</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Dataset <span className="font-mono">{VIEWER_DATASET_ID}</span> · Read-only telemetry
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-mono">Active Security Alerts</CardDescription>
              <CardTitle className="text-2xl text-amber-400">
                {openAlerts.length}{' '}
                <span className="text-xs font-mono text-red-400">({criticalCount} Critical)</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <Link href="/alerts" className="text-cyan-400 hover:underline">
                Open Security Alerts →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-mono">Observed Endpoints</CardDescription>
              <CardTitle className="text-2xl">{VIEWER_DEVICES.length}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <Link href="/device-inspector" className="text-cyan-400 hover:underline">
                Inspect Device Inventory →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-mono">Local IOC Matches</CardDescription>
              <CardTitle className="text-2xl text-cyan-300">
                {matchedIocs} <span className="text-xs font-mono text-muted-foreground">/ {VIEWER_INDICATORS.length} tracked</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <Link href="/threat-intelligence" className="text-cyan-400 hover:underline">
                View Threat Intelligence →
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Main 2-column grid: Recent Alerts + Feed Health */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base">Priority Alert Awareness</CardTitle>
                <CardDescription>Select any alert to open its read-only dossier.</CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/alerts">View All</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {openAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => inspectAlert(alert)}
                  className="w-full text-left rounded-lg border border-border bg-card/60 hover:border-cyan-500/50 p-3 transition flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-muted-foreground">{alert.id}</span>
                      <Badge
                        variant={alert.severity === 'critical' ? 'destructive' : 'outline'}
                        className="uppercase text-[10px]"
                      >
                        {alert.severity}
                      </Badge>
                      <span className="text-[11px] font-mono text-muted-foreground">{alert.classification}</span>
                    </div>
                    <p className="text-sm font-medium text-foreground truncate">{alert.title}</p>
                    <p className="text-xs font-mono text-muted-foreground truncate">
                      {alert.source} → {alert.target}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground shrink-0">{alert.timestamp}</span>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="h-4 w-4 text-cyan-400" />
                Telemetry & Feed Provenance
              </CardTitle>
              <CardDescription>Distinguishes observed feeds from simulated POC sources.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-border rounded-md border border-border">
                {VIEWER_FEEDS.map((feed) => (
                  <div key={feed.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                    <div>
                      <p className="font-medium text-foreground">{feed.name}</p>
                      <p className="text-muted-foreground">{feed.category}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-muted-foreground">{feed.freshness}</span>
                      <Badge variant="outline" className="uppercase text-[10px]">
                        {feed.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Workspace Sub-destinations */}
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              href: '/threat-intelligence',
              title: 'Threat Intelligence',
              desc: 'Curated profiles, external indicators, and local observation matches.',
              icon: ShieldAlert,
            },
            {
              href: '/threat-map',
              title: 'Global Threat Map',
              desc: 'Interactive geographic distribution of threat activity and clusters.',
              icon: Map,
            },
            {
              href: '/ai-lab',
              title: 'AI Assistance',
              desc: 'Read-only analytical explanation with strict provenance separation.',
              icon: BotMessageSquare,
            },
          ].map((dest) => (
            <Link key={dest.href} href={dest.href}>
              <Card className="h-full hover:border-cyan-500/50 transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <dest.icon className="h-4 w-4 text-cyan-400" />
                    <CardTitle className="text-sm">{dest.title}</CardTitle>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-xs">{dest.desc}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <InspectionDrawer entity={inspectedEntity} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </AppLayout>
  );
}
