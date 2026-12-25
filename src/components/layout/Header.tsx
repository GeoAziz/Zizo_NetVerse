"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { APP_NAME, NAV_LINKS } from '@/lib/constants';
import { Badge } from '@/components/ui/badge';
import { Bell, Clock, Search, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '../ui/button';
import { usePathname, useRouter } from 'next/navigation';
import InspectionDrawer, { type InspectionEntity } from '@/components/shared/InspectionDrawer';
import {
  VIEWER_ALERTS,
  VIEWER_DEVICES,
  VIEWER_INDICATORS,
  alertToInspectionEntity,
  deviceToInspectionEntity,
  indicatorToInspectionEntity,
} from '@/lib/viewerFixtures';

type SearchResultItem = {
  id: string;
  group: 'Workspace' | 'Device' | 'Alert' | 'IOC';
  label: string;
  meta: string;
  href?: string;
  entity?: InspectionEntity;
};

export default function AppHeader() {
  const [currentTime, setCurrentTime] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [inspectedEntity, setInspectedEntity] = useState<InspectionEntity | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifBtnRef = useRef<HTMLButtonElement>(null);
  const accountBtnRef = useRef<HTMLButtonElement>(null);
  const { user, loading, logout, role } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const activeNav = useMemo(
    () => NAV_LINKS.find((l) => pathname === l.href || (l.href !== '/dashboard' && pathname?.startsWith(l.href))),
    [pathname]
  );

  const searchMatches: SearchResultItem[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: SearchResultItem[] = [];

    for (const l of NAV_LINKS) {
      if (role === 'viewer' && l.href === '/proxy-engine') continue;
      if (l.adminOnly && role !== 'admin' && role !== 'network_admin') continue;
      if (
        l.label.toLowerCase().includes(q) ||
        (l.longLabel || '').toLowerCase().includes(q) ||
        l.href.toLowerCase().includes(q)
      ) {
        results.push({
          id: `nav-${l.href}`,
          group: 'Workspace',
          label: l.label,
          meta: l.href,
          href: l.href,
        });
      }
    }

    for (const d of VIEWER_DEVICES) {
      if (
        d.hostname.toLowerCase().includes(q) ||
        d.ip.toLowerCase().includes(q) ||
        d.segment.toLowerCase().includes(q)
      ) {
        results.push({
          id: `dev-${d.id}`,
          group: 'Device',
          label: `${d.hostname} (${d.ip})`,
          meta: d.segment,
          entity: deviceToInspectionEntity(d),
        });
      }
    }

    for (const a of VIEWER_ALERTS) {
      if (
        a.id.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        a.target.toLowerCase().includes(q)
      ) {
        results.push({
          id: `alt-${a.id}`,
          group: 'Alert',
          label: `${a.id}: ${a.title}`,
          meta: a.severity.toUpperCase(),
          entity: alertToInspectionEntity(a),
        });
      }
    }

    for (const ioc of VIEWER_INDICATORS) {
      if (ioc.indicator.toLowerCase().includes(q) || ioc.id.toLowerCase().includes(q)) {
        results.push({
          id: `ioc-${ioc.id}`,
          group: 'IOC',
          label: ioc.indicator,
          meta: ioc.type,
          entity: indicatorToInspectionEntity(ioc),
        });
      }
    }

    return results.slice(0, 10);
  }, [searchQuery, role]);

  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery]);

  const selectResult = (item: SearchResultItem) => {
    setSearchOpen(false);
    setSearchQuery('');
    if (item.href) {
      router.push(item.href);
    } else if (item.entity) {
      setInspectedEntity(item.entity);
      setDrawerOpen(true);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === 'k' && (e.metaKey || e.ctrlKey)) ||
        (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName))
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        if (notifOpen) {
          setNotifOpen(false);
          notifBtnRef.current?.focus();
        }
        if (accountOpen) {
          setAccountOpen(false);
          accountBtnRef.current?.focus();
        }
        if (searchOpen) {
          setSearchOpen(false);
          setSearchQuery('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen, accountOpen, searchOpen]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(
        new Date().toLocaleTimeString('en-US', {
          timeZone: 'UTC',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }) + ' UTC'
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  const openAlerts = VIEWER_ALERTS.filter((a) => a.status === 'open');
  const activeOptionId =
    searchOpen && searchMatches[activeIndex] ? `header-search-opt-${searchMatches[activeIndex].id}` : undefined;

  return (
    <>
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b bg-background/85 px-4 sm:px-6 backdrop-blur-md">
        {/* Region 1: Active Context Breadcrumbs (Sidebar holds brand title) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <SidebarTrigger className="md:hidden shrink-0" />
          <span className="md:hidden text-base font-semibold text-foreground truncate">{APP_NAME}</span>
          <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-2 text-xs font-mono">
            <span className="uppercase tracking-wider text-muted-foreground">
              {activeNav?.group || 'WORKSPACE'}
            </span>
            <span className="text-muted-foreground/50">/</span>
            <span className="text-sm font-sans font-semibold text-foreground whitespace-nowrap">
              {activeNav?.label || (pathname === '/account' ? 'Account & Access' : 'Dashboard')}
            </span>
          </nav>
        </div>

        {/* Region 2: Widened Global Search Combobox & System Clock */}
        <div className="hidden lg:flex items-center gap-3 flex-1 min-w-0 max-w-2xl">
          <div className="relative flex-1 min-w-[260px]">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={searchOpen && searchMatches.length > 0}
              aria-controls="header-search-results"
              aria-activedescendant={activeOptionId}
              aria-label="Global demonstration search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && searchMatches.length > 0) {
                  e.preventDefault();
                  setActiveIndex((i) => (i + 1) % searchMatches.length);
                } else if (e.key === 'ArrowUp' && searchMatches.length > 0) {
                  e.preventDefault();
                  setActiveIndex((i) => (i - 1 + searchMatches.length) % searchMatches.length);
                } else if (e.key === 'Enter' && searchMatches.length > 0) {
                  e.preventDefault();
                  selectResult(searchMatches[activeIndex] || searchMatches[0]);
                }
              }}
              placeholder="Search devices, IPs, alerts, IOCs…"
              className="h-9 w-full rounded-md border border-border bg-background/80 pl-8 pr-20 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            {!searchQuery && (
              <kbd className="pointer-events-none absolute right-2 top-2 inline-flex h-5 items-center gap-1 rounded border border-border bg-muted/70 px-1.5 font-mono text-[10px] text-muted-foreground">
                / · ⌘K
              </kbd>
            )}
            {searchOpen && searchQuery.trim().length > 0 && (
              <div
                id="header-search-results"
                role="listbox"
                aria-label="Search results"
                className="absolute left-0 right-0 top-9 z-50 max-h-80 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg"
              >
                {searchMatches.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-muted-foreground">No matching entities or views.</div>
                ) : (
                  searchMatches.map((item, idx) => (
                    <button
                      key={item.id}
                      id={`header-search-opt-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={idx === activeIndex}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectResult(item)}
                      className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-xs ${
                        idx === activeIndex ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                      }`}
                    >
                      <span className="truncate">
                        <span className="mr-1.5 font-mono text-[10px] uppercase text-cyan-400">[{item.group}]</span>
                        <span className="font-medium text-foreground">{item.label}</span>
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground shrink-0">{item.meta}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="hidden lg:flex items-center text-xs font-mono text-muted-foreground shrink-0">
            <Clock className="h-3.5 w-3.5 mr-1.5 text-cyan-400" />
            <span>{currentTime || 'Loading UTC...'}</span>
          </div>
        </div>

        {/* Region 3: Single Consolidated Telemetry/Role Pill, Notifications & Account */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className={`hidden xl:flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono ${
              role === 'viewer'
                ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            }`}
            title={role === 'viewer' ? 'Read-only Viewer session (Simulated Telemetry)' : 'Active RBAC Session'}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${role === 'viewer' ? 'bg-cyan-400' : 'bg-emerald-400'}`}
              aria-hidden="true"
            />
            <span>{role === 'viewer' ? 'VIEWER · SIMULATED' : `${(role || 'ANALYST').toUpperCase()} · RBAC`}</span>
          </div>

          {/* Notifications Trigger + Popover */}
          <div className="relative">
            <Button
              ref={notifBtnRef}
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Read-only notifications"
              aria-expanded={notifOpen}
              aria-controls="header-notifications-popover"
              onClick={() => {
                setAccountOpen(false);
                setNotifOpen((v) => !v);
              }}
              className="h-9 w-9 relative"
            >
              <Bell className="h-4 w-4" />
              {openAlerts.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-700 px-1 font-mono text-[10px] font-semibold text-white">
                  {openAlerts.length}
                </span>
              )}
            </Button>
            {notifOpen && (
              <div
                id="header-notifications-popover"
                role="dialog"
                aria-label="Notifications"
                className="absolute right-0 top-11 z-50 w-80 rounded-md border border-border bg-popover p-3 shadow-lg"
              >
                <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
                  <span className="text-xs font-semibold">Notifications (Read-Only)</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    aria-label="Close notifications"
                    onClick={() => {
                      setNotifOpen(false);
                      notifBtnRef.current?.focus();
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {VIEWER_ALERTS.slice(0, 3).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        setInspectedEntity(alertToInspectionEntity(a));
                        setDrawerOpen(true);
                      }}
                      className="w-full rounded border border-border/60 bg-background/50 p-2 text-left text-xs hover:border-cyan-500/50 transition"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase text-amber-300">{a.severity}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{a.timestamp}</span>
                      </div>
                      <p className="mt-0.5 font-medium text-foreground truncate">{a.title}</p>
                    </button>
                  ))}
                </div>
                <p className="mt-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
                  Viewer notifications are read-only awareness records.
                </p>
              </div>
            )}
          </div>

          {/* Account Trigger + Popover */}
          {!loading && user && (
            <div className="relative">
              <button
                ref={accountBtnRef}
                type="button"
                aria-label="Account menu"
                aria-expanded={accountOpen}
                aria-controls="header-account-popover"
                onClick={() => {
                  setNotifOpen(false);
                  setAccountOpen((v) => !v);
                }}
                className="flex items-center gap-2.5 rounded-md border border-transparent px-1.5 py-1 hover:border-border hover:bg-accent/40 transition"
              >
                <div className="hidden sm:flex flex-col items-end">
                  <span className="font-medium text-xs sm:text-sm text-foreground">
                    {user.displayName || user.email}
                  </span>
                  <span className="text-[11px] font-mono text-cyan-400">{role?.toUpperCase()}</span>
                </div>
                <Avatar className="h-8 w-8 sm:h-9 sm:w-9">
                  <AvatarImage
                    src={`https://placehold.co/100x100.png?text=${user.email?.[0].toUpperCase() ?? 'A'}`}
                    alt="User Avatar"
                    data-ai-hint="cyborg avatar"
                  />
                  <AvatarFallback>{user.email?.[0].toUpperCase() ?? 'A'}</AvatarFallback>
                </Avatar>
              </button>
              {accountOpen && (
                <div
                  id="header-account-popover"
                  role="dialog"
                  aria-label="Account menu"
                  className="absolute right-0 top-12 z-50 w-56 rounded-md border border-border bg-popover p-1.5 shadow-lg text-xs"
                >
                  <div className="px-2.5 py-2 border-b border-border mb-1">
                    <p className="font-medium text-foreground truncate">{user.displayName || user.email}</p>
                    <p className="font-mono text-[10px] text-muted-foreground uppercase">
                      {role || 'viewer'} · Session
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      router.push('/settings');
                    }}
                    className="flex w-full items-center rounded px-2.5 py-1.5 text-left hover:bg-accent"
                  >
                    Profile &amp; Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      router.push('/account');
                    }}
                    className="flex w-full items-center rounded px-2.5 py-1.5 text-left hover:bg-accent"
                  >
                    Role &amp; Access Request…
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      handleLogout();
                    }}
                    className="flex w-full items-center rounded px-2.5 py-1.5 text-left text-red-400 hover:bg-accent"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <InspectionDrawer entity={inspectedEntity} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </>
  );
}
