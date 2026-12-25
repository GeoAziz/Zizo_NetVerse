'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Flame,
  Briefcase,
  PlusCircle,
  Globe2,
  AlertOctagon,
  Users,
  ClipboardCheck,
  ArrowLeftRight,
  Search,
  ShieldCheck,
  Clock,
  MessageSquare,
  Megaphone,
  RefreshCw,
  CheckCircle2,
  FileWarning,
  FileText,
  BarChart2,
  ScrollText,
  LogOut,
  Menu,
  X,
  Copy,
  PanelRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useResponder, RESPONDER_WORKSPACES, ResponderWorkspaceId } from '@/contexts/ResponderContext';

const ICONS: Record<ResponderWorkspaceId, React.ComponentType<{ className?: string }>> = {
  command: Flame,
  portfolio: Briefcase,
  intake: PlusCircle,
  globe: Globe2,
  incident: AlertOctagon,
  coordination: Users,
  playbooks: ClipboardCheck,
  handovers: ArrowLeftRight,
  investigation: Search,
  evidence: ShieldCheck,
  timeline: Clock,
  comms: MessageSquare,
  external: Megaphone,
  recovery: RefreshCw,
  closure: CheckCircle2,
  pir: FileWarning,
  reports: FileText,
  analytics: BarChart2,
  audit: ScrollText,
};

const GROUPS: Array<
  'Command & Triage' | 'Response & Coordination' | 'Forensics & Comms' | 'Recovery & Learning'
> = [
  'Command & Triage',
  'Response & Coordination',
  'Forensics & Comms',
  'Recovery & Learning',
];

export default function ResponderShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const {
    activeWorkspace,
    navigateTo,
    majorMode,
    setMajorMode,
    incidents,
    activeIncidentId,
    selectedEntity,
    inspOpen,
    setInspOpen,
    toasts,
    pushToast,
  } = useResponder();

  const [mobNavOpen, setMobNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  const activeMeta = RESPONDER_WORKSPACES.find((w) => w.id === activeWorkspace);
  const openCount = incidents.filter((i) => i.status !== 'resolved').length;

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
          <Link href="/responder/command" className="flex items-center gap-2 font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-400 shadow-[0_0_10px_#fb923c]" />
            <span className="text-sm text-slate-100">NetVerse</span>
          </Link>
          <span className="hidden rounded border border-orange-400/25 bg-orange-500/10 px-2 py-0.5 text-[11px] font-medium text-orange-300 lg:inline-flex">
            Incident Responder · Command &amp; Recovery
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-xs font-medium text-orange-300">{activeMeta?.label}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden items-center gap-2 rounded-md border border-slate-400/20 bg-[#0a111f] px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 sm:inline-flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Jump</span>
            <kbd className="rounded border border-slate-400/20 px-1 font-mono text-[10px]">⌘K</kbd>
          </button>
          <button
            type="button"
            onClick={() => setInspOpen(!inspOpen)}
            className={`hidden items-center gap-1 rounded-md border px-2.5 py-1 text-xs sm:inline-flex ${
              inspOpen ? 'border-orange-400/40 bg-orange-500/15 text-orange-200' : 'border-slate-400/20 bg-[#0a111f] text-slate-300'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
            Inspector
          </button>
          <div className="ml-1 hidden items-center gap-2 border-l border-slate-400/15 pl-2 md:flex">
            <div className="text-right leading-tight">
              <div className="text-xs font-medium text-slate-200">{user?.email?.split('@')[0] ?? 'responder'}</div>
              <div className="text-[10px] uppercase tracking-wider text-orange-400">{role ?? 'responder'}</div>
            </div>
            <button type="button" onClick={logout} title="Sign out" className="rounded p-1.5 text-slate-400 hover:bg-white/5 hover:text-red-400">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Major Incident Mode Strip */}
      {majorMode && (
        <div className="flex h-[34px] shrink-0 items-center justify-between border-b border-red-500/35 bg-red-950/50 px-3 text-xs text-red-200 sm:px-4">
          <div className="flex items-center gap-2">
            <Flame className="h-3.5 w-3.5 text-red-400" />
            <span className="font-mono font-semibold uppercase">Major Incident Mode</span>
            <span className="hidden sm:inline">· Active: {activeIncidentId}</span>
          </div>
          <button
            type="button"
            onClick={() => setMajorMode(false)}
            className="rounded border border-red-400/35 bg-red-500/20 px-2 py-0.5 text-[11px] hover:bg-red-500/30"
          >
            Exit Major Mode
          </button>
        </div>
      )}

      <div className="relative flex flex-1 overflow-hidden">
        <aside className={`${mobNavOpen ? 'absolute inset-y-0 left-0 z-40 flex' : 'hidden'} w-[232px] shrink-0 flex-col border-r border-slate-400/15 bg-[#070c16] md:relative md:flex`}>
          <div className="flex-1 overflow-y-auto px-2 py-3">
            {GROUPS.map((group) => (
              <div key={group} className="mb-3.5">
                <div className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{group}</div>
                <div className="space-y-0.5">
                  {RESPONDER_WORKSPACES.filter((w) => w.group === group).map((item) => {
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
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                          active ? 'bg-orange-500/15 font-medium text-orange-200 ring-1 ring-orange-400/30' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-orange-300' : 'text-slate-400'}`} />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.id === 'portfolio' && openCount > 0 && (
                          <span className="rounded bg-orange-500/20 px-1.5 py-0.5 font-mono text-[10px] text-orange-200">{openCount}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto bg-[#04070e] p-4 sm:p-5">{children}</main>

        {inspOpen && (
          <aside className="hidden w-[330px] shrink-0 flex-col border-l border-slate-400/15 bg-[#070c16] lg:flex">
            <div className="flex items-center justify-between border-b border-slate-400/15 px-3 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Response Inspector</span>
              <button type="button" onClick={() => setInspOpen(false)} className="rounded p-1 text-slate-400 hover:bg-white/5">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {selectedEntity ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-orange-400">{selectedEntity.type}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(selectedEntity.id);
                          pushToast(`Copied ${selectedEntity.id}`);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    </div>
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
                <div className="text-slate-500">Select an incident or playbook to inspect.</div>
              )}
            </div>
          </aside>
        )}
      </div>

      <footer className="flex h-[24px] shrink-0 items-center justify-between border-t border-slate-400/15 bg-[#070c16] px-3 text-[10px] text-slate-400">
        <span className="text-orange-300">Incident Responder · War Room Active</span>
        <span className="font-mono">⌘K Jump · {openCount} open incidents</span>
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
              placeholder="Jump to responder workspace..."
              className="w-full rounded-md border border-slate-400/20 bg-[#04070e] px-3 py-2 text-xs text-slate-100"
            />
            <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
              {RESPONDER_WORKSPACES.filter((w) => w.label.toLowerCase().includes(cmdQuery.toLowerCase())).map((w) => (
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
                  <span className="text-[10px] text-slate-500">{w.group}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
