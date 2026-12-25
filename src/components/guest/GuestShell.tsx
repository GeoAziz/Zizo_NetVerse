'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Globe2,
  Users,
  Radio,
  Sparkles,
  Code2,
  ShieldCheck,
  BellPlus,
  Search,
  Menu,
  X,
  PanelRight,
  LogIn,
} from 'lucide-react';
import { useGuest, GUEST_WORKSPACES, GuestWorkspaceId } from '@/contexts/GuestContext';

const ICONS: Record<GuestWorkspaceId, React.ComponentType<{ className?: string }>> = {
  explore: Globe2,
  communities: Users,
  intelligence: Radio,
  opportunities: Sparkles,
  developers: Code2,
  trust: ShieldCheck,
  participate: BellPlus,
};

export default function GuestShell({ children }: { children: React.ReactNode }) {
  const { activeWorkspace, navigateTo, selectedEntity, inspOpen, setInspOpen, followedTopics, toasts } = useGuest();
  const [mobNavOpen, setMobNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  const activeMeta = GUEST_WORKSPACES.find((w) => w.id === activeWorkspace);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') setCmdOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#04070e] text-[#edf2f9]">
      <header className="flex h-[50px] shrink-0 items-center justify-between border-b border-slate-400/15 bg-[#070c16] px-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setMobNavOpen((v) => !v)} className="rounded p-1.5 text-slate-300 hover:bg-white/5 md:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/guest/explore" className="flex items-center gap-2 font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8]" />
            <span className="text-sm text-slate-100">NetVerse</span>
          </Link>
          <span className="hidden rounded border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300 lg:inline-flex">
            Public Guest Portal
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-xs font-medium text-sky-300">{activeMeta?.label}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden items-center gap-2 rounded-md border border-slate-400/20 bg-[#0a111f] px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 sm:inline-flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <kbd className="rounded border border-slate-400/20 px-1 font-mono text-[10px]">⌘K</kbd>
          </button>
          <button
            type="button"
            onClick={() => setInspOpen(!inspOpen)}
            className={`hidden items-center gap-1 rounded-md border px-2.5 py-1 text-xs sm:inline-flex ${
              inspOpen ? 'border-sky-400/40 bg-sky-500/15 text-sky-200' : 'border-slate-400/20 bg-[#0a111f] text-slate-300'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
            Inspector
          </button>
          <Link href="/login" className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-500">
            <LogIn className="h-3.5 w-3.5" />
            Sign In
          </Link>
        </div>
      </header>

      <div className="relative flex flex-1 overflow-hidden">
        <aside className={`${mobNavOpen ? 'absolute inset-y-0 left-0 z-40 flex' : 'hidden'} w-[220px] shrink-0 flex-col border-r border-slate-400/15 bg-[#070c16] md:relative md:flex`}>
          <div className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
            {GUEST_WORKSPACES.map((item) => {
              const active = item.id === activeWorkspace;
              const Icon = ICONS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigateTo(item.id);
                    setMobNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition ${
                    active ? 'bg-sky-500/15 font-medium text-sky-200 ring-1 ring-sky-400/30' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto bg-[#04070e] p-4 sm:p-5">{children}</main>

        {inspOpen && (
          <aside className="hidden w-[310px] shrink-0 flex-col border-l border-slate-400/15 bg-[#070c16] lg:flex">
            <div className="flex items-center justify-between border-b border-slate-400/15 px-3 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Public Inspector</span>
              <button type="button" onClick={() => setInspOpen(false)} className="rounded p-1 text-slate-400 hover:bg-white/5">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {selectedEntity ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">{selectedEntity.type}</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-slate-100">{selectedEntity.id}</div>
                    <div className="mt-1 text-slate-300">{selectedEntity.label}</div>
                  </div>
                  {selectedEntity.data && (
                    <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Details</div>
                      <div className="space-y-1.5">
                        {Object.entries(selectedEntity.data).map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2 text-[11px]">
                            <span className="text-slate-400">{k}</span>
                            <span className="font-mono text-slate-200">{String(v)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-slate-500">Select any region or item to inspect.</div>
              )}
            </div>
          </aside>
        )}
      </div>

      <footer className="flex h-[24px] shrink-0 items-center justify-between border-t border-slate-400/15 bg-[#070c16] px-3 text-[10px] text-slate-400">
        <span className="text-sky-300">NetVerse Public Guest Mode · Anonymous Session</span>
        <span className="font-mono">⌘K Search · {followedTopics.length} followed topics</span>
      </footer>

      {toasts.length > 0 && (
        <div className="fixed bottom-8 right-4 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <div key={t.id} className="rounded-lg border border-slate-400/25 bg-[#0f1829] px-3.5 py-2 text-xs text-slate-100 shadow-xl">
              {t.message}
            </div>
          ))}
        </div>
      )}

      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-20" onClick={() => setCmdOpen(false)}>
          <div className="w-full max-w-lg rounded-xl border border-slate-400/25 bg-[#0a111f] p-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Jump to guest section..."
              className="w-full rounded-md border border-slate-400/20 bg-[#04070e] px-3 py-2 text-xs text-slate-100"
            />
            <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
              {GUEST_WORKSPACES.filter((w) => w.label.toLowerCase().includes(cmdQuery.toLowerCase())).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    navigateTo(w.id);
                    setCmdOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/5"
                >
                  <span>{w.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
