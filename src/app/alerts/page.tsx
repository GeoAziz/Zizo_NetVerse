'use client';

import React, { useMemo, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/shared/PageHeader';
import MonitoringStrip from '@/components/shared/MonitoringStrip';
import InspectionDrawer, { type InspectionEntity } from '@/components/shared/InspectionDrawer';
import { RoleGuardButton } from '@/components/shared/RoleGuardButton';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  VIEWER_ALERTS,
  alertToInspectionEntity,
  type ViewerAlertRecord,
} from '@/lib/viewerFixtures';

type SortCol = 'severity' | 'title' | 'status';

const SEV_RANK: Record<ViewerAlertRecord['severity'], number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export default function AlertsPage() {
  const { role } = useAuth();
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<string>('all');
  const [status, setStatus] = useState<string>('all');
  const [classification, setClassification] = useState<string>('all');
  const [sortCol, setSortCol] = useState<SortCol>('severity');
  const [sortAsc, setSortAsc] = useState(false);

  const [inspectedEntity, setInspectedEntity] = useState<InspectionEntity | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const classifications = useMemo(
    () => Array.from(new Set(VIEWER_ALERTS.map((a) => a.classification))),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VIEWER_ALERTS.filter((a) => {
      if (severity !== 'all' && a.severity !== severity) return false;
      if (status !== 'all' && a.status !== status) return false;
      if (classification !== 'all' && a.classification !== classification) return false;
      if (
        q &&
        !a.title.toLowerCase().includes(q) &&
        !a.id.toLowerCase().includes(q) &&
        !a.source.toLowerCase().includes(q) &&
        !a.target.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      let cmp = 0;
      if (sortCol === 'severity') cmp = SEV_RANK[a.severity] - SEV_RANK[b.severity];
      else if (sortCol === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortCol === 'status') cmp = a.status.localeCompare(b.status);
      return sortAsc ? cmp : -cmp;
    });
  }, [query, severity, status, classification, sortCol, sortAsc]);

  const toggleSort = (col: SortCol) => {
    if (sortCol === col) setSortAsc((v) => !v);
    else {
      setSortCol(col);
      setSortAsc(col !== 'severity');
    }
  };

  const handleInspect = (alert: ViewerAlertRecord) => {
    setInspectedEntity(alertToInspectionEntity(alert));
    setDrawerOpen(true);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="Security Alerts"
          description="Read-only awareness of security alerts with provenance tags and role-guarded triage actions."
          icon={ShieldAlert}
        />

        <MonitoringStrip />

        {/* Filter Bar */}
        <Card>
          <CardContent className="p-4 flex flex-wrap items-center gap-3">
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by ID, title, source or target..."
              aria-label="Search security alerts"
              className="max-w-xs h-9 text-xs"
            />

            <select
              aria-label="Alert severity filter"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Alert status filter"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              aria-label="Alert classification filter"
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground"
            >
              <option value="all">All Classifications</option>
              {classifications.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <span className="ml-auto text-xs font-mono text-muted-foreground">
              Showing {filtered.length} of {VIEWER_ALERTS.length} alerts
            </span>
          </CardContent>
        </Card>

        {/* Sortable Table */}
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/30 uppercase font-mono text-[11px] text-muted-foreground">
                <tr>
                  <th
                    className="px-4 py-3"
                    aria-sort={sortCol === 'severity' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  >
                    <button type="button" onClick={() => toggleSort('severity')} className="hover:text-foreground">
                      Severity {sortCol === 'severity' ? (sortAsc ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th
                    className="px-4 py-3"
                    aria-sort={sortCol === 'title' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  >
                    <button type="button" onClick={() => toggleSort('title')} className="hover:text-foreground">
                      Alert & Source {sortCol === 'title' ? (sortAsc ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="px-4 py-3">Classification</th>
                  <th
                    className="px-4 py-3"
                    aria-sort={sortCol === 'status' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  >
                    <button type="button" onClick={() => toggleSort('status')} className="hover:text-foreground">
                      Status {sortCol === 'status' ? (sortAsc ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No alerts match the active filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((alert) => (
                    <tr key={alert.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={alert.severity === 'critical' ? 'destructive' : 'outline'}
                            className="uppercase text-[10px]"
                          >
                            {alert.severity}
                          </Badge>
                          <span className="font-mono text-muted-foreground">{alert.id}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleInspect(alert)}
                          className="text-left group"
                        >
                          <div className="font-medium text-foreground group-hover:text-cyan-400 transition-colors">
                            {alert.title}
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground">
                            {alert.source} → {alert.target} · {alert.timestamp}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-muted-foreground">
                        {alert.classification}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap capitalize">
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {alert.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleInspect(alert)}
                            className="rounded-md border border-border px-2.5 py-1 text-xs hover:border-cyan-500/50 hover:text-cyan-300 transition"
                          >
                            Inspect
                          </button>
                          <RoleGuardButton
                            userRole={role || 'viewer'}
                            requiredRoles={['admin', 'analyst']}
                            label="Acknowledge"
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      <InspectionDrawer entity={inspectedEntity} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </AppLayout>
  );
}
