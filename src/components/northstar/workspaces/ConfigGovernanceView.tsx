'use client';

import React, { useState } from 'react';
import { useNorthstar } from '@/contexts/NorthstarContext';

type ConfigStatus = 'drift' | 'review_pending' | 'compliant';
type ConfigRecord = {
  id: string;
  name: string;
  scope: string;
  site_id: string;
  version: string;
  status: ConfigStatus;
  approval: string;
  changeTicket: string | null;
  updated: string;
  author: string;
  auditId: string;
  validation: string;
  diff: string[];
};

const CONFIGS: ConfigRecord[] = [
  {
    id: 'cfg-nbo-bgp-04',
    name: 'NBO-01 BGP Export Route-Map v4',
    scope: 'dev-nbo-cr01 (site-nbo)',
    site_id: 'site-nbo',
    version: 'rev 4.2 (expected 4.1)',
    status: 'drift',
    approval: 'Unapproved Drift',
    changeTicket: null,
    updated: '62m ago',
    author: 'automation-sync',
    auditId: 'aud-02',
    validation: 'WARNING — AS-path prepend removed and keepalive timer shortened without a change ticket.',
    diff: [
      'policy-options route-map RM-FRA-EXPORT {',
      '-   set as-path prepend 65010 65010;',
      '-   bgp timers keepalive 30 holdtime 90;',
      '+   bgp timers keepalive 5 holdtime 15;',
      '+   set local-preference 250;',
      '}',
    ],
  },
  {
    id: 'cfg-sin-ecmp-02',
    name: 'SIN-01 ECMP Transit Weighting',
    scope: 'dev-sin-tr01 (site-sin)',
    site_id: 'site-sin',
    version: 'rev 2.3 (draft)',
    status: 'review_pending',
    approval: 'Pending Peer Review',
    changeTicket: 'CHG-9218',
    updated: '40m ago',
    author: 'S. Patel',
    auditId: 'aud-05',
    validation: 'PASS — Syntax validated. Awaiting second-administrator approval.',
    diff: ['router bgp 65010 {', '-   maximum-paths 2 weighted fra=80 backup=20;', '+   maximum-paths 2 weighted fra=60 backup=40;', '}'],
  },
  {
    id: 'cfg-fra-qos-01',
    name: 'FRA-01 Core QoS Shaping Policy',
    scope: 'dev-fra-cr01 (site-fra)',
    site_id: 'site-fra',
    version: 'rev 1.8',
    status: 'compliant',
    approval: 'Approved',
    changeTicket: 'CHG-9088',
    updated: '4d ago',
    author: 'R. Alvarez',
    auditId: 'aud-09',
    validation: 'PASS — Matched golden baseline checksum.',
    diff: ['class-map CORE-CRITICAL match dscp ef cs6 (no drift)'],
  },
  {
    id: 'cfg-iad-acl-03',
    name: 'IAD-01 Cloud Gateway Egress ACL',
    scope: 'dev-iad-gw01 (site-iad)',
    site_id: 'site-iad',
    version: 'rev 3.1',
    status: 'compliant',
    approval: 'Approved',
    changeTicket: 'CHG-9190',
    updated: '6h ago',
    author: 'R. Alvarez',
    auditId: 'aud-08',
    validation: 'PASS — Verified compliant after remediation.',
    diff: ['ip access-list extended EGRESS-GUARD (verified baseline)'],
  },
  {
    id: 'cfg-global-tls-09',
    name: 'Global Mgmt TLS 1.3 Baseline',
    scope: 'All Northstar Sites',
    site_id: 'all',
    version: 'rev 9.0',
    status: 'compliant',
    approval: 'Enforced',
    changeTicket: 'CHG-8901',
    updated: '12d ago',
    author: 'Security Governance',
    auditId: 'aud-10',
    validation: 'PASS — Managed devices enforce TLS 1.3 management channels.',
    diff: ['management-plane tls min-version 1.3 (global policy)'],
  },
  {
    id: 'cfg-lon-bgp-02',
    name: 'LON-01 LINX Peering Filter',
    scope: 'dev-lon-gw01 (site-lon)',
    site_id: 'site-lon',
    version: 'rev 2.1',
    status: 'compliant',
    approval: 'Approved',
    changeTicket: 'CHG-9142',
    updated: '7d ago',
    author: 'M. Chen',
    auditId: 'aud-11',
    validation: 'PASS — RPKI ROA validation enabled on all peers.',
    diff: ['route-policy LINX-IN rpki-check strict (no drift)'],
  },
];

const STATUS_LABELS: Record<ConfigStatus, string> = {
  drift: 'Drift',
  review_pending: 'Review Pending',
  compliant: 'Compliant',
};

export default function ConfigGovernanceView() {
  const { focusSiteId, selectEntity } = useNorthstar();
  const [filter, setFilter] = useState<'all' | ConfigStatus>('all');
  const [pendingConfirmId, setPendingConfirmId] = useState<string | null>(null);
  const [restoredIds, setRestoredIds] = useState<string[]>([]);
  const [diffModalCfg, setDiffModalCfg] = useState<ConfigRecord | null>(null);

  const items = CONFIGS.filter((config) => {
    if (focusSiteId !== 'all' && config.site_id !== 'all' && config.site_id !== focusSiteId) return false;
    return filter === 'all' || config.status === filter;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter configuration records">
          {(['all', 'drift', 'review_pending', 'compliant'] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
              className={`rounded-md px-2.5 py-1 text-[11px] ${
                filter === status
                  ? 'bg-cyan-400/20 text-cyan-300'
                  : 'border border-slate-400/15 bg-[#0c1320] text-slate-400 hover:text-slate-200'
              }`}
            >
              {status === 'all' ? 'All Policies' : STATUS_LABELS[status]}
            </button>
          ))}
        </div>
        <span className="rounded border border-amber-400/20 bg-amber-400/5 px-2 py-1 text-[10px] text-amber-200">
          Read-only reference data · actions are demo-only
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-400/15 bg-[#0c1320]">
        <table className="w-full min-w-[940px] text-left text-xs">
          <thead className="border-b border-slate-400/15 bg-[#111a2b] text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-3 py-2.5">Configuration</th>
              <th className="px-3 py-2.5">Scope</th>
              <th className="px-3 py-2.5">Version</th>
              <th className="px-3 py-2.5">Status / Approval</th>
              <th className="px-3 py-2.5">Ticket</th>
              <th className="px-3 py-2.5">Audit Ref</th>
              <th className="px-3 py-2.5">Updated</th>
              <th className="px-3 py-2.5">Review</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400/10">
            {items.length ? items.map((config) => {
              const isRestored = restoredIds.includes(config.id);
              const isConfirming = pendingConfirmId === config.id;
              return (
                <tr key={config.id} className="hover:bg-white/[0.03]">
                  <td className="px-3 py-2.5">
                    <button type="button" onClick={() => selectEntity({ type: 'config', id: config.id, label: config.name, data: { ...config } })} className="text-left">
                      <strong className="text-slate-200">{config.name}</strong>
                      <span className="mt-0.5 block font-mono text-[10px] text-cyan-300">{config.id}</span>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-slate-300">{config.scope}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-300">{config.version}</td>
                  <td className="px-3 py-2.5">
                    <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${config.status === 'drift' ? 'bg-red-500/15 text-red-300' : config.status === 'review_pending' ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                      {isRestored ? 'Restore staged · demo' : STATUS_LABELS[config.status]}
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-500">{config.approval}</span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-400">{config.changeTicket || '—'}</td>
                  <td className="px-3 py-2.5 font-mono text-cyan-300">{config.auditId}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-400">{config.updated}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => setDiffModalCfg(config)} className="rounded border border-slate-400/20 px-2 py-1 text-[10px] text-slate-300 hover:bg-white/5">View Diff</button>
                      {config.status === 'drift' && !isRestored && (
                        isConfirming ? (
                          <>
                            <button type="button" onClick={() => { setRestoredIds((current) => [...current, config.id]); setPendingConfirmId(null); }} className="rounded bg-amber-500/20 px-2 py-1 text-[10px] text-amber-200 hover:bg-amber-500/30">Stage</button>
                            <button type="button" onClick={() => setPendingConfirmId(null)} className="text-[10px] text-slate-400 hover:text-slate-200">Cancel</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setPendingConfirmId(config.id)} className="rounded border border-amber-400/25 px-2 py-1 text-[10px] text-amber-200 hover:bg-amber-400/10">Stage Restore</button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              );
            }) : (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-xs text-slate-500">No policies match this status and site filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {diffModalCfg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configuration Diff"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setDiffModalCfg(null)}
        >
          <div className="w-full max-w-2xl rounded-xl border border-slate-400/20 bg-[#0c1320] p-4 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 border-b border-slate-400/15 pb-2.5">
              <div>
                <div className="font-mono text-xs text-cyan-400">{diffModalCfg.id} · {diffModalCfg.version}</div>
                <h2 className="mt-1 text-sm font-semibold text-slate-100">{diffModalCfg.name}</h2>
                <p className="mt-1 text-xs text-slate-400">{diffModalCfg.validation}</p>
              </div>
              <button type="button" onClick={() => setDiffModalCfg(null)} className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-white/5">Close</button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-md border border-slate-400/15 bg-[#05080f] p-3 font-mono text-[11px] leading-relaxed">
              {diffModalCfg.diff.map((line, index) => (
                <span key={`${index}-${line}`} className={`block ${line.startsWith('-') ? 'text-red-400' : line.startsWith('+') ? 'text-emerald-400' : 'text-slate-400'}`}>{line}</span>
              ))}
            </pre>
            <p className="mt-2 text-[10px] text-amber-200">Demonstration diff only. No device configuration is changed from this screen.</p>
          </div>
        </div>
      )}
    </div>
  );
}
