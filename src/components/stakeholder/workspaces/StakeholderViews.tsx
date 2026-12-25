'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useStakeholder, StakeholderWorkspaceId } from '@/contexts/StakeholderContext';
import {
  STAKEHOLDER_ORG,
  INITIAL_ENGAGEMENTS,
  STAKEHOLDER_SERVICES,
  STAKEHOLDER_PROCUREMENT,
  STAKEHOLDER_RISKS,
  STAKEHOLDER_AUDIT,
} from '@/lib/stakeholderDemoData';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';
import { CheckCircle2, ArrowUpRight } from 'lucide-react';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center bg-[#04070e] text-xs text-slate-400">Loading 3D Earth…</div>,
});

const GLOBE_SITES: GlobeSite[] = [
  { id: 'site-nbo', code: 'NBO-01', name: 'Nairobi Hub', region: 'AF-EAST', lat: -1.29, lon: 36.82, status: 'degraded', loss: '4.8%', sensors: 4 },
  { id: 'site-fra', code: 'FRA-01', name: 'Frankfurt Core', region: 'EU-CENTRAL', lat: 50.11, lon: 8.68, status: 'healthy', loss: '0.01%', sensors: 8 },
  { id: 'site-sin', code: 'SIN-01', name: 'Singapore Edge', region: 'AP-SOUTH', lat: 1.35, lon: 103.82, status: 'healthy', loss: '0.0%', sensors: 6 },
];

const GLOBE_ARCS: Array<[string, string, 'degraded' | 'healthy']> = [
  ['site-fra', 'site-nbo', 'degraded'],
  ['site-fra', 'site-sin', 'healthy'],
];

export default function StakeholderWorkspaceRouter({ workspace }: { workspace: StakeholderWorkspaceId }) {
  const { workflows, approveWorkflow, selectEntity, navigateTo } = useStakeholder();
  const pendingCount = workflows.filter((w) => w.status === 'pending').length;

  switch (workspace) {
    case 'home':
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Active Engagements</div>
              <div className="mt-1 font-mono text-xl font-semibold text-amber-300">{INITIAL_ENGAGEMENTS.length}</div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Pending Approvals</div>
              <div className="mt-1 font-mono text-xl font-semibold text-red-400">{pendingCount}</div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Aggregate SLA</div>
              <div className="mt-1 font-mono text-xl font-semibold text-emerald-400">99.45%</div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Annual Contract</div>
              <div className="mt-1 font-mono text-xl font-semibold text-cyan-300">$2.4M</div>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5 xl:col-span-2">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Global Strategic Footprint</span>
                <button type="button" onClick={() => navigateTo('globe')} className="inline-flex items-center gap-1 text-amber-300 hover:underline">
                  Expand <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
              <div className="h-64 overflow-hidden rounded bg-[#04070e]">
                <CesiumGlobe
                  sites={GLOBE_SITES}
                  arcs={GLOBE_ARCS}
                  focusSiteId="all"
                  viewMode="globe"
                  layers={{ sites: true, arcs: true, sensors: true, labels: true }}
                  onSelectSite={(s) => selectEntity({ type: 'site', id: s.id, label: `${s.code} · ${s.name}`, data: { status: s.status, loss: s.loss } })}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold uppercase tracking-wider text-slate-300">Executive Approvals</span>
                <button type="button" onClick={() => navigateTo('workflows')} className="text-amber-300 hover:underline">View All</button>
              </div>
              {workflows.map((wf) => (
                <div key={wf.id} className="rounded border border-slate-400/10 bg-[#070c16] p-2.5">
                  <div className="flex justify-between font-mono text-[10px]">
                    <span className="text-amber-300">{wf.id}</span>
                    <span className="uppercase text-slate-400">{wf.status}</span>
                  </div>
                  <div className="mt-1 font-medium text-slate-100">{wf.title}</div>
                  {wf.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => approveWorkflow(wf.id)}
                      className="mt-2 inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Approve
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 'globe':
      return (
        <div className="h-[500px] w-full overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f] p-2">
          <CesiumGlobe
            sites={GLOBE_SITES}
            arcs={GLOBE_ARCS}
            focusSiteId="all"
            viewMode="globe"
            layers={{ sites: true, arcs: true, sensors: true, labels: true }}
            onSelectSite={(s) => selectEntity({ type: 'site', id: s.id, label: `${s.code} · ${s.name}`, data: { status: s.status, loss: s.loss } })}
          />
        </div>
      );

    case 'engagements':
      return (
        <div className="grid gap-3 md:grid-cols-2">
          {INITIAL_ENGAGEMENTS.map((eng) => (
            <div
              key={eng.id}
              onClick={() => selectEntity({ type: 'engagement', id: eng.id, label: eng.title, data: { owner: eng.owner, sla: `${eng.slaCompliancePct}%` } })}
              className="cursor-pointer rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 hover:border-amber-400/40"
            >
              <div className="flex justify-between font-mono text-xs">
                <span className="text-amber-300">{eng.id}</span>
                <span className="uppercase text-slate-400">{eng.status}</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{eng.title}</div>
              <div className="mt-2 font-mono text-xs text-slate-400">
                Owner: {eng.owner} · SLA: {eng.slaCompliancePct}% · Region: {eng.region}
              </div>
            </div>
          ))}
        </div>
      );

    case 'workflows':
      return (
        <div className="space-y-3">
          {workflows.map((wf) => (
            <div key={wf.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div>
                <div className="font-mono text-amber-300">{wf.id} · {wf.stage}</div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{wf.title}</div>
                <div className="mt-1 text-slate-400">Requested by {wf.requestedBy} · Due {wf.due}</div>
              </div>
              {wf.status === 'pending' ? (
                <button
                  type="button"
                  onClick={() => approveWorkflow(wf.id)}
                  className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve Sign-Off
                </button>
              ) : (
                <span className="rounded bg-emerald-500/15 px-2.5 py-1 font-mono uppercase text-emerald-300">Approved</span>
              )}
            </div>
          ))}
        </div>
      );

    case 'services':
      return (
        <div className="grid gap-3 md:grid-cols-3">
          {STAKEHOLDER_SERVICES.map((svc) => (
            <div key={svc.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="font-mono text-amber-300">{svc.id}</div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{svc.name}</div>
              <div className="mt-2 font-mono text-slate-300">Actual: {svc.actualPct}% / Target: {svc.slaPct}%</div>
              <div className="mt-1 font-mono uppercase text-slate-400">{svc.status}</div>
            </div>
          ))}
        </div>
      );

    case 'procurement':
    case 'commercial':
      return (
        <div className="overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f]">
          <div className="border-b border-slate-400/15 bg-[#070c16] px-4 py-2.5 text-xs font-semibold text-slate-200">
            Commercial &amp; Procurement Ledger
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-400/10 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-2">PO</th>
                <th className="px-4 py-2">Vendor</th>
                <th className="px-4 py-2">Item</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10 font-mono">
              {STAKEHOLDER_PROCUREMENT.map((p) => (
                <tr key={p.id} className="hover:bg-white/5">
                  <td className="px-4 py-2 text-amber-300">{p.id}</td>
                  <td className="px-4 py-2 text-slate-200">{p.vendor}</td>
                  <td className="px-4 py-2 text-slate-300">{p.item}</td>
                  <td className="px-4 py-2 text-emerald-300">{p.amount}</td>
                  <td className="px-4 py-2 uppercase text-slate-400">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'risk':
      return (
        <div className="space-y-3">
          {STAKEHOLDER_RISKS.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="font-mono text-red-300">{r.id} · {r.level.toUpperCase()}</div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{r.title}</div>
              <div className="mt-1 text-slate-400">Mitigation: {r.mitigation}</div>
            </div>
          ))}
        </div>
      );

    case 'audit':
      return (
        <div className="space-y-2">
          {STAKEHOLDER_AUDIT.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] px-4 py-3 text-xs">
              <div>
                <span className="font-mono text-amber-300">{a.id}</span> · <span className="text-slate-200">{a.action}</span>
              </div>
              <span className="font-mono text-slate-400">{a.actor} · {a.time}</span>
            </div>
          ))}
        </div>
      );

    default:
      return (
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-5 text-xs">
          <div className="font-mono uppercase text-amber-300">{STAKEHOLDER_ORG.orgId} · {workspace}</div>
          <h2 className="mt-1 text-base font-semibold text-slate-100">{STAKEHOLDER_ORG.name}</h2>
          <p className="mt-1 text-slate-400">
            Tier: {STAKEHOLDER_ORG.tier} · Primary Region: {STAKEHOLDER_ORG.primaryRegion} · Account Lead: {STAKEHOLDER_ORG.accountLead} · SLA Target: {STAKEHOLDER_ORG.slaTarget}
          </p>
        </div>
      );
  }
}
