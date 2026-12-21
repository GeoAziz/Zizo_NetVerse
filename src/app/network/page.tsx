"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/shared/PageHeader';
import MonitoringStrip from '@/components/shared/MonitoringStrip';
import InspectionDrawer, { type InspectionEntity } from '@/components/shared/InspectionDrawer';
import { RoleGuardButton } from '@/components/shared/RoleGuardButton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Activity,
  Bell,
  ChevronRight,
  Cpu,
  Download,
  GitFork,
  Globe,
  Network,
  Pause,
  Play,
  Search,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useViewerPreferences } from '@/contexts/ViewerPreferencesContext';
import {
  VIEWER_ALERTS,
  VIEWER_DATASET_ID,
  VIEWER_DEVICES,
} from '@/lib/viewerFixtures';

interface TickerPacket {
  id: string;
  proto: string;
  src: string;
  dst: string;
  bytes: string;
  flag: 'NORMAL' | 'SUSPICIOUS' | 'BLOCKED';
}

interface NetworkEventItem {
  id: string;
  time: string;
  ageMins: number;
  severity: 'critical' | 'warning' | 'info';
  action: 'BLOCKED' | 'ALERT' | 'OBSERVED';
  proto: string;
  src: string;
  dst: string;
  detail: string;
}

const PACKET_POOL: TickerPacket[] = [
  { id: 'PKT-9041', proto: 'TLSv1.3', src: '10.20.4.18', dst: '185.220.101.4:443', bytes: '1.4 KB', flag: 'SUSPICIOUS' },
  { id: 'PKT-9042', proto: 'DNS', src: '10.20.2.42', dst: 'ns4.edge-sync-telemetry.net', bytes: '512 B', flag: 'SUSPICIOUS' },
  { id: 'PKT-9043', proto: 'HTTPS', src: '10.20.4.31', dst: '104.18.22.41:443', bytes: '18.2 KB', flag: 'NORMAL' },
  { id: 'PKT-9044', proto: 'TCP/SYN', src: '91.240.118.172', dst: '203.0.113.10:22', bytes: '64 B', flag: 'BLOCKED' },
  { id: 'PKT-9045', proto: 'SMB', src: '10.20.4.31', dst: '10.20.1.15:445', bytes: '2.1 KB', flag: 'SUSPICIOUS' },
  { id: 'PKT-9046', proto: 'QUIC', src: '10.20.4.12', dst: '142.250.190.46:443', bytes: '42.8 KB', flag: 'NORMAL' },
];

const RECENT_NETWORK_EVENTS: NetworkEventItem[] = [
  {
    id: 'EVT-881',
    time: '38s ago',
    ageMins: 1,
    severity: 'critical',
    action: 'BLOCKED',
    proto: 'TCP/22',
    src: '91.240.118.172',
    dst: '203.0.113.10 (GW-EDGE-01)',
    detail: 'Inbound SSH brute-force sweep dropped by perimeter ingress ACL #14.',
  },
  {
    id: 'EVT-880',
    time: '2m ago',
    ageMins: 2,
    severity: 'critical',
    action: 'ALERT',
    proto: 'TLSv1.3',
    src: '10.20.4.18 (WS-FIN-04)',
    dst: '185.220.101.4:443',
    detail: 'Periodic 60s outbound C2 heartbeat matched Abuse.ch Feodo indicator.',
  },
  {
    id: 'EVT-879',
    time: '6m ago',
    ageMins: 6,
    severity: 'warning',
    action: 'ALERT',
    proto: 'DNS/TXT',
    src: '10.20.2.42 (SRV-APP-02)',
    dst: 'ns4.edge-sync-telemetry.net',
    detail: 'High-entropy TXT query burst exceeded p99 baseline (4.6 bits/char).',
  },
  {
    id: 'EVT-878',
    time: '11m ago',
    ageMins: 11,
    severity: 'warning',
    action: 'BLOCKED',
    proto: 'TCP/445',
    src: '10.20.4.31 (WS-ENG-11)',
    dst: '10.20.1.15 (DB-CORE-01)',
    detail: 'Cross-VLAN SMB lateral probe denied by Core-VLAN-10 micro-segmentation.',
  },
  {
    id: 'EVT-877',
    time: '34m ago',
    ageMins: 34,
    severity: 'info',
    action: 'OBSERVED',
    proto: 'DHCP',
    src: '00:1B:44:11:3A:B7',
    dst: 'VLAN-90-GUEST (10.20.90.88)',
    detail: 'New endpoint lease assigned in isolated guest wireless segment.',
  },
  {
    id: 'EVT-876',
    time: '3h ago',
    ageMins: 180,
    severity: 'info',
    action: 'OBSERVED',
    proto: 'BGP/BFD',
    src: '203.0.113.10 (GW-EDGE-01)',
    dst: '198.51.100.1 (ISP-UPSTREAM)',
    detail: 'Primary WAN transit session stable (RTT 11.8ms, 0% flap).',
  },
];

export default function NetworkWorkspacePage() {
  const { role } = useAuth();
  const { isReducedMotion } = useViewerPreferences();

  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [streamPaused, setStreamPaused] = useState<boolean>(false);
  const [eventFilter, setEventFilter] = useState<'all' | 'critical' | 'warning'>('all');
  const [timeRange, setTimeRange] = useState<'15m' | '1h' | '24h'>('24h');

  const [tickOffset, setTickOffset] = useState<number>(0);
  const [throughputGbps, setThroughputGbps] = useState<number>(1.46);
  const [avgLatencyMs, setAvgLatencyMs] = useState<number>(14.2);
  const [bwBars, setBwBars] = useState<number[]>([42, 58, 51, 67, 73, 62, 79, 68, 84, 76]);

  const [diagTarget, setDiagTarget] = useState<string>('185.220.101.4');
  const [diagOutput, setDiagOutput] = useState<string>(
    'Ready. Enter an IP or hostname above and launch Ping, Traceroute, or DNS Lookup.'
  );

  const [inspectedEntity, setInspectedEntity] = useState<InspectionEntity | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!demoMode || streamPaused || isReducedMotion) return;
    const interval = setInterval(() => {
      setTickOffset((prev) => (prev + 1) % PACKET_POOL.length);
      setThroughputGbps((prev) => {
        const delta = (Math.random() - 0.48) * 0.14;
        return Number(Math.min(1.89, Math.max(1.18, prev + delta)).toFixed(2));
      });
      setAvgLatencyMs((prev) => {
        const delta = (Math.random() - 0.5) * 1.4;
        return Number(Math.min(21.5, Math.max(10.4, prev + delta)).toFixed(1));
      });
      setBwBars((prev) => [...prev.slice(1), Math.floor(48 + Math.random() * 44)]);
    }, 2800);
    return () => clearInterval(interval);
  }, [demoMode, streamPaused, isReducedMotion]);

  const visiblePackets = Array.from({ length: 4 }, (_, idx) => {
    return PACKET_POOL[(tickOffset + idx) % PACKET_POOL.length];
  });

  const filteredEvents = useMemo(() => {
    const maxMins = timeRange === '15m' ? 15 : timeRange === '1h' ? 60 : 1440;
    return RECENT_NETWORK_EVENTS.filter((ev) => {
      if (ev.ageMins > maxMins) return false;
      if (eventFilter === 'critical') return ev.severity === 'critical';
      if (eventFilter === 'warning') return ev.severity === 'warning';
      return true;
    });
  }, [eventFilter, timeRange]);

  const onlineDevices = VIEWER_DEVICES.filter((d) => d.status === 'online').length;
  const alertingDevices = VIEWER_DEVICES.filter((d) => d.status === 'alerting').length;

  const openAlerts = VIEWER_ALERTS.filter((a) => a.status !== 'resolved');
  const criticalAlerts = openAlerts.filter((a) => a.severity === 'critical').length;

  const handleRunPing = () => {
    const target = diagTarget.trim() || '185.220.101.4';
    setDiagOutput(
      [
        `> ping -c 4 ${target} (Simulated Read-Only ICMP · ${VIEWER_DATASET_ID})`,
        `64 bytes from ${target}: icmp_seq=1 ttl=53 time=23.8 ms`,
        `64 bytes from ${target}: icmp_seq=2 ttl=53 time=24.1 ms`,
        `64 bytes from ${target}: icmp_seq=3 ttl=53 time=23.9 ms`,
        `64 bytes from ${target}: icmp_seq=4 ttl=53 time=24.4 ms`,
        `--- ${target} ping statistics: 4 transmitted, 4 received, 0% packet loss, rtt avg 24.05 ms ---`,
      ].join('\n')
    );
  };

  const handleRunTrace = async () => {
    const target = diagTarget.trim();
    if (!target) {
      setDiagOutput('Enter a valid IP or hostname to run a real traceroute.');
      return;
    }
    setDiagOutput(`> Starting real traceroute to ${target}...`);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';
      const res = await fetch(`${apiBase}/network/trace`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination: target, protocol: 'icmp', max_hops: 30 }),
      });
      if (!res.ok) {
        const errText = await res.text();
        setDiagOutput(`Traceroute request failed (${res.status}): ${errText}`);
        return;
      }
      const data = await res.json();
      setDiagOutput(`Trace queued: ${data.trace_id ?? JSON.stringify(data)}`);
    } catch (err) {
      setDiagOutput(`Traceroute unavailable (backend unreachable): ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleDnsLookup = () => {
    const target = diagTarget.trim() || 'edge-sync-telemetry.net';
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(target);
    setDiagOutput(
      isIp
        ? [
            `> dig -x ${target} +short (Read-Only PTR & ASN Lookup)`,
            `relay-exit-04.tor-node.example.`,
            `ASN: AS205100 · Geo: DE (Frankfurt) · Reputation: HIGH-RISK IOC MATCH`,
          ].join('\n')
        : [
            `> dig ${target} A +noall +answer (Read-Only Resolver Query)`,
            `${target}.    120   IN   A     185.220.101.4`,
            `${target}.    120   IN   TXT   "v=sync1;id=9f8a7c"`,
            `Passive DNS Note: Matched in ZNV Threat Feed (IOC-902).`,
          ].join('\n')
    );
  };

  const handlePcapSnapshot = () => {
    setDiagOutput(
      [
        `> pcap-meta --window 30s --mode read-only`,
        `Captured 412 flow headers (payloads redacted per Viewer RBAC policy).`,
        `Top protocol: TLSv1.3 (64%) · DNS (19%) · QUIC (11%) · SMB (6%).`,
      ].join('\n')
    );
  };

  const handleFlushDns = () => {
    setDiagOutput(`> resolvectl flush-caches\nLocal resolver cache flushed by ${role || 'analyst'}.`);
  };

  const inspectEvent = (ev: NetworkEventItem) => {
    setInspectedEntity({
      type: 'packet',
      id: ev.id,
      title: `${ev.action} · ${ev.proto} (${ev.src})`,
      provenance: 'simulated',
      observedAt: ev.time,
      attributes: {
        Action: ev.action,
        Severity: ev.severity.toUpperCase(),
        Protocol: ev.proto,
        Source: ev.src,
        Destination: ev.dst,
        Summary: ev.detail,
        Dataset: VIEWER_DATASET_ID,
      },
    });
    setDrawerOpen(true);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="Network Hub"
          description="Live operational command center for network activity, endpoint inventory, LAN topology, and WAN transit."
          icon={Network}
        />

        <MonitoringStrip
          demoMode={demoMode}
          onDemoModeChange={setDemoMode}
        />

        {/* 1. Top-Level KPI Strip (Total Devices, Active Alerts, Avg WAN/LAN Latency, System Health) */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Total Monitored Devices */}
          <Link href="/device-inspector" className="block group">
            <Card className="h-full border-border/70 group-hover:border-cyan-500/50 transition-colors">
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono uppercase text-muted-foreground">Total Monitored Devices</p>
                  <p className="mt-1 text-2xl font-semibold text-foreground font-mono">
                    {VIEWER_DEVICES.length}
                  </p>
                  <p className="mt-0.5 text-[11px] font-mono text-muted-foreground">
                    <span className="text-emerald-400">{onlineDevices} Online</span> ·{' '}
                    <span className="text-amber-400">{alertingDevices} Alerting</span>
                  </p>
                </div>
                <Cpu className="h-6 w-6 text-cyan-400/80 shrink-0" />
              </CardContent>
            </Card>
          </Link>

          {/* Active Alerts */}
          <Link href="/alerts" className="block group">
            <Card className="h-full border-border/70 group-hover:border-amber-500/50 transition-colors">
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono uppercase text-muted-foreground">Active Alerts</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-semibold text-amber-300 font-mono">{openAlerts.length}</span>
                    <Badge variant="destructive" className="text-[10px]">
                      {criticalAlerts} CRITICAL
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-cyan-400 group-hover:underline">
                    Open security alert feed →
                  </p>
                </div>
                <Bell className="h-6 w-6 text-amber-400/80 shrink-0" />
              </CardContent>
            </Card>
          </Link>

          {/* Avg WAN / LAN Latency */}
          <Card className="border-border/70">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase text-muted-foreground">Avg WAN / LAN Latency</p>
                <p className="mt-1 text-2xl font-semibold text-cyan-300 font-mono">{avgLatencyMs} ms</p>
                <p className="mt-0.5 text-[11px] font-mono text-muted-foreground">
                  LAN 1.1 ms · WAN 24.3 ms
                </p>
              </div>
              <svg width="74" height="30" viewBox="0 0 74 30" aria-hidden="true" className="shrink-0">
                <polyline
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="2,20 14,17 26,19 38,12 50,15 62,11 72,13"
                />
              </svg>
            </CardContent>
          </Card>

          {/* System Health & Throughput */}
          <Card className="border-border/70">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase text-muted-foreground">System Health</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-emerald-400 font-mono">99.4%</span>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-300">
                    {throughputGbps} Gbps
                  </Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Drop rate 0.02% · Nominal</p>
              </div>
              <svg width="70" height="28" viewBox="0 0 70 28" aria-hidden="true" className="shrink-0">
                <polyline
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="1.9"
                  points="2,18 16,16 30,17 44,11 58,12 68,9"
                />
              </svg>
            </CardContent>
          </Card>
        </div>

        {/* 2. Live Preview Micro-Module Cards (Unified Naming with Sidebar) */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Card 1: Network Activity (/traffic-stream) */}
          <Card className="flex flex-col justify-between hover:border-cyan-500/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="h-5 w-5 text-cyan-400" />
                  <CardTitle className="text-base">Network Activity</CardTitle>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-300 font-mono">
                    {streamPaused ? 'PAUSED' : 'LIVE'}
                  </Badge>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs text-cyan-300">
                  <Link href="/traffic-stream">
                    Open Stream <ChevronRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <CardDescription className="text-xs">
                Live &amp; historical packet stream with local pause buffering and replay scrub.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              <div className="flex items-end gap-1 h-9 px-2 py-1 rounded bg-background/60 border border-border/50" aria-hidden="true">
                {bwBars.map((val, idx) => (
                  <div
                    key={idx}
                    style={{ height: `${Math.max(20, Math.min(100, val))}%` }}
                    className="flex-1 rounded-sm bg-cyan-500/60 transition-all duration-500"
                  />
                ))}
              </div>
              <div className="rounded-md border border-border/60 bg-background/70 divide-y divide-border/40 font-mono text-[11px]">
                {visiblePackets.map((pkt) => (
                  <div key={pkt.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                    <span className="text-cyan-300 shrink-0">{pkt.proto}</span>
                    <span className="truncate text-muted-foreground">
                      {pkt.src} → {pkt.dst}
                    </span>
                    <span
                      className={`shrink-0 text-[10px] ${
                        pkt.flag === 'BLOCKED'
                          ? 'text-rose-400'
                          : pkt.flag === 'SUSPICIOUS'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      {pkt.bytes}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Devices (/device-inspector) */}
          <Card className="flex flex-col justify-between hover:border-cyan-500/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-cyan-400" />
                  <CardTitle className="text-base">Devices</CardTitle>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {VIEWER_DEVICES.length} NODES
                  </Badge>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs text-cyan-300">
                  <Link href="/device-inspector">
                    Open Inventory <ChevronRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <CardDescription className="text-xs">
                Read-only endpoint inventory, segment classification, and observed attributes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md border border-border/60 bg-background/60 p-2">
                  <p className="font-mono text-lg font-semibold text-foreground">2</p>
                  <p className="text-[10px] uppercase font-mono text-muted-foreground">Workstations</p>
                </div>
                <div className="rounded-md border border-border/60 bg-background/60 p-2">
                  <p className="font-mono text-lg font-semibold text-foreground">2</p>
                  <p className="text-[10px] uppercase font-mono text-muted-foreground">Servers / DB</p>
                </div>
                <div className="rounded-md border border-border/60 bg-background/60 p-2">
                  <p className="font-mono text-lg font-semibold text-foreground">1</p>
                  <p className="text-[10px] uppercase font-mono text-muted-foreground">Gateway / IoT</p>
                </div>
              </div>
              <div className="rounded-md border border-border/60 bg-background/70 px-3 py-2 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Latest Observed MAC / IP</span>
                  <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-300">
                    ALERTING
                  </Badge>
                </div>
                <p className="font-mono text-foreground text-[11px]">
                  00:1B:44:11:3A:B7 · 10.20.4.18 (WS-FIN-04 · Corp-VLAN-40)
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: LAN Topology (/network-visualization) */}
          <Card className="flex flex-col justify-between hover:border-cyan-500/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GitFork className="h-5 w-5 text-cyan-400" />
                  <CardTitle className="text-base">LAN Topology</CardTitle>
                  <Badge variant="outline" className="text-[10px] font-mono text-cyan-300 border-cyan-500/40">
                    11 NODES · 12 LINKS
                  </Badge>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs text-cyan-300">
                  <Link href="/network-visualization">
                    Explore 3D Mesh <ChevronRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <CardDescription className="text-xs">
                Interactive 3D local network relationship map across internal VLAN segments.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              <div className="relative h-28 w-full overflow-hidden rounded-md border border-border/60 bg-slate-950/80 flex items-center justify-center">
                <svg viewBox="0 0 260 96" className="w-full h-full max-w-[260px]" aria-hidden="true">
                  <g
                    className={!isReducedMotion && !streamPaused ? 'origin-center animate-[spin_36s_linear_infinite]' : ''}
                    style={{ transformOrigin: '130px 48px' }}
                  >
                    <line x1="130" y1="48" x2="65" y2="22" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.4" />
                    <line x1="130" y1="48" x2="195" y2="24" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.4" />
                    <line x1="130" y1="48" x2="72" y2="76" stroke="#a78bfa" strokeOpacity="0.5" strokeWidth="1.4" />
                    <line x1="130" y1="48" x2="192" y2="74" stroke="#ef4444" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="3 3" />
                    <line x1="65" y1="22" x2="72" y2="76" stroke="#38bdf8" strokeOpacity="0.25" strokeWidth="1" />
                    <circle cx="130" cy="48" r="6" fill="#06b6d4" />
                    <circle cx="65" cy="22" r="4.5" fill="#10b981" />
                    <circle cx="195" cy="24" r="4.5" fill="#10b981" />
                    <circle cx="72" cy="76" r="4.5" fill="#eab308" />
                    <circle cx="192" cy="74" r="5" fill="#ef4444" />
                  </g>
                </svg>
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono">
                  <span className="rounded bg-background/80 px-2 py-0.5 text-cyan-300 border border-border/60">
                    4 Active Subnets
                  </span>
                  <span className="rounded bg-background/80 px-2 py-0.5 text-rose-300 border border-rose-500/40">
                    3 Threat Hosts
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 4: WAN View (/wan-view) */}
          <Card className="flex flex-col justify-between hover:border-cyan-500/50 transition-colors">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="h-5 w-5 text-cyan-400" />
                  <CardTitle className="text-base">WAN View</CardTitle>
                  <Badge variant="outline" className="text-[10px] font-mono text-cyan-300 border-cyan-500/40">
                    14 ARCS · 9 ASNS
                  </Badge>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs text-cyan-300">
                  <Link href="/wan-view">
                    Launch Globe <ChevronRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <CardDescription className="text-xs">
                3D global packet transit globe with vector coastlines, sonar threat hotspots, and live traceroute.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              <div className="relative h-28 w-full overflow-hidden rounded-md border border-border/60 bg-slate-950/80 flex items-center justify-center">
                <svg viewBox="0 0 260 96" className="w-full h-full max-w-[260px]" aria-hidden="true">
                  <circle cx="130" cy="48" r="34" fill="#070d19" stroke="#0ea5e9" strokeOpacity="0.65" strokeWidth="1.5" />
                  <ellipse cx="130" cy="48" rx="18" ry="34" fill="none" stroke="#38bdf8" strokeOpacity="0.3" strokeWidth="1.1" />
                  <ellipse cx="130" cy="48" rx="34" ry="13" fill="none" stroke="#38bdf8" strokeOpacity="0.3" strokeWidth="1.1" />
                  <path
                    d="M 104 42 Q 132 14 158 50"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="1.8"
                    strokeDasharray="4 3"
                    className={!isReducedMotion && !streamPaused ? 'animate-pulse' : ''}
                  />
                  <path d="M 112 58 Q 134 36 152 34" fill="none" stroke="#22d3ee" strokeWidth="1.5" />
                  <circle cx="104" cy="42" r="3" fill="#22d3ee" />
                  <circle cx="158" cy="50" r="3.5" fill="#ef4444" />
                </svg>
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono">
                  <span className="rounded bg-background/80 px-2 py-0.5 text-cyan-300 border border-border/60">
                    12 Global POPs
                  </span>
                  <span className="rounded bg-background/80 px-2 py-0.5 text-amber-300 border border-amber-500/40">
                    RTT 24.3 ms
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 3. Lower Viewport Operational Context: Actionable Activity Feed + Quick Diagnostic Launcher */}
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Recent Network Events / Alert Feed with Pause/Live, Severity Filters & Time-Range Selector */}
          <Card className="lg:col-span-3">
            <CardHeader className="pb-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-cyan-400" />
                    Recent Network Events &amp; Alert Feed
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Perimeter blocks, East-West alerts, and segment observations. Click any row to inspect.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={streamPaused ? 'secondary' : 'outline'}
                    aria-pressed={streamPaused}
                    onClick={() => setStreamPaused((p) => !p)}
                    className="h-7 px-2.5 text-xs gap-1.5 font-mono"
                  >
                    {streamPaused ? <Play className="h-3 w-3 text-emerald-400" /> : <Pause className="h-3 w-3 text-amber-300" />}
                    {streamPaused ? 'Resume Live' : 'Pause'}
                  </Button>
                  <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                    <Link href="/traffic-stream">Full Stream</Link>
                  </Button>
                </div>
              </div>

              {/* Actionable Filter Pills (All, Critical, Warnings) + Time-Range Selector (15m, 1h, 24h) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                <div className="flex items-center gap-1.5" role="group" aria-label="Activity severity filter">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'critical', label: 'Critical' },
                      { id: 'warning', label: 'Warnings' },
                    ] as const
                  ).map((f) => (
                    <Button
                      key={f.id}
                      type="button"
                      size="sm"
                      variant={eventFilter === f.id ? 'default' : 'outline'}
                      aria-pressed={eventFilter === f.id}
                      onClick={() => setEventFilter(f.id)}
                      className="h-7 px-2.5 text-xs"
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>

                <div className="flex items-center gap-1" role="group" aria-label="Time range selector">
                  {(['15m', '1h', '24h'] as const).map((rng) => (
                    <Button
                      key={rng}
                      type="button"
                      size="sm"
                      variant={timeRange === rng ? 'secondary' : 'ghost'}
                      aria-pressed={timeRange === rng}
                      onClick={() => setTimeRange(rng)}
                      className="h-7 px-2 text-xs font-mono"
                    >
                      {rng}
                    </Button>
                  ))}
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-2">
              {filteredEvents.length === 0 ? (
                <div className="rounded-md border border-border/50 bg-muted/10 py-6 text-center text-xs text-muted-foreground">
                  No events in the selected {timeRange} window matching "{eventFilter}".
                </div>
              ) : (
                filteredEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => inspectEvent(ev)}
                    className="w-full text-left rounded-md border border-border/60 bg-background/50 hover:border-cyan-500/50 px-3 py-2 transition flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={ev.severity === 'critical' ? 'destructive' : 'outline'}
                          className={`text-[10px] font-mono ${
                            ev.severity === 'warning'
                              ? 'border-amber-500/40 text-amber-300 bg-amber-500/10'
                              : ev.severity === 'info'
                                ? 'border-cyan-500/40 text-cyan-300'
                                : ''
                          }`}
                        >
                          {ev.action}
                        </Badge>
                        <span className="font-mono text-xs text-cyan-300">{ev.proto}</span>
                        <span className="font-mono text-xs text-foreground truncate">
                          {ev.src} → {ev.dst}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{ev.detail}</p>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground shrink-0">{ev.time}</span>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          {/* Quick Diagnostic Launcher (Ping, Traceroute, DNS Lookup, PCAP, Flush DNS) */}
          <Card className="lg:col-span-2 flex flex-col justify-between">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-cyan-400" />
                Quick Diagnostic Launcher
              </CardTitle>
              <CardDescription className="text-xs">
                Run on-demand Ping, Traceroute, DNS Lookup, or bounded PCAP metadata capture.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <Input
                  value={diagTarget}
                  onChange={(e) => setDiagTarget(e.target.value)}
                  placeholder="IP or hostname (e.g. 185.220.101.4)"
                  aria-label="Diagnostic target IP or hostname"
                  className="h-8 text-xs font-mono"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button type="button" size="sm" onClick={handleRunPing} className="h-8 px-2.5 text-xs gap-1">
                    <Play className="h-3 w-3" />
                    Ping
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={handleRunTrace} className="h-8 px-2.5 text-xs gap-1">
                    <Globe className="h-3 w-3" />
                    Traceroute
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={handleDnsLookup} className="h-8 px-2.5 text-xs gap-1">
                    <Search className="h-3 w-3" />
                    DNS Lookup
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={handlePcapSnapshot} className="h-8 px-2.5 text-xs gap-1">
                    <Download className="h-3 w-3" />
                    PCAP
                  </Button>
                  <RoleGuardButton
                    userRole={role || 'viewer'}
                    requiredRoles={['admin', 'analyst']}
                    label="Flush DNS"
                    onClick={handleFlushDns}
                  />
                </div>
              </div>

              <pre
                aria-live="polite"
                className="mt-3 rounded-md border border-border/70 bg-slate-950/90 p-3 font-mono text-[11px] leading-relaxed text-cyan-200 overflow-x-auto whitespace-pre-wrap min-h-[150px]"
              >
                {diagOutput}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>

      <InspectionDrawer entity={inspectedEntity} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </AppLayout>
  );
}
