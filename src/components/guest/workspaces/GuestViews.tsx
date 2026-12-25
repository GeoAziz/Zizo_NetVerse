'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useGuest, GuestWorkspaceId } from '@/contexts/GuestContext';
import {
  GUEST_REGIONS,
  GUEST_COMMUNITIES,
  GUEST_ADVISORIES,
  GUEST_OPPORTUNITIES,
  GUEST_PUBLIC_APIS,
  GUEST_TOPICS,
} from '@/lib/guestDemoData';
import type { GlobeSite } from '@/components/northstar/CesiumGlobe';

const CesiumGlobe = dynamic(() => import('@/components/northstar/CesiumGlobe'), {
  ssr: false,
  loading: () => <div className="flex h-72 items-center justify-center bg-[#04070e] text-xs text-slate-400">Loading 3D Earth…</div>,
});

const GLOBE_SITES: GlobeSite[] = GUEST_REGIONS.map((r) => ({
  id: r.id,
  code: r.id,
  name: r.name,
  region: r.id,
  lat: r.lat,
  lon: r.lon,
  status: r.health.includes('Degraded') ? 'degraded' : 'healthy',
  loss: r.health.includes('Degraded') ? '4.8%' : '0.01%',
  sensors: r.pops,
}));

export default function GuestWorkspaceRouter({ workspace }: { workspace: GuestWorkspaceId }) {
  const { selectEntity, followedTopics, toggleTopic, unsubscribeAll, clearGuestData, pushToast } = useGuest();
  const [selectedApiId, setSelectedApiId] = useState(GUEST_PUBLIC_APIS[0].id);
  const [intelTab, setIntelTab] = useState<'advisories' | 'trends' | 'datasets'>('advisories');
  const [trustTab, setTrustTab] = useState<'privacy' | 'passport' | 'verification'>('privacy');
  const [partTab, setPartTab] = useState<'topics' | 'feedback'>('topics');
  const [feedback, setFeedback] = useState('');

  switch (workspace) {
    case 'explore':
      return (
        <div className="space-y-4">
          <div className="h-[380px] overflow-hidden rounded-lg border border-slate-400/15 bg-[#0a111f] p-2">
            <CesiumGlobe
              sites={GLOBE_SITES}
              arcs={[['EU-CENTRAL', 'AF-EAST', 'degraded']]}
              focusSiteId="all"
              viewMode="globe"
              layers={{ sites: true, arcs: true, sensors: true, labels: true }}
              onSelectSite={(s) => selectEntity({ type: 'region', id: s.id, label: s.name, data: { status: s.status, loss: s.loss } })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {GUEST_REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => selectEntity({ type: 'region', id: r.id, label: r.name, data: { health: r.health, pops: r.pops } })}
                className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3 text-left text-xs hover:border-sky-400/40"
              >
                <div className="font-mono font-semibold text-sky-300">{r.id}</div>
                <div className="mt-0.5 text-slate-100">{r.name}</div>
                <div className="mt-1 text-[11px] text-slate-400">{r.health}</div>
              </button>
            ))}
          </div>
        </div>
      );

    case 'communities':
      return (
        <div className="grid gap-3 md:grid-cols-3">
          {GUEST_COMMUNITIES.map((c) => (
            <div key={c.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="font-mono text-sky-300">{c.id} · {c.region}</div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{c.name}</div>
              <div className="mt-1 text-slate-400">{c.topic} · {c.members} members</div>
            </div>
          ))}
        </div>
      );

    case 'intelligence':
      return (
        <div className="space-y-4">
          <div className="flex gap-2 text-xs">
            {(['advisories', 'trends', 'datasets'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setIntelTab(t)}
                className={`rounded-md border px-3 py-1.5 capitalize ${
                  intelTab === t ? 'border-sky-400/40 bg-sky-500/15 text-sky-200' : 'border-slate-400/15 bg-[#0a111f] text-slate-400'
                }`}
              >
                {t === 'advisories' ? 'Advisories' : t === 'trends' ? 'Regional Trends' : 'Public Datasets'}
              </button>
            ))}
          </div>

          {intelTab === 'advisories' && (
            <div className="space-y-3">
              {GUEST_ADVISORIES.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
                  <div className="flex justify-between font-mono">
                    <span className="text-sky-300">{a.id} · {a.region}</span>
                    <span className="uppercase text-amber-300">{a.severity}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-100">{a.title}</div>
                  <p className="mt-1 text-slate-400">{a.summary}</p>
                </div>
              ))}
            </div>
          )}

          {intelTab === 'trends' && (
            <div className="grid gap-3 md:grid-cols-2 text-xs">
              <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
                <div className="font-mono text-sky-300">AF-EAST · 30d Availability</div>
                <div className="mt-1 text-lg font-semibold text-amber-300">98.4% (-1.5%)</div>
              </div>
              <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
                <div className="font-mono text-sky-300">EU-CENTRAL · 30d Availability</div>
                <div className="mt-1 text-lg font-semibold text-emerald-400">99.98%</div>
              </div>
            </div>
          )}

          {intelTab === 'datasets' && (
            <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="font-semibold text-slate-100">Open BGP &amp; Synthetic RTT Snapshot (CC-BY-4.0)</div>
              <p className="mt-1 text-slate-400">Anonymized hourly PoP-to-PoP latency aggregates available via Public APIs.</p>
            </div>
          )}
        </div>
      );

    case 'opportunities':
      return (
        <div className="grid gap-3 md:grid-cols-2">
          {GUEST_OPPORTUNITIES.map((o) => (
            <div key={o.id} className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
              <div className="flex justify-between font-mono">
                <span className="text-sky-300">{o.id} · {o.type}</span>
                <span className="text-emerald-300">{o.budget}</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{o.title}</div>
              <div className="mt-1 text-slate-400">Deadline: {o.deadline}</div>
            </div>
          ))}
        </div>
      );

    case 'developers': {
      const api = GUEST_PUBLIC_APIS.find((a) => a.id === selectedApiId) ?? GUEST_PUBLIC_APIS[0];
      return (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            {GUEST_PUBLIC_APIS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedApiId(a.id)}
                className={`w-full rounded-lg border p-3 text-left text-xs ${
                  a.id === api.id ? 'border-sky-400/40 bg-sky-500/10' : 'border-slate-400/15 bg-[#0a111f]'
                }`}
              >
                <div className="font-mono text-sky-300">{a.method} {a.path}</div>
                <div className="mt-1 font-semibold text-slate-100">{a.name}</div>
              </button>
            ))}
          </div>
          <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs lg:col-span-2">
            <div className="font-mono text-sky-300">{api.method} {api.path}</div>
            <div className="mt-1 text-slate-400">Rate Limit: {api.rateLimit}</div>
            <pre className="mt-3 rounded bg-[#04070e] p-3 font-mono text-slate-200">{api.sample}</pre>
          </div>
        </div>
      );
    }

    case 'trust':
      return (
        <div className="space-y-4">
          <div className="flex gap-2 text-xs">
            {(['privacy', 'passport', 'verification'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTrustTab(t)}
                className={`rounded-md border px-3 py-1.5 capitalize ${
                  trustTab === t ? 'border-sky-400/40 bg-sky-500/15 text-sky-200' : 'border-slate-400/15 bg-[#0a111f] text-slate-400'
                }`}
              >
                {t === 'privacy' ? 'Privacy & Data' : t === 'passport' ? 'Passport & Consent' : 'Verification'}
              </button>
            ))}
          </div>
          <div className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs">
            {trustTab === 'privacy' && (
              <>
                <h2 className="text-sm font-semibold text-slate-100">Privacy &amp; Local Session Controls</h2>
                <p className="text-slate-400">You are browsing in anonymous Guest Mode. No personal telemetry or tracking cookies are stored.</p>
                <button
                  type="button"
                  onClick={clearGuestData}
                  className="rounded border border-red-400/35 bg-red-500/15 px-3 py-1.5 font-medium text-red-200 hover:bg-red-500/25"
                >
                  Clear All Local Guest Data
                </button>
              </>
            )}
            {trustTab === 'passport' && (
              <p className="text-slate-300">Guest Passport: Ephemeral · Consent Scope: Public Read-Only Telemetry.</p>
            )}
            {trustTab === 'verification' && (
              <p className="text-slate-300">All public advisories and datasets are signed by NetVerse Governance.</p>
            )}
          </div>
        </div>
      );

    case 'participate':
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2 text-xs">
              {(['topics', 'feedback'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPartTab(t)}
                  className={`rounded-md border px-3 py-1.5 capitalize ${
                    partTab === t ? 'border-sky-400/40 bg-sky-500/15 text-sky-200' : 'border-slate-400/15 bg-[#0a111f] text-slate-400'
                  }`}
                >
                  {t === 'topics' ? 'Topic Subscriptions' : 'Submit Feedback'}
                </button>
              ))}
            </div>
            {partTab === 'topics' && followedTopics.length > 0 && (
              <button
                type="button"
                onClick={unsubscribeAll}
                className="rounded border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/20"
              >
                Unsubscribe All
              </button>
            )}
          </div>

          {partTab === 'topics' ? (
            <div className="space-y-2.5">
              {GUEST_TOPICS.map((t) => {
                const followed = followedTopics.includes(t.id);
                return (
                  <div key={t.id} className="flex items-center justify-between rounded-lg border border-slate-400/15 bg-[#0a111f] px-4 py-3 text-xs">
                    <span className="font-semibold text-slate-100">{t.label}</span>
                    <button
                      type="button"
                      onClick={() => toggleTopic(t.id)}
                      className={`rounded-full px-3 py-1 font-mono text-[11px] ${
                        followed ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {followed ? 'FOLLOWING' : 'FOLLOW'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!feedback.trim()) return;
                pushToast('Public feedback submitted');
                setFeedback('');
              }}
              className="space-y-3 rounded-lg border border-slate-400/15 bg-[#0a111f] p-4 text-xs"
            >
              <textarea
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share public feedback or suggest a dataset..."
                className="w-full rounded border border-slate-400/20 bg-[#04070e] p-2.5 text-slate-100"
              />
              <button type="submit" className="rounded bg-sky-600 px-3 py-1.5 font-medium text-white hover:bg-sky-500">
                Submit Feedback
              </button>
            </form>
          )}
        </div>
      );
  }
}
