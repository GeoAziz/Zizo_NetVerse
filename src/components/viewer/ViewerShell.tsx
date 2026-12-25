'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Home,
  Compass,
  Globe2,
  AlertOctagon,
  BookOpen,
  FileText,
  Radio,
  Share2,
  Bookmark,
  MessageSquarePlus,
  BellRing,
  Search,
  LogOut,
  Menu,
  X,
  Copy,
  PanelRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useViewer, VIEWER_WORKSPACES, ViewerWorkspaceId } from '@/contexts/ViewerContext';
import { VIEWER_SITES, VIEWER_INCIDENTS } from '@/lib/viewerDemoData';

const ICONS: Record<ViewerWorkspaceId, React.ComponentType<{ className?: string }>> = {
  home: Home,
  explore: Compass,
  globe: Globe2,
  incidents: AlertOctagon,
  knowledge: BookOpen,
  reports: FileText,
  awareness: Radio,
  graph: Share2,
  workspace: Bookmark,
  contributions: MessageSquarePlus,
  subscriptions: BellRing,
};

const GROUPS: Array<'Overview' | 'Intelligence & Assets' | 'Personal'> = [
  'Overview',
  'Intelligence & Assets',
  'Personal',
];

export default function ViewerShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const router = useRouter();
  const {
    activeWorkspace,
    navigateTo,
    selectedEntity,
    selectEntity,
    inspOpen,
    setInspOpen,
    bookmarks,
    toggleBookmark,
    toasts,
    pushToast,
  } = useViewer();

  const [mobNavOpen, setMobNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  const activeMeta = VIEWER_WORKSPACES.find((w) => w.id === activeWorkspace);
  const isBookmarked = selectedEntity ? bookmarks.includes(selectedEntity.id) : false;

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
      {/* Topbar */}
      <header className="flex h-[50px] shrink-0 items-center justify-between border-b border-slate-400/15 bg-[#070c16] px-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobNavOpen((v) => !v)}
            className="rounded p-1.5 text-slate-300 hover:bg-white/5 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/viewer/home" className="flex items-center gap-2 font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#10b981]" />
            <span className="text-sm text-slate-100">NetVerse</span>
          </Link>
          <span className="hidden rounded border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 lg:inline-flex">
            Internal Viewer · Read-Only
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-xs font-medium text-emerald-300">{activeMeta?.label}</span>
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
              inspOpen
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-400/20 bg-[#0a111f] text-slate-300'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
            Inspector
          </button>
          <div className="ml-1 hidden items-center gap-2 border-l border-slate-400/15 pl-2 md:flex">
            <div className="text-right leading-tight">
              <div className="text-xs font-medium text-slate-200">{user?.email?.split('@')[0] ?? 'viewer'}</div>
              <div className="text-[10px] uppercase tracking-wider text-emerald-400">{role ?? 'viewer'}</div>
            </div>
            <button type="button" onClick={handleLogout} title="Sign out" className="rounded p-1.5 text-slate-400 hover:bg-white/5 hover:text-red-400">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Left Navigation */}
        <aside
          className={`${mobNavOpen ? 'absolute inset-y-0 left-0 z-40 flex' : 'hidden'} w-[228px] shrink-0 flex-col border-r border-slate-400/15 bg-[#070c16] md:relative md:flex`}
        >
          <div className="flex-1 overflow-y-auto px-2 py-3">
            {GROUPS.map((group) => (
              <div key={group} className="mb-4">
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {VIEWER_WORKSPACES.filter((w) => w.group === group).map((item) => {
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
                        className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                          active
                            ? 'bg-emerald-500/15 font-medium text-emerald-200 ring-1 ring-emerald-400/30'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-emerald-300' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-[#04070e] p-4 sm:p-5">{children}</main>

        {/* Right Inspector */}
        {inspOpen && (
          <aside className="hidden w-[330px] shrink-0 flex-col border-l border-slate-400/15 bg-[#070c16] lg:flex">
            <div className="flex items-center justify-between border-b border-slate-400/15 px-3 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Inspector</span>
              <button type="button" onClick={() => setInspOpen(false)} className="rounded p-1 text-slate-400 hover:bg-white/5">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {selectedEntity ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                        {selectedEntity.type}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(selectedEntity.id);
                          pushToast(`Copied ${selectedEntity.id}`);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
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

                  <button
                    type="button"
                    onClick={() => toggleBookmark(selectedEntity.id)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-md border py-2 text-xs font-medium ${
                      isBookmarked
                        ? 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                        : 'border-slate-400/20 bg-[#0a111f] text-slate-200 hover:border-emerald-400/40'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {isBookmarked ? 'Bookmarked' : 'Bookmark Item'}
                  </button>
                </div>
              ) : (
                <div className="text-slate-500">Select any item to inspect.</div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Status Bar */}
      <footer className="flex h-[24px] shrink-0 items-center justify-between border-t border-slate-400/15 bg-[#070c16] px-3 text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Internal Viewer · Read-Only Portal
        </span>
        <span className="font-mono">⌘K Search · {bookmarks.length} bookmarks</span>
      </footer>

      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-8 right-4 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <div key={t.id} className="rounded-lg border border-slate-400/25 bg-[#0f1829] px-3.5 py-2 text-xs text-slate-100 shadow-xl">
              {t.message}
            </div>
          ))}
        </div>
      )}

      {/* Command Palette */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-20" onClick={() => setCmdOpen(false)}>
          <div className="w-full max-w-lg rounded-xl border border-slate-400/25 bg-[#0a111f] p-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Jump to workspace, site, or incident..."
              className="w-full rounded-md border border-slate-400/20 bg-[#04070e] px-3 py-2 text-xs text-slate-100"
            />
            <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
              {VIEWER_WORKSPACES.filter((w) => w.label.toLowerCase().includes(cmdQuery.toLowerCase())).map((w) => (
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
              {VIEWER_SITES.filter((s) => s.code.toLowerCase().includes(cmdQuery.toLowerCase())).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    selectEntity({ type: 'site', id: s.id, label: `${s.code} · ${s.name}`, data: { status: s.status, uptime: `${s.uptimePct}%` } });
                    setCmdOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-emerald-200 hover:bg-white/5"
                >
                  <span>{s.code} · {s.name}</span>
                  <span className="text-[10px] text-slate-400">Site</span>
                </button>
              ))}
              {VIEWER_INCIDENTS.filter((i) => i.id.toLowerCase().includes(cmdQuery.toLowerCase())).map((i) => (
                <button
                  key={i.id}
                  type="button"
                  onClick={() => {
                    selectEntity({ type: 'incident', id: i.id, label: i.title, data: { severity: i.severity, status: i.status } });
                    setCmdOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-red-200 hover:bg-white/5"
                >
                  <span>{i.id} · {i.title}</span>
                  <span className="text-[10px] text-slate-400">Incident</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
