'use client';

import React from 'react';
import { VIEWER_ADVISORIES, VIEWER_SERVICES } from '@/lib/viewerDemoData';

export default function ViewerAwarenessView() {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">Active Advisories &amp; Maintenance</h2>
        <div className="space-y-2.5 text-xs">
          {VIEWER_ADVISORIES.map((adv) => (
            <div key={adv.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-400/10 bg-[#070c16] p-3">
              <div>
                <div className="font-mono text-emerald-300">{adv.id} · {adv.region}</div>
                <div className="mt-0.5 font-semibold text-slate-100">{adv.title}</div>
                <div className="mt-0.5 text-slate-400">{adv.impact}</div>
              </div>
              <div className="text-right font-mono text-[11px]">
                <div className="text-amber-300">{adv.window}</div>
                <div className="uppercase text-slate-400">{adv.status}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">Service SLA Commitments</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {VIEWER_SERVICES.map((svc) => (
            <div key={svc.id} className="rounded border border-slate-400/10 bg-[#070c16] p-3 text-xs">
              <div className="flex justify-between font-semibold text-slate-100">
                <span>{svc.name}</span>
                <span className="font-mono text-emerald-400">{svc.slaPct}% SLA</span>
              </div>
              <div className="mt-1 text-slate-400">{svc.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
