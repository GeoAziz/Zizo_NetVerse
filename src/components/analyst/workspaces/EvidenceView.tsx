'use client';

import React, { useState } from 'react';
import { useAnalyst } from '@/contexts/AnalystContext';
import { ShieldCheck, Lock, Loader2 } from 'lucide-react';

export default function EvidenceView() {
  const { evidence, findings, verifyEvidenceHash, selectEntity } = useAnalyst();
  const [tab, setTab] = useState<'evidence' | 'findings'>('evidence');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const handleVerify = (id: string) => {
    setVerifyingId(id);
    setTimeout(() => {
      verifyEvidenceHash(id);
      setVerifyingId(null);
    }, 650);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => setTab('evidence')}
            className={`rounded-md border px-3 py-1.5 ${
              tab === 'evidence' ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200' : 'border-slate-400/15 bg-[#0a111f] text-slate-400'
            }`}
          >
            Evidence Vault ({evidence.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('findings')}
            className={`rounded-md border px-3 py-1.5 ${
              tab === 'findings' ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200' : 'border-slate-400/15 bg-[#0a111f] text-slate-400'
            }`}
          >
            Verified Findings ({findings.length})
          </button>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300">
          <Lock className="h-3 w-3" />
          Read-Only Chain of Custody
        </span>
      </div>

      {tab === 'evidence' ? (
        <div className="space-y-3">
          {evidence.map((ev) => (
            <div
              key={ev.id}
              onClick={() => selectEntity({ type: 'evidence', id: ev.id, label: ev.title, data: { sha256: ev.sha256, legalHold: ev.legalHold } })}
              className="cursor-pointer rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 hover:border-cyan-400/35"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-cyan-300">{ev.id}</span>
                  <span className="text-sm font-medium text-slate-100">{ev.title}</span>
                  {ev.legalHold && (
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">LEGAL HOLD</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleVerify(ev.id);
                  }}
                  disabled={ev.verified || verifyingId === ev.id}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs ${
                    ev.verified
                      ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                  }`}
                >
                  {verifyingId === ev.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {ev.verified ? 'SHA-256 Verified' : verifyingId === ev.id ? 'Verifying...' : 'Verify Hash'}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-400">{ev.summary}</p>
              <div className="mt-2 font-mono text-[11px] text-slate-500">SHA-256: {ev.sha256}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {findings.map((f) => (
            <div key={f.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-cyan-300">{f.id}</span>
                <span className="font-mono text-xs text-emerald-300">{Math.round(f.confidence * 100)}% confidence</span>
              </div>
              <h3 className="mt-1 text-sm font-semibold text-slate-100">{f.title}</h3>
              <p className="mt-1 text-xs text-slate-400">{f.summary}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
