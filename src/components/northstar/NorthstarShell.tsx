'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  LayoutGrid,
  Globe,
  Share2,
  Server,
  Radio,
  Activity,
  AlertTriangle,
  ShieldCheck,
  ClipboardList,
  Search,
  Sparkles,
  Bell,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  ArrowLeft,
  Menu,
  SlidersHorizontal,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  useNorthstar,
  NORTHSTAR_WORKSPACES,
  NorthstarWorkspaceId,
} from '@/contexts/NorthstarContext';
import NorthstarOverlays from '@/components/northstar/NorthstarOverlays';

const WORKSPACE_ICONS: Record<NorthstarWorkspaceId, React.ComponentType<{ className?: string }>> = {
  command: LayoutGrid,
  globe: Globe,
  topology: Share2,
  infrastructure: Server,
  sensors: Radio,
  telemetry: Activity,
  incidents: AlertTriangle,
  config: ShieldCheck,
  audit: ClipboardList,
};

const WORKSPACE_BADGES: Partial<Record<NorthstarWorkspaceId, number>> = {
  infrastructure: 3,
  sensors: 3,
  incidents: 2,
  config: 2,
};

const GROUPS: Array<'Operations' | 'Assets & Visibility' | 'Response & Control'> = [
  'Operations',
  'Assets & Visibility',
  'Response & Control',
];

function formatInspectorValue(value: unknown) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function NorthstarShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const {
    activeWorkspace,
    focusSiteId,
    setFocusSiteId,
    selectedEntity,
    inspHistory,
    goBackInspector,
    inspOpen,
    setInspOpen,
    inspExpanded,
    setInspExpanded,
    navCollapsed,
    setNavCollapsed,
    density,
    toggleDensity,
    setSearchOpen,
    aiOpen,
    setAiOpen,
    notifOpen,
    setNotifOpen,
  } = useNorthstar();

  const [mobNavOpen, setMobNavOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);

  const activeMeta = NORTHSTAR_WORKSPACES.find((w) => w.id === activeWorkspace);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#05080f] text-[#e6edf6]">
      <a
        href="#mainCanvas"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[#22d3ee] focus:px-3 focus:py-2 focus:font-semibold focus:text-[#05080f]"
      >
        Skip to workspace
      </a>

      {/* 1. GLOBAL TOP BAR */}
      <header
        role="banner"
        className="flex h-[54px] shrink-0 items-center justify-between border-b border-slate-400/15 bg-[#080d16] px-3 sm:px-4"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobNavOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/5 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/admin/command" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="h-2.5 w-2.5 rounded-full bg-[#22d3ee] shadow-[0_0_10px_#22d3ee]" />
            <span className="text-sm text-slate-100">NetVerse</span>
          </Link>

          <span className="hidden rounded border border-slate-400/20 bg-[#0c1320] px-2 py-0.5 text-[11px] font-medium text-slate-300 lg:inline-flex">
            Admin Workstation · SIM · DEMO
          </span>

          <span className="text-slate-600">/</span>
          <span className="truncate text-xs font-medium text-[#22d3ee]">
            {activeMeta?.label ?? 'Command Centre'}
          </span>

          {focusSiteId !== 'all' && (
            <button
              type="button"
              onClick={() => setFocusSiteId('all')}
              title="Clear site focus"
              className="ml-1 inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[11px] font-mono text-cyan-300 hover:bg-cyan-400/20"
            >
              <span>Site: {focusSiteId.replace('site-', '').toUpperCase()}</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Center: Global Search Trigger */}
        <div className="hidden max-w-md flex-1 px-4 md:block">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex w-full items-center justify-between rounded-md border border-slate-400/20 bg-[#0c1320] px-3 py-1.5 text-xs text-slate-400 hover:border-slate-400/35 hover:text-slate-200"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              <span>Search sites, devices, incidents, audit…</span>
            </span>
            <kbd className="rounded border border-slate-400/20 px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: AI, Notifications, Density, User */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Global Search"
            className="rounded-md p-2 text-slate-300 hover:bg-white/5 md:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setAiOpen(!aiOpen);
            }}
            aria-pressed={aiOpen}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
              aiOpen
                ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-300'
                : 'border-slate-400/20 bg-[#0c1320] text-slate-200 hover:bg-[#111a2b]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">AI Briefing</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAiOpen(false);
              setNotifOpen(!notifOpen);
            }}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative rounded-md border border-slate-400/20 bg-[#0c1320] p-1.5 text-slate-300 hover:bg-[#111a2b]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 font-mono text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleDensity}
            title={`Density: ${density}`}
            aria-label="Toggle UI density"
            className="hidden rounded-md border border-slate-400/20 bg-[#0c1320] p-1.5 text-slate-300 hover:bg-[#111a2b] sm:inline-flex"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          <div className="ml-1 flex items-center gap-2 rounded-md border border-slate-400/15 bg-[#0c1320] px-2 py-1">
            <span className="hidden text-xs text-slate-300 lg:inline">
              {user?.email?.split('@')[0] || 'Admin'} · <span className="text-cyan-400">{role}</span>
            </span>
            <button
              type="button"
              onClick={() => logout()}
              title="Sign out"
              aria-label="Sign out"
              className="rounded p-1 text-slate-400 hover:bg-white/5 hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* BODY: NAV RAIL + MAIN CANVAS + CONTEXTUAL INSPECTOR */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* 2. PERSISTENT LEFT NAVIGATION RAIL */}
        <nav
          aria-label="Primary Workspaces"
          className={`${
            mobNavOpen ? 'fixed inset-y-[54px] left-0 z-40 flex' : 'hidden md:flex'
          } flex-col border-r border-slate-400/15 bg-[#080d16] transition-all duration-200 ${
            navCollapsed ? 'w-[62px]' : 'w-[238px]'
          }`}
        >
          <div className="flex-1 overflow-y-auto px-2 py-3">
            {GROUPS.map((group) => {
              const items = NORTHSTAR_WORKSPACES.filter((w) => w.group === group);
              return (
                <div key={group} className="mb-4">
                  {!navCollapsed && (
                    <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {group}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    {items.map((ws) => {
                      const Icon = WORKSPACE_ICONS[ws.id];
                      const active = activeWorkspace === ws.id;
                      return (
                        <Link
                          key={ws.id}
                          href={ws.path}
                          onClick={() => setMobNavOpen(false)}
                          aria-current={active ? 'page' : undefined}
                          title={`${ws.label} (G then ${ws.key.toUpperCase()})`}
                          className={`group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition ${
                            active
                              ? 'bg-cyan-400/12 text-[#e6edf6]'
                              : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                          } ${navCollapsed ? 'justify-center px-2' : ''}`}
                        >
                          {active && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[#22d3ee]" />
                          )}
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-[#22d3ee]' : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          />
                          {!navCollapsed && (
                            <>
                              <span className="flex-1 truncate">{ws.label}</span>
                              {WORKSPACE_BADGES[ws.id] !== undefined && (
                                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                                  {WORKSPACE_BADGES[ws.id]}
                                </span>
                              )}
                            </>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-400/15 p-2">
            <button
              type="button"
              onClick={() => setNavCollapsed(!navCollapsed)}
              aria-label={navCollapsed ? 'Expand navigation' : 'Collapse navigation'}
              className="flex w-full items-center justify-center gap-2 rounded-md px-2 py-1.5 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
            >
              {navCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              {!navCollapsed && <span>Collapse Rail ([)</span>}
            </button>
          </div>
        </nav>

        {/* 3. MAIN OPERATIONAL CANVAS */}
        <main
          id="mainCanvas"
          role="main"
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-y-auto bg-[#05080f] p-4 pb-20 md:p-5"
        >
          {children}
        </main>

        {/* 4. EXPANDABLE CONTEXTUAL INSPECTOR */}
        {inspOpen && (
          <aside
            aria-label="Contextual Inspector"
            className={`fixed inset-x-0 bottom-14 z-40 flex h-[76dvh] max-h-[76dvh] flex-col rounded-t-xl border-t border-slate-400/20 bg-[#080d16] shadow-2xl transition-all duration-200 sm:inset-y-[54px] sm:inset-x-auto sm:right-0 sm:bottom-auto sm:h-auto sm:max-h-none sm:rounded-none sm:border-l sm:border-t-0 lg:static lg:inset-auto ${
              inspExpanded ? 'w-full sm:w-[580px] lg:w-[min(580px,54vw)]' : 'w-full sm:w-[372px]'
            }`}
          >
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-400/15 px-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goBackInspector}
                  disabled={inspHistory.length === 0}
                  aria-label="Inspector back"
                  className="rounded p-1 text-slate-400 hover:bg-white/5 disabled:opacity-30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {selectedEntity ? `${selectedEntity.type} Inspector` : 'Inspector'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setInspExpanded(!inspExpanded)}
                  aria-label={inspExpanded ? 'Restore inspector width' : 'Expand inspector'}
                  className="rounded p-1 text-slate-400 hover:bg-white/5 hover:text-slate-200"
                >
                  {inspExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setInspOpen(false)}
                  aria-label="Close inspector"
                  className="rounded p-1 text-slate-400 hover:bg-white/5 hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 text-xs">
              {selectedEntity ? (
                <div className="space-y-3">
                  <div className="rounded-md border border-slate-400/15 bg-[#0c1320] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                        {selectedEntity.type}
                      </span>
                      <span className="rounded bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                        {selectedEntity.id}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold text-slate-100">
                      {selectedEntity.label || selectedEntity.id}
                    </div>
                  </div>

                  {selectedEntity.data && (
                    <div className="divide-y divide-slate-400/10 rounded-md border border-slate-400/15 bg-[#0c1320]">
                      {Object.entries(selectedEntity.data).map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between gap-2 px-3 py-2">
                          <span className="text-slate-400">{k}</span>
                          <span className="max-w-[65%] break-words text-right font-mono text-slate-200">{formatInspectorValue(v)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Link
                      href="/admin/topology"
                      className="rounded border border-slate-400/20 bg-[#0c1320] px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-white/5"
                    >
                      Open in Topology →
                    </Link>
                    <Link
                      href="/admin/infrastructure"
                      className="rounded border border-slate-400/20 bg-[#0c1320] px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-white/5"
                    >
                      Infrastructure →
                    </Link>
                    <Link
                      href="/admin/telemetry"
                      className="rounded border border-slate-400/20 bg-[#0c1320] px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-white/5"
                    >
                      Telemetry →
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-slate-400">
                  Select a site, device, sensor, incident, or audit record to inspect details.
                </p>
              )}
            </div>
          </aside>
        )}
        {!inspOpen && (
          <button
            type="button"
            onClick={() => setInspOpen(true)}
            aria-label="Open contextual inspector"
            className="absolute bottom-4 right-4 z-20 rounded-md border border-cyan-400/30 bg-[#0c1320] px-3 py-2 text-xs font-medium text-cyan-300 shadow-lg hover:bg-cyan-400/10 md:bottom-4"
          >
            Open Inspector
          </button>
        )}
      </div>
      {mobNavOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobNavOpen(false)}
          className="fixed inset-x-0 bottom-14 top-[54px] z-30 bg-black/50 md:hidden"
        />
      )}
      <nav aria-label="Mobile workspace navigation" className="fixed inset-x-0 bottom-0 z-50 flex border-t border-slate-400/15 bg-[#080d16]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {[
          { id: 'command' as const, label: 'Command', Icon: LayoutGrid },
          { id: 'globe' as const, label: 'Globe', Icon: Globe },
          { id: 'incidents' as const, label: 'Incidents', Icon: AlertTriangle },
        ].map(({ id, label, Icon }) => (
          <Link
            key={id}
            href={`/admin/${id}`}
            aria-current={activeWorkspace === id ? 'page' : undefined}
            className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[9px] ${activeWorkspace === id ? 'text-cyan-300' : 'text-slate-400'}`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={mobNavOpen}
          onClick={() => setMobNavOpen((open) => !open)}
          className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[9px] ${mobNavOpen ? 'text-cyan-300' : 'text-slate-400'}`}
        >
          <Menu className="h-4 w-4" />
          Menu
        </button>
      </nav>
      <NorthstarOverlays onUnreadCountChange={setUnreadCount} />
    </div>
  );
}
