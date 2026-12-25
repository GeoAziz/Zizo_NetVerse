'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePlatformAdmin, PlatformAdminWorkspaceId } from '@/contexts/PlatformAdminContext';
import { CRYPTO_KEYS, PLATFORM_SLOS, PLATFORM_JOURNEYS, PORTFOLIO_EXPERIENCES } from '@/lib/platformAdminDemoData';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';
import { Lock, ShieldAlert, CheckCircle2, RotateCcw, Plus } from 'lucide-react';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center bg-[#04070e] text-xs text-slate-400">Loading 3D Earth…</div>,
});

const GLOBE_SITES: GlobeSite[] = [
  { id: 'site-nbo', code: 'NBO-01', name: 'Nairobi Hub', region: 'AF-EAST', lat: -1.29, lon: 36.82, status: 'degraded', loss: '4.8%', sensors: 4 },
  { id: 'site-fra', code: 'FRA-01', name: 'Frankfurt Core', region: 'EU-CENTRAL', lat: 50.11, lon: 8.68, status: 'healthy', loss: '0.01%', sensors: 8 },
  { id: 'site-sin', code: 'SIN-01', name: 'Singapore Edge', region: 'AP-SOUTH', lat: 1.35, lon: 103.82, status: 'healthy', loss: '0.0%', sensors: 6 },
];

export default function PlatformAdminWorkspaceRouter({ workspace }: { workspace: PlatformAdminWorkspaceId }) {
  const {
    tenants,
    registerTenant,
    jitSessions,
    revokeJit,
    breakGlass,
    terminateBreakGlass,
    finops,
    applyFinops,
    auditChain,
    tamperBlock,
    resetAuditChain,
    selectEntity,
  } = usePlatformAdmin();

  const [newTenantName, setNewTenantName] = useState('');

  switch (workspace) {
    case 'command':
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Managed Tenants</div>
              <div className="mt-1 font-mono text-xl font-semibold text-rose-300">{tenants.length}</div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Active JIT Sessions</div>
              <div className="mt-1 font-mono text-xl font-semibold text-amber-300">
                {jitSessions.filter((j) => j.status === 'active').length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Break-Glass Active</div>
              <div className="mt-1 font-mono text-xl font-semibold text-red-400">
                {breakGlass.filter((b) => b.status === 'active').length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
              <div className="text-[11px] text-slate-400">Verified Journeys</div>
              <div className="mt-1 font-mono text-xl font-semibold text-emerald-400">
                {PLATFORM_JOURNEYS.filter((j) => j.status === 'Verified').length}/{PLATFORM_JOURNEYS.length}
              </div>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5 xl:col-span-2">
              <div className="mb-2 text-xs font-semibold text-slate-200">Global Platform Footprint</div>
              <div className="h-64 overflow-hidden rounded bg-[#04070e]">
                <CesiumGlobe
                  sites={GLOBE_SITES}
                  arcs={[['site-fra', 'site-nbo', 'degraded'], ['site-fra', 'site-sin', 'healthy']]}
                  focusSiteId="all"
                  viewMode="globe"
                  layers={{ sites: true, arcs: true, sensors: true, labels: true }}
                  onSelectSite={(s) => selectEntity({ type: 'site', id: s.id, label: `${s.code} · ${s.name}`, data: { status: s.status, loss: s.loss } })}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3.5 text-xs">
              <div className="font-semibold uppercase tracking-wider text-slate-300">Active SLO Posture</div>
              {PLATFORM_SLOS.map((s) => (
                <div key={s.id} className="rounded border border-slate-400/10 bg-[#070c16] p-3">
                  <div className="flex justify-between font-mono">
                    <span className="text-rose-300">{s.id}</span>
                    <span className="text-emerald-300">{s.actualPct}% / {s.targetPct}%</span>
                  </div>
                  <div className="mt-1 font-medium text-slate-100">{s.name}</div>
                  <div className="mt-1 font-mono text-[11px] text-slate-400">p95: {s.p95Ms}ms · Budget: {s.errorBudgetPct}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 'globe':
      return (
        <div className="h-[500px] overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f] p-2">
          <CesiumGlobe
            sites={GLOBE_SITES}
            arcs={[['site-fra', 'site-nbo', 'degraded'], ['site-fra', 'site-sin', 'healthy']]}
            focusSiteId="all"
            viewMode="globe"
            layers={{ sites: true, arcs: true, sensors: true, labels: true }}
            onSelectSite={(s) => selectEntity({ type: 'site', id: s.id, label: `${s.code} · ${s.name}`, data: { status: s.status, loss: s.loss } })}
          />
        </div>
      );

    case 'portfolio':
      return (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {PORTFOLIO_EXPERIENCES.map((exp) => (
            <div key={exp.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="flex justify-between font-mono">
                <span className="text-rose-300">{exp.id}</span>
                <span className="text-emerald-300">{exp.status}</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{exp.name}</div>
              <div className="mt-1 font-mono text-slate-400">Route: {exp.route} · SLO: {exp.slo}</div>
            </div>
          ))}
        </div>
      );

    case 'tenants':
      return (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTenantName.trim()) return;
              registerTenant(newTenantName.trim(), 'Enterprise', 'EU-CENTRAL');
              setNewTenantName('');
            }}
            className="flex gap-2 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs"
          >
            <input
              type="text"
              value={newTenantName}
              onChange={(e) => setNewTenantName(e.target.value)}
              placeholder="Register new tenant organization..."
              className="flex-1 rounded border border-slate-400/20 bg-[#04070e] px-3 py-1.5 text-slate-100"
            />
            <button type="submit" className="inline-flex items-center gap-1 rounded bg-rose-600 px-3 py-1.5 font-medium text-white hover:bg-rose-500">
              <Plus className="h-3.5 w-3.5" /> Register Tenant
            </button>
          </form>

          <div className="grid gap-3 md:grid-cols-3">
            {tenants.map((t) => (
              <div
                key={t.id}
                onClick={() => selectEntity({ type: 'tenant', id: t.id, label: t.name, data: { tier: t.tier, region: t.region, status: t.status } })}
                className="cursor-pointer rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs hover:border-rose-400/40"
              >
                <div className="flex justify-between font-mono">
                  <span className="text-rose-300">{t.id}</span>
                  <span className="uppercase text-emerald-300">{t.status}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{t.name}</div>
                <div className="mt-1 font-mono text-slate-400">{t.tier} · {t.region} · ${t.monthlySpend.toLocaleString()}/mo</div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'identity':
      return (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
            <h2 className="mb-3 font-semibold uppercase tracking-wider text-slate-300">Scope-Bound JIT Sessions</h2>
            <div className="space-y-2">
              {jitSessions.map((j) => (
                <div key={j.requestId} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-400/10 bg-[#070c16] p-3">
                  <div>
                    <span className="font-mono text-rose-300">{j.requestId}</span> · <span className="font-semibold text-slate-100">{j.actor}</span>
                    <div className="mt-0.5 text-slate-400">{j.scope} · TTL {j.ttl} · Ref {j.ticketRef}</div>
                  </div>
                  {j.status === 'active' ? (
                    <button type="button" onClick={() => revokeJit(j.requestId)} className="rounded bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-500">
                      Revoke Immediately
                    </button>
                  ) : (
                    <span className="font-mono uppercase text-slate-400">{j.status}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-red-500/25 bg-[#0a111f] p-4 text-xs">
            <h2 className="mb-3 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-red-300">
              <ShieldAlert className="h-4 w-4" /> Break-Glass Emergency Sessions
            </h2>
            {breakGlass.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-400/10 bg-[#070c16] p-3">
                <div>
                  <span className="font-mono text-red-300">{b.id}</span> · <span className="text-slate-100">{b.scopeTarget}</span>
                  <div className="mt-0.5 text-slate-400">Actor: {b.actor} · {b.ticketRef} · {b.reviewStatus}</div>
                </div>
                {b.status === 'active' ? (
                  <button type="button" onClick={() => terminateBreakGlass(b.id)} className="rounded bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-500">
                    Terminate Break-Glass
                  </button>
                ) : (
                  <span className="font-mono uppercase text-emerald-300">Terminated</span>
                )}
              </div>
            ))}
          </div>
        </div>
      );

    case 'crypto':
      return (
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
            <Lock className="h-3.5 w-3.5" /> Zero Secret Exposure — Metadata Only
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {CRYPTO_KEYS.map((k) => (
              <div key={k.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
                <div className="font-mono text-rose-300">{k.id} · {k.algo}</div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{k.alias}</div>
                <div className="mt-1 font-mono text-slate-400">Rotation in {k.rotationDays}d · Status: {k.status}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'finops':
      return (
        <div className="space-y-3">
          {finops.map((f) => (
            <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div>
                <div className="font-mono text-rose-300">{f.id} · {f.region}</div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{f.title}</div>
                <div className="mt-1 font-mono text-emerald-300">Est. Savings: ${f.savings}/mo · Carbon: {f.carbonSaved}</div>
              </div>
              {f.status !== 'Applied' ? (
                <button type="button" onClick={() => applyFinops(f.id)} className="rounded bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500">
                  Approve &amp; Apply
                </button>
              ) : (
                <span className="rounded bg-emerald-500/15 px-2.5 py-1 font-mono text-emerald-300">APPLIED</span>
              )}
            </div>
          ))}
        </div>
      );

    case 'compliance':
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-xs">
            <span className="font-semibold text-slate-200">SHA-256 Hash-Chain Visualizer &amp; Tamper Detection Lab</span>
            <button type="button" onClick={resetAuditChain} className="inline-flex items-center gap-1 rounded border border-slate-400/20 bg-[#04070e] px-2.5 py-1 text-slate-200">
              <RotateCcw className="h-3 w-3" /> Restore Chain
            </button>
          </div>
          <div className="space-y-2">
            {auditChain.map((b) => (
              <div
                key={b.seq}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3.5 text-xs ${
                  b.tampered ? 'border-red-500/50 bg-red-500/10' : 'border-slate-400/15 bg-[#0a111f]'
                }`}
              >
                <div className="font-mono">
                  <div className="text-rose-300">#{b.seq} · {b.action} ({b.target})</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">prev: {b.prevHash} → hash: {b.hash}</div>
                </div>
                {!b.tampered ? (
                  <button type="button" onClick={() => tamperBlock(b.seq)} className="rounded border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-amber-200">
                    Simulate Tamper
                  </button>
                ) : (
                  <span className="font-mono font-bold text-red-400">TAMPER DETECTED</span>
                )}
              </div>
            ))}
          </div>
        </div>
      );

    case 'journeys':
      return (
        <div className="grid gap-3 md:grid-cols-2">
          {PLATFORM_JOURNEYS.map((j) => (
            <div key={j.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="flex justify-between font-mono">
                <span className="text-rose-300">{j.id}</span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {j.status}
                </span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{j.title}</div>
              <div className="mt-1 font-mono text-slate-400">Evidence items: {j.evidenceCount}</div>
            </div>
          ))}
        </div>
      );

    default:
      return (
        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-5 text-xs">
          <div className="font-mono uppercase text-rose-300">Platform Governance · {workspace}</div>
          <h2 className="mt-1 text-base font-semibold text-slate-100">Active Policy &amp; Control Posture</h2>
          <p className="mt-1 text-slate-400">
            All platform controls, separation-of-duties (SoD) gates, and evidence-linked audit trails are active for this workspace.
          </p>
        </div>
      );
  }
}
