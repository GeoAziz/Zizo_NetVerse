'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Pin,
  Maximize2,
  Minimize2,
  X,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  LogOut,
  Menu,
  Search,
  Bell,
  FolderKanban,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Send,
  Activity,
  Radio,
  LineChart,
  GitBranch,
  Briefcase,
  FolderOpen,
  ShieldCheck,
  History,
  FileText,
  Globe2,
  Network,
  AlertOctagon,
  ScrollText,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAnalyst, ANALYST_WORKSPACES, AnalystWorkspaceId } from '@/contexts/AnalystContext';
import { ANALYST_SITES } from '@/lib/analystDemoData';

const WORKSPACE_ICONS: Record<AnalystWorkspaceId, React.ComponentType<{ className?: string }>> = {
  'intelligence-centre': Activity,
  'signal-explorer': Radio,
  'network-analysis': LineChart,
  'correlation-studio': GitBranch,
  investigations: Briefcase,
  'investigation-workspace': FolderOpen,
  evidence: ShieldCheck,
  historical: History,
  reports: FileText,
  'global-network': Globe2,
  topology: Network,
  incidents: AlertOctagon,
  audit: ScrollText,
};

const GROUPS: Array<
  'Intelligence' | 'Investigations' | 'Evidence & Knowledge' | 'Shared Operational Context'
> = [
  'Intelligence',
  'Investigations',
  'Evidence & Knowledge',
  'Shared Operational Context',
];

export default function AnalystShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const {
    activeWorkspace,
    navigateToWorkspace,
    activeInvId,
    setActiveInvId,
    selectedEntity,
    pinnedEntity,
    pinEntity,
    selectEntity,
    inspOpen,
    setInspOpen,
    inspExpanded,
    setInspExpanded,
    navCollapsed,
    setNavCollapsed,
    density,
    toggleDensity,
    aiOpen,
    setAiOpen,
    signals,
    investigations,
    toasts,
    dismissToast,
    acknowledgeSignals,
    linkSignalsToInvestigation,
    pushToast,
  } = useAnalyst();

  const [mobNavOpen, setMobNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [inspTab, setInspTab] = useState<'overview' | 'timeline' | 'raw' | 'actions'>('overview');
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Analyst Copilot ready. Ask about active investigation INV-2026-041, signal SIG-901, or request a root-cause summary.',
    },
  ]);

  const activeMeta = ANALYST_WORKSPACES.find((w) => w.id === activeWorkspace);
  const activeInv = investigations.find((i) => i.id === activeInvId) ?? investigations[0];
  const displayedEntity = pinnedEntity ?? selectedEntity;

  const newSignalCount = signals.filter((s) => s.status === 'new').length;
  const workspaceBadges: Partial<Record<AnalystWorkspaceId, string | number>> = {
    'signal-explorer': newSignalCount || signals.length,
    investigations: investigations.filter((i) => i.status !== 'closed').length,
    'investigation-workspace': activeInv ? activeInv.id.slice(-3) : undefined,
    incidents: 3,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAiSend = (promptText?: string) => {
    const q = (promptText ?? aiInput).trim();
    if (!q) return;
    setAiMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      {
        role: 'assistant',
        text: `Context (${activeInv?.id ?? 'Global'} · ${displayedEntity?.id ?? 'None'}): Telemetry indicates cfg-nbo-bgp-04 drift (-62m) triggered 14 BGP resets on NBO-01 ⇄ FRA-01 (-52m), isolating agt-nbo-01 (-47m). Recommend verifying EV-102 PCAP hash and preparing rollback brief.`,
      },
    ]);
    if (!promptText) setAiInput('');
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#04070e] text-[#edf2f9]">
      {/* Topbar */}
      <header className="flex h-[50px] shrink-0 items-center justify-between border-b border-slate-400/15 bg-[#070c16] px-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobNavOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="rounded p-1.5 text-slate-300 hover:bg-white/5 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/analyst/intelligence-centre" className="flex items-center gap-2 font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-[#22d3ee] shadow-[0_0_10px_#22d3ee]" />
            <span className="text-sm text-slate-100">NetVerse</span>
          </Link>
          <span className="hidden rounded border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300 lg:inline-flex">
            Network Analyst · Read-Only Enforcement
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-xs font-medium text-cyan-300">{activeMeta?.label}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden items-center gap-2 rounded-md border border-slate-400/20 bg-[#0a111f] px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 sm:inline-flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Command Palette</span>
            <kbd className="rounded border border-slate-400/20 px-1 font-mono text-[10px]">⌘K</kbd>
          </button>
          <button
            type="button"
            onClick={() => pushToast(`${newSignalCount} unacknowledged signals in queue`)}
            aria-label="Notifications"
            className="relative rounded-md border border-slate-400/20 bg-[#0a111f] p-1.5 text-slate-300 hover:bg-[#0f1829]"
          >
            <Bell className="h-4 w-4" />
            {newSignalCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                {newSignalCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={toggleDensity}
            title={`Density: ${density}`}
            className="hidden items-center gap-1 rounded-md border border-slate-400/20 bg-[#0a111f] px-2 py-1 text-xs text-slate-300 hover:bg-[#0f1829] sm:inline-flex"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="capitalize">{density}</span>
          </button>
          <button
            type="button"
            onClick={() => setAiOpen(!aiOpen)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              aiOpen
                ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                : 'border-slate-400/20 bg-[#0a111f] text-slate-300 hover:bg-[#0f1829]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-purple-400" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>
          <button
            type="button"
            onClick={() => setInspOpen(!inspOpen)}
            className={`hidden items-center gap-1 rounded-md border px-2.5 py-1 text-xs sm:inline-flex ${
              inspOpen
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-400/20 bg-[#0a111f] text-slate-300'
            }`}
          >
            Inspector
          </button>
          <div className="ml-1 hidden items-center gap-2 border-l border-slate-400/15 pl-2 md:flex">
            <div className="text-right leading-tight">
              <div className="text-xs font-medium text-slate-200">{user?.email?.split('@')[0] ?? 'analyst'}</div>
              <div className="text-[10px] uppercase tracking-wider text-cyan-400">{role ?? 'analyst'}</div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="rounded p-1.5 text-slate-400 hover:bg-white/5 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Investigation Context Bar */}
      <div className="flex h-[36px] shrink-0 items-center justify-between border-b border-slate-400/15 bg-[#0a111f] px-3 text-xs sm:px-4">
        <div className="flex items-center gap-2.5 overflow-x-auto">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <FolderKanban className="h-3.5 w-3.5 text-cyan-400" />
            Active Case
          </span>
          <select
            value={activeInv?.id ?? ''}
            onChange={(e) => setActiveInvId(e.target.value)}
            className="rounded border border-slate-400/20 bg-[#070c16] px-2 py-0.5 font-mono text-[11px] text-cyan-300"
          >
            {investigations.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.id} — {inv.title}
              </option>
            ))}
          </select>
          {activeInv && (
            <div className="hidden items-center gap-2 text-[11px] text-slate-400 md:flex">
              <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-mono uppercase text-red-300">
                {activeInv.priority}
              </span>
              <span>Lead: {activeInv.lead}</span>
              <span>·</span>
              <span>{activeInv.tasks.filter((t) => !t.done).length} open tasks</span>
              <span>·</span>
              <span>{activeInv.signalIds.length} signals</span>
              <span>·</span>
              <span>Updated {activeInv.updatedAt}</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => navigateToWorkspace('investigation-workspace')}
          className="inline-flex shrink-0 items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/20"
        >
          Open Workspace
          <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>

      {/* Main Body */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Left Navigation */}
        <aside
          className={`${mobNavOpen ? 'absolute inset-y-0 left-0 z-40 flex' : 'hidden'} md:relative md:flex ${
            navCollapsed ? 'w-[58px]' : 'w-[232px]'
          } shrink-0 flex-col border-r border-slate-400/15 bg-[#070c16] transition-all duration-200`}
        >
          <div className="flex-1 overflow-y-auto px-2 py-3">
            {GROUPS.map((group) => {
              const items = ANALYST_WORKSPACES.filter((w) => w.group === group);
              return (
                <div key={group} className="mb-4">
                  {!navCollapsed && (
                    <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {group}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const active = item.id === activeWorkspace;
                      const badge = workspaceBadges[item.id];
                      const Icon = WORKSPACE_ICONS[item.id];
                      const isCaseBadge = item.id === 'investigation-workspace';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            navigateToWorkspace(item.id);
                            setMobNavOpen(false);
                          }}
                          title={navCollapsed ? `${item.label} (g ${item.key})` : undefined}
                          className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                            active
                              ? 'bg-cyan-500/15 font-medium text-cyan-200 ring-1 ring-cyan-400/30'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                            {!navCollapsed && <span className="truncate">{item.label}</span>}
                          </span>
                          {!navCollapsed && badge !== undefined && (
                            <span
                              className={`ml-2 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                isCaseBadge
                                  ? 'bg-purple-500/25 text-purple-200'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden border-t border-slate-400/15 p-2 md:block">
            {!navCollapsed && (
              <div className="mb-1.5 px-1 text-center font-mono text-[10px] text-slate-500">
                g + key · ⌘K palette
              </div>
            )}
            <button
              type="button"
              onClick={() => setNavCollapsed(!navCollapsed)}
              className="flex w-full items-center justify-center rounded-md py-1.5 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
            >
              {navCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>
        </aside>

        {/* Workspace Content */}
        <main className="flex-1 overflow-y-auto bg-[#04070e] p-4 sm:p-5">{children}</main>

        {/* Right Inspector Drawer */}
        {inspOpen && (
          <aside
            className={`hidden shrink-0 flex-col border-l border-slate-400/15 bg-[#070c16] transition-all duration-200 lg:flex ${
              inspExpanded ? 'w-[480px]' : 'w-[350px]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-400/15 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Inspector</span>
                {pinnedEntity && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">Pinned</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => pinEntity(pinnedEntity ? null : selectedEntity)}
                  title="Pin entity"
                  className={`rounded p-1 hover:bg-white/5 ${pinnedEntity ? 'text-amber-300' : 'text-slate-400'}`}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setInspExpanded(!inspExpanded)}
                  title="Expand"
                  className="rounded p-1 text-slate-400 hover:bg-white/5"
                >
                  {inspExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setInspOpen(false)}
                  title="Close"
                  className="rounded p-1 text-slate-400 hover:bg-white/5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Inspector Tabs */}
            <div className="flex border-b border-slate-400/15 px-2 text-[11px]">
              {(['overview', 'timeline', 'raw', 'actions'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInspTab(tab)}
                  className={`border-b-2 px-2.5 py-2 capitalize transition ${
                    inspTab === tab
                      ? 'border-cyan-400 font-medium text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {displayedEntity ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                        {displayedEntity.type}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(displayedEntity.id);
                          pushToast(`Copied ${displayedEntity.id}`);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200"
                      >
                        <Copy className="h-3 w-3" />
                        Copy ID
                      </button>
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold text-slate-100">{displayedEntity.id}</div>
                    {displayedEntity.label && <div className="mt-1 text-slate-300">{displayedEntity.label}</div>}
                  </div>

                  {inspTab === 'overview' && (
                    <div className="space-y-3">
                      {displayedEntity.data && (
                        <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Attributes
                          </div>
                          <div className="space-y-1.5">
                            {Object.entries(displayedEntity.data).map(([k, v]) => (
                              <div key={k} className="flex items-start justify-between gap-2 text-[11px]">
                                <span className="text-slate-400">{k}</span>
                                <span className="text-right font-mono text-slate-200">
                                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Deviation &amp; Provenance
                        </div>
                        <div className="space-y-1.5 text-[11px]">
                          <div className="flex justify-between"><span className="text-slate-400">Baseline</span><span className="font-mono text-slate-200">38 ms / 0.05%</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Observed</span><span className="font-mono text-red-400">142 ms / 4.8%</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Deviation</span><span className="font-mono text-amber-300">+273% RTT</span></div>
                          <div className="flex justify-between"><span className="text-slate-400">Provenance</span><span className="font-mono text-cyan-300">netverse-collector-01</span></div>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => navigateToWorkspace('correlation-studio')}
                          className="rounded border border-slate-400/20 bg-[#0a111f] py-1.5 text-center text-slate-200 hover:border-cyan-400/40"
                        >
                          Correlate
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateToWorkspace('global-network')}
                          className="rounded border border-slate-400/20 bg-[#0a111f] py-1.5 text-center text-slate-200 hover:border-cyan-400/40"
                        >
                          Globe
                        </button>
                        <button
                          type="button"
                          onClick={() => setAiOpen(true)}
                          className="rounded border border-purple-400/30 bg-purple-500/15 py-1.5 text-center text-purple-200 hover:bg-purple-500/25"
                        >
                          + Ask AI
                        </button>
                      </div>
                    </div>
                  )}

                  {inspTab === 'timeline' && (
                    <div className="space-y-2 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Recent Activity
                      </div>
                      {(activeInv?.timeline ?? []).map((ev) => (
                        <div key={ev.id} className="flex gap-2 border-l border-cyan-500/30 pl-2.5 text-[11px]">
                          <span className="font-mono text-cyan-400">{ev.time}</span>
                          <span className="text-slate-300">{ev.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {inspTab === 'raw' && (
                    <pre className="overflow-x-auto rounded-lg border border-slate-400/15 bg-[#04070e] p-3 font-mono text-[11px] text-slate-300">
                      {JSON.stringify(displayedEntity, null, 2)}
                    </pre>
                  )}

                  {inspTab === 'actions' && (
                    <div className="space-y-2 rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Analyst Actions (Read-Only Safe)
                      </div>
                      {displayedEntity.type === 'signal' && (
                        <>
                          <button
                            type="button"
                            onClick={() => acknowledgeSignals([displayedEntity.id])}
                            className="flex w-full items-center gap-2 rounded border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-left text-emerald-300 hover:bg-emerald-500/20"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Acknowledge Signal
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              activeInv && linkSignalsToInvestigation([displayedEntity.id], activeInv.id)
                            }
                            className="flex w-full items-center gap-2 rounded border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-left text-cyan-300 hover:bg-cyan-500/20"
                          >
                            <FolderKanban className="h-3.5 w-3.5" />
                            Link to {activeInv?.id ?? 'Active Case'}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setAiOpen(true)}
                        className="flex w-full items-center gap-2 rounded border border-purple-400/30 bg-purple-500/10 px-3 py-2 text-left text-purple-300 hover:bg-purple-500/20"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Ask AI Copilot about {displayedEntity.id}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-slate-500">Select a signal, site, or investigation item to inspect.</div>
              )}
            </div>
          </aside>
        )}

        {/* AI Copilot Slide-over */}
        {aiOpen && (
          <aside className="absolute inset-y-0 right-0 z-30 flex w-full max-w-[380px] flex-col border-l border-purple-400/25 bg-[#070c16] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-400/15 px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-200">
                <Sparkles className="h-4 w-4 text-purple-400" />
                Analyst AI Copilot
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 border-b border-slate-400/15 p-2.5">
              {[
                `Summarize ${activeInv?.id ?? 'INV-2026-041'}`,
                `Root cause for ${displayedEntity?.id ?? 'SIG-901'}`,
                'Draft rollback brief',
              ].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleAiSend(p)}
                  className="rounded-full border border-purple-400/30 bg-purple-500/10 px-2.5 py-1 text-[11px] text-purple-200 hover:bg-purple-500/20"
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
              {aiMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg p-2.5 ${
                    m.role === 'user'
                      ? 'ml-6 bg-cyan-500/15 text-cyan-100'
                      : 'mr-4 border border-slate-400/15 bg-[#0a111f] text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-slate-400/15 p-2.5">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAiSend()}
                placeholder="Ask about signals, evidence, or blast radius..."
                className="flex-1 rounded border border-slate-400/20 bg-[#0a111f] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => handleAiSend()}
                className="rounded bg-purple-600 p-1.5 text-white hover:bg-purple-500"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Status Bar */}
      <footer className="flex h-[24px] shrink-0 items-center justify-between border-t border-slate-400/15 bg-[#070c16] px-3 text-[10px] text-slate-400">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Telemetry Stream Connected
          </span>
          <span className="hidden sm:inline">Read-Only Enforcement Active</span>
        </div>
        <div className="flex items-center gap-3 font-mono">
          <span className="hidden md:inline text-slate-500">⌘K Palette · g+key Nav</span>
          <span>{signals.length} signals</span>
          <span>{investigations.length} cases</span>
          <span className="uppercase">{density}</span>
        </div>
      </footer>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-8 right-4 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-3 rounded-lg border border-slate-400/25 bg-[#0f1829] px-3.5 py-2 text-xs text-slate-100 shadow-xl"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-cyan-400" />
              <span>{t.message}</span>
              {t.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    t.onUndo?.();
                    dismissToast(t.id);
                  }}
                  className="font-semibold text-cyan-300 hover:underline"
                >
                  {t.undoLabel ?? 'Undo'}
                </button>
              )}
              <button type="button" onClick={() => dismissToast(t.id)} className="text-slate-400 hover:text-white">
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Command Palette */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-20"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-400/25 bg-[#0a111f] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Jump to workspace, signal (SIG-901), case, or site..."
              className="w-full rounded-md border border-slate-400/20 bg-[#04070e] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
            />
            <div className="mt-2 max-h-72 space-y-1 overflow-y-auto">
              {ANALYST_WORKSPACES.filter((w) =>
                w.label.toLowerCase().includes(cmdQuery.toLowerCase())
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    navigateToWorkspace(w.id);
                    setCmdOpen(false);
                    setCmdQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/5"
                >
                  <span>{w.label}</span>
                  <span className="font-mono text-[10px] text-slate-500">g {w.key}</span>
                </button>
              ))}
              {signals
                .filter(
                  (s) =>
                    s.id.toLowerCase().includes(cmdQuery.toLowerCase()) ||
                    s.title.toLowerCase().includes(cmdQuery.toLowerCase())
                )
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      selectEntity({ type: 'signal', id: s.id, label: s.title, data: { severity: s.severity, status: s.status } });
                      setCmdOpen(false);
                      setCmdQuery('');
                    }}
                    className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-cyan-200 hover:bg-white/5"
                  >
                    <span className="truncate">{s.id} · {s.title}</span>
                    <span className="font-mono text-[10px] uppercase text-slate-400">Signal</span>
                  </button>
                ))}
              {ANALYST_SITES.filter((site) =>
                site.code.toLowerCase().includes(cmdQuery.toLowerCase()) ||
                site.name.toLowerCase().includes(cmdQuery.toLowerCase())
              ).map((site) => (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => {
                    selectEntity({ type: 'site', id: site.id, label: `${site.code} · ${site.name}`, data: { health: site.health, rttMs: site.rttMs } });
                    setCmdOpen(false);
                    setCmdQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-emerald-200 hover:bg-white/5"
                >
                  <span>{site.code} · {site.name}</span>
                  <span className="font-mono text-[10px] uppercase text-slate-400">Site</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
