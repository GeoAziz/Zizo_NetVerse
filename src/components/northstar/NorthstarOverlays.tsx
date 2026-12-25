'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Sparkles, X } from 'lucide-react';
import { useNorthstar } from '@/contexts/NorthstarContext';
import { globalSearch } from '@/lib/northstarApi';
import { NORTHSTAR_SITES } from '@/components/northstar/workspaces/GlobalNetworkView';

type SearchResult = { id: string; label: string; type: 'site' | 'device' | 'sensor' | 'incident' | 'audit' };

export default function NorthstarOverlays({
  onUnreadCountChange,
}: {
  onUnreadCountChange: (count: number) => void;
}) {
  const {
    searchOpen,
    setSearchOpen,
    aiOpen,
    setAiOpen,
    notifOpen,
    setNotifOpen,
    selectEntity,
    navigateToWorkspace,
    focusSiteId,
  } = useNorthstar();
  const [query, setQuery] = useState('');
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);
  const [notifications, setNotifications] = useState([
    {
      id: 'notif-1',
      title: 'BGP Flap & Packet Loss on FRA-01 ⇄ NBO-01',
      ws: 'incidents' as const,
      targetType: 'incident' as const,
      targetId: 'INC-2026-4091',
      read: false,
    },
    {
      id: 'notif-2',
      title: 'Config Drift Detected: cfg-nbo-bgp-04',
      ws: 'config' as const,
      targetType: 'config' as const,
      targetId: 'cfg-nbo-bgp-04',
      read: false,
    },
  ]);

  const {
    data: searchData,
    isLoading: searchLoading,
    error: searchError,
  } = useQuery({
    queryKey: ['northstar', 'search', query],
    queryFn: () => globalSearch(query),
    enabled: searchOpen && query.trim().length > 0,
  });

  const entityResults: SearchResult[] = searchData
    ? [
        ...searchData.devices,
        ...searchData.sensors,
        ...searchData.incidents,
        ...searchData.audit,
      ]
    : [];
  const siteResults: SearchResult[] = query.trim()
    ? NORTHSTAR_SITES.filter((site) =>
        `${site.code} ${site.name} ${site.region}`.toLowerCase().includes(query.trim().toLowerCase())
      ).map((site) => ({ id: site.id, label: `${site.code} · ${site.name}`, type: 'site' }))
    : [];
  const allResults = [...siteResults, ...entityResults];

  useEffect(() => {
    setActiveSearchIndex(0);
  }, [query]);

  useEffect(() => {
    onUnreadCountChange(notifications.filter((notification) => !notification.read).length);
  }, [notifications, onUnreadCountChange]);

  const openSearchResult = (item: SearchResult) => {
    const workspaceByType = {
      site: 'globe',
      device: 'infrastructure',
      sensor: 'sensors',
      incident: 'incidents',
      audit: 'audit',
    } as const;
    selectEntity({ type: item.type, id: item.id, label: item.label });
    navigateToWorkspace(workspaceByType[item.type]);
    setSearchOpen(false);
  };

  return (
    <>
      {(aiOpen || notifOpen) && (
        <button
          type="button"
          aria-label="Close open panel"
          onClick={() => {
            setAiOpen(false);
            setNotifOpen(false);
          }}
          className="fixed inset-0 top-[54px] z-30 bg-black/35"
        />
      )}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global Search"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-400/20 bg-[#0c1320] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-slate-400/15 px-3 py-2.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' && allResults.length) {
                    event.preventDefault();
                    setActiveSearchIndex((index) => (index + 1) % allResults.length);
                  } else if (event.key === 'ArrowUp' && allResults.length) {
                    event.preventDefault();
                    setActiveSearchIndex((index) => (index - 1 + allResults.length) % allResults.length);
                  } else if (event.key === 'Enter' && allResults[activeSearchIndex]) {
                    event.preventDefault();
                    openSearchResult(allResults[activeSearchIndex]);
                  }
                }}
                placeholder="Search devices, sensors, incidents, audit…"
                className="flex-1 bg-transparent text-xs text-slate-100 outline-none placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded p-1 text-slate-400 hover:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 text-xs">
              {query.trim().length === 0 ? (
                <p className="p-3 text-slate-500">Type to search across Northstar entities…</p>
              ) : (
                <>
                  {searchLoading && <p className="p-3 text-slate-400">Searching operational records…</p>}
                  {searchError && <p role="alert" className="p-3 text-red-300">Live record search failed; matching site results are still available.</p>}
                  {!searchLoading && !searchError && allResults.length === 0 && (
                    <p className="p-3 text-slate-500">No matching entities found.</p>
                  )}
                  {allResults.length > 0 && (
                    <div className="space-y-1">
                      {allResults.map((item, index) => (
                        <button
                          key={`${item.type}-${item.id}`}
                          type="button"
                          onClick={() => openSearchResult(item)}
                          aria-current={index === activeSearchIndex}
                          className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left ${index === activeSearchIndex ? 'bg-cyan-400/10' : 'hover:bg-white/5'}`}
                        >
                          <span className="font-medium text-slate-200">{item.label}</span>
                          <span className="rounded bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                            {item.type}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {aiOpen && (
        <aside
          aria-label="AI Operational Briefing"
          className="fixed inset-y-[54px] right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-400/20 bg-[#080d16] shadow-2xl"
        >
          <div className="flex h-11 items-center justify-between border-b border-slate-400/15 px-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-4 w-4" />
              <span>Operational Briefing ({focusSiteId === 'all' ? 'Global' : focusSiteId})</span>
            </div>
            <button
              type="button"
              onClick={() => setAiOpen(false)}
              aria-label="Close AI Briefing"
              className="rounded p-1 text-slate-400 hover:bg-white/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
            <div className="rounded-md border border-slate-400/15 bg-[#0c1320] p-3">
              <div className="font-semibold text-slate-200">Observed Facts</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-300">
                <li>Active site scope: <code className="font-mono text-cyan-300">{focusSiteId}</code>.</li>
                <li>No autonomous actions are permitted; all interventions require administrator approval.</li>
              </ul>
            </div>
            <div className="rounded-md border border-amber-400/20 bg-amber-400/5 p-3">
              <div className="font-semibold text-amber-300">Recommended Next Steps (Manual Review)</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-300">
                <li>Review any staged config drifts in Config & Governance.</li>
                <li>Verify sensor heartbeats in Sensors & Agents before escalating.</li>
              </ul>
            </div>
            <div className="rounded-md border border-indigo-400/20 bg-indigo-400/5 p-3">
              <div className="font-semibold text-indigo-200">Suggested Reviews</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button type="button" onClick={() => { navigateToWorkspace('incidents'); setAiOpen(false); }} className="rounded border border-slate-400/20 px-2 py-1 text-[10px] text-slate-200 hover:bg-white/5">Active incidents</button>
                <button type="button" onClick={() => { navigateToWorkspace('config'); setAiOpen(false); }} className="rounded border border-slate-400/20 px-2 py-1 text-[10px] text-slate-200 hover:bg-white/5">Configuration drift</button>
                <button type="button" onClick={() => { navigateToWorkspace('sensors'); setAiOpen(false); }} className="rounded border border-slate-400/20 px-2 py-1 text-[10px] text-slate-200 hover:bg-white/5">Sensor health</button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {notifOpen && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label="Notifications"
          className="fixed inset-y-[54px] right-0 z-40 flex w-full max-w-sm flex-col border-l border-slate-400/20 bg-[#080d16] shadow-2xl"
        >
          <div className="flex h-11 items-center justify-between border-b border-slate-400/15 px-4">
            <span className="text-xs font-semibold text-slate-200">
              Notifications ({notifications.filter((n) => !n.read).length} unread)
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setNotifications((current) => current.map((item) => ({ ...item, read: true })))} className="text-[10px] text-cyan-300 hover:underline">Mark all read</button>
              <button type="button" onClick={() => setNotifOpen(false)} aria-label="Close notifications" className="rounded p-1 text-slate-400 hover:bg-white/5">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
            {notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  setNotifications((prev) =>
                    prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
                  );
                  setNotifOpen(false);
                  navigateToWorkspace(n.ws);
                  selectEntity({ type: n.targetType, id: n.targetId, label: n.title });
                }}
                className={`w-full rounded-md border p-3 text-left transition ${
                  n.read
                    ? 'border-slate-400/10 bg-[#0c1320] text-slate-400'
                    : 'border-cyan-400/30 bg-cyan-400/10 text-slate-100'
                }`}
              >
                <div className="font-medium">{n.title}</div>
                <div className="mt-1 font-mono text-[10px] text-cyan-400">
                  {n.read ? 'Read' : 'Unread'} · Click to open
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}
    </>
  );
}
