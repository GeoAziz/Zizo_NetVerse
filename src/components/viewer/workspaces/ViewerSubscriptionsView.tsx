'use client';

import React from 'react';
import { useViewer } from '@/contexts/ViewerContext';

export default function ViewerSubscriptionsView() {
  const { subscriptions, toggleSubscription } = useViewer();

  return (
    <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
        Alert &amp; Advisory Subscriptions
      </h2>
      <div className="space-y-2.5 text-xs">
        {subscriptions.map((sub) => (
          <div key={sub.id} className="flex items-center justify-between rounded border border-slate-400/10 bg-[#070c16] px-4 py-3">
            <div>
              <div className="font-semibold text-slate-100">{sub.name}</div>
              <div className="mt-0.5 font-mono text-[11px] uppercase text-slate-400">
                {sub.kind} · Channel: {sub.channel}
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSubscription(sub.id)}
              className={`rounded-full px-3 py-1 font-mono text-[11px] ${
                sub.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {sub.enabled ? 'SUBSCRIBED' : 'PAUSED'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
