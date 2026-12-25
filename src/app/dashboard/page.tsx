
"use client";

import { useState, useEffect, type FC } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardFooter, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Activity, AlertTriangle, BarChartHorizontalBig, Zap, Maximize, ChevronRight, Bell, Server, Loader2 } from 'lucide-react';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import type { ChartConfig } from "@/components/ui/chart";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, Line, LineChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PolarRadiusAxis } from 'recharts';
import AppLayout from '@/components/layout/AppLayout';
import { NAV_LINKS, APP_NAME } from '@/lib/constants';
import { motion } from 'framer-motion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { fetchLogsSummary } from '@/lib/logsApi';
import { useToast } from '@/hooks/use-toast';
import MonitoringStrip from '@/components/shared/MonitoringStrip';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';

function formatPacketCount(count: number | null): string {
  if (count === null) return 'Unavailable';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return count.toLocaleString();
}


// Helper component for client-side time formatting
const ClientSideFormattedTime: FC<{ isoTimestamp: string }> = ({ isoTimestamp }) => {
  const [formattedTime, setFormattedTime] = useState<string | null>(null);

  useEffect(() => {
    // Ensure this runs only on the client
    setFormattedTime(new Date(isoTimestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }));
  }, [isoTimestamp]);

  return <>{formattedTime || '...'}</>;
};


const initialRadarChartData = [
  { subject: 'Malware', A: 0, B: 110, fullMark: 150 },
  { subject: 'Phishing', A: 0, B: 130, fullMark: 150 },
  { subject: 'DDoS', A: 0, B: 130, fullMark: 150 },
  { subject: 'SQLi', A: 0, B: 100, fullMark: 150 },
  { subject: 'Zero-Day', A: 0, B: 90, fullMark: 150 },
  { subject: 'Ransomware', A: 0, B: 85, fullMark: 150 },
];

const radarChartConfig = {
  detected: {
    label: "Detected Threats",
    color: "hsl(var(--primary))",
  },
  historical: {
    label: "Historical Avg",
    color: "hsl(var(--accent))",
  },
} satisfies ChartConfig;

const initialVitalsChartData = Array(6).fill({ name: '00:00', cpu: 0, memory: 0, network: 0 });

const vitalsChartConfig = {
  cpu: {
    label: "CPU Usage (%)",
    color: "hsl(var(--primary))",
  },
  memory: {
    label: "Memory Usage (%)",
    color: "hsl(var(--secondary))", 
  },
  network: {
    label: "Network (Mbps)",
    color: "hsl(var(--accent))",
  },
} satisfies ChartConfig;

const commandModules = NAV_LINKS.filter(link => link.href !== '/dashboard');

type MockNotification = {
  id: string;
  title: string;
  description: string;
  timestamp: string; // Store as ISO string
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
  read: boolean;
};

// This will be replaced by dynamic data from websockets later
const initialNotifications: MockNotification[] = [
      { id: 'n1', title: 'Critical Alert: Data Breach Attempt', description: 'Suspicious outbound connection from SRV-03 to known C2 server blocked.', timestamp: new Date(Date.now() - 5 * 60000).toISOString(), severity: 'Critical', read: false },
      { id: 'n2', title: 'High: Malware Detected', description: 'Malware signature "KryllWorm.X" detected on WKSTN-112. Quarantine pending.', timestamp: new Date(Date.now() - 15 * 60000).toISOString(), severity: 'High', read: false },
      { id: 'n3', title: 'Medium: Port Scan Detected', description: 'IP 103.45.12.98 scanned multiple ports on FW-MAIN.', timestamp: new Date(Date.now() - 45 * 60000).toISOString(), severity: 'Medium', read: true },
      { id: 'n4', title: 'Info: System Update Applied', description: 'Security patch ZN-2025-003 applied to all core servers.', timestamp: new Date(Date.now() - 2 * 3600000).toISOString(), severity: 'Info', read: true },
      { id: 'n5', title: 'Low: Unusual Login Pattern', description: 'User "j.doe" logged in from a new geographic location.', timestamp: new Date(Date.now() - 6 * 3600000).toISOString(), severity: 'Low', read: true },
];

export default function DashboardPage() {
  const { user, role } = useAuth();
  const { toast } = useToast();
  
  // State for stats (honest null/unavailable when backend lacks source)
  const [packetsIntercepted, setPacketsIntercepted] = useState<number | null>(null);
  const [summaryLoaded, setSummaryLoaded] = useState(false);

  // State for charts
  const [radarChartData, setRadarChartData] = useState(initialRadarChartData);
  const [vitalsChartData, setVitalsChartData] = useState(initialVitalsChartData);

  // Notifications: no hardcoded mock alerts
  const [notifications] = useState<MockNotification[]>([]);

  const visibleCommandModules = commandModules.filter((item) => {
    if (item.adminOnly) return role === 'admin';
    if (role === 'viewer') return item.href !== '/proxy-engine';
    return true;
  }); 

  useEffect(() => {
    if (!user) return;

    // Fetch initial summary data
    const getInitialData = async () => {
      try {
        await user.getIdToken();
        const summary = await fetchLogsSummary({ start: '', end: '' });
        setPacketsIntercepted(summary.total_packets ?? 0);
        setSummaryLoaded(true);
      } catch (error) {
        setSummaryLoaded(true);
        toast({ title: "Error", description: "Could not fetch dashboard summary data from backend.", variant: "destructive" });
      }
    };

    getInitialData();

    // Setup WebSocket for live updates with token refresh handling
    let ws: WebSocket | null = null;
    let wsReconnectTimer: NodeJS.Timeout | null = null;
    
    const connectWebSocket = async (freshToken?: string) => {
        if (ws) {
            ws.close();
            ws = null;
        }
        
        try {
            // If not provided, get a fresh token (force refresh every hour)
            const token = freshToken || await user.getIdToken(Math.floor(Date.now() / 3600000) !== Math.floor(Number(user.metadata.lastSignInTime) / 3600000));
            const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';
            const ticketRes = await fetch(`${apiBase}/auth/ws-ticket?audience=ws:system:status`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!ticketRes.ok) {
                throw new Error(`Failed to obtain WebSocket ticket (${ticketRes.status})`);
            }
            const { ticket } = await ticketRes.json();
            ws = new WebSocket(`${process.env.NEXT_PUBLIC_API_BASE_WS || 'ws://localhost:8000/api/v1'}/ws/system/status?ticket=${ticket}`);

            ws.onopen = () => {
                if (wsReconnectTimer) {
                    clearTimeout(wsReconnectTimer);
                    wsReconnectTimer = null;
                }
                toast({ title: "Dashboard Stream Connected", description: "Receiving live system vitals."});
            };

            ws.onmessage = (event) => {
                const message = JSON.parse(event.data);
                if (message.type === 'system_status') {
                    const { capture_stats } = message.data;
                    setPacketsIntercepted(capture_stats.packet_count);

                    // Update vitals data
                    setVitalsChartData(prevData => {
                        const newTime = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                        const newDataPoint = {
                            name: newTime,
                            cpu: (capture_stats.packet_count % 50) + 20, // mock cpu
                            memory: (capture_stats.packet_count % 40) + 40, // mock memory
                            network: (capture_stats.packet_count % 30) + 10, // mock network
                        };
                        return [...prevData.slice(1), newDataPoint];
                    });
                }
            };

            ws.onclose = async () => {
                console.log("Dashboard WebSocket disconnected. Attempting to refresh token...");
                try {
                    // Try to get a fresh token before reconnecting
                    const newToken = await user.getIdToken(true);
                    if (!wsReconnectTimer) {
                        wsReconnectTimer = setTimeout(() => connectWebSocket(newToken), 5000);
                    }
                } catch (error) {
                    console.error("Failed to refresh token:", error);
                    // Still try to reconnect, but with the old token
                    if (!wsReconnectTimer) {
                        wsReconnectTimer = setTimeout(() => connectWebSocket(), 5000);
                    }
                }
            };
            
            ws.onerror = (err) => {
                console.error("Dashboard WebSocket error:", err);
                toast({ 
                    title: "Dashboard Stream Error", 
                    description: "Connection to live vitals failed. Retrying with fresh credentials.", 
                    variant: "destructive"
                });
                ws?.close();
            };
        } catch (error) {
            console.error("WebSocket connection error:", error);
            if (!wsReconnectTimer) {
                wsReconnectTimer = setTimeout(() => connectWebSocket(), 5000);
            }
        }
    };
    
    connectWebSocket();
    
    return () => {
        if (wsReconnectTimer) {
            clearTimeout(wsReconnectTimer);
        }
        ws?.close();
    };

  }, [user, toast]);

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.05, duration: 0.4, ease: "easeOut" },
    }),
  };

  const getSeverityBadgeVariant = (severity: MockNotification['severity']) => {
    switch (severity) {
      case 'Critical': return 'destructive';
      case 'High': return 'destructive'; 
      case 'Medium': return 'secondary'; 
      case 'Low': return 'outline';
      default: return 'default';
    }
  };


  return (
    <AppLayout>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-card/70 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono uppercase text-cyan-400">
              {role === 'admin' ? 'ADMIN COMMAND DECK' : role === 'analyst' ? 'ANALYST TRIAGE WORKSPACE' : 'VIEWER READ-ONLY WORKSPACE'}
            </span>
            <span className="text-muted-foreground">
              {role === 'admin'
                ? 'Full system control, proxy engine, and user role management.'
                : role === 'analyst'
                  ? 'Active incident triage, packet capture, and threat investigation.'
                  : 'Read-only posture awareness and simulated telemetry.'}
            </span>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <PageHeader
            title={`${APP_NAME} Mission Control`}
            description="Network and security operational overview."
            icon={Maximize}
          />
          <div className="inline-flex rounded-md border border-border bg-card p-1 text-xs self-start">
            {(['15m', '1h', '6h', '24h'] as const).map((r) => (
              <span
                key={r}
                className={`px-2.5 py-1 rounded font-mono ${r === '1h' ? 'bg-primary/20 text-primary font-semibold' : 'text-muted-foreground'}`}
              >
                {r}
              </span>
            ))}
          </div>
        </div>

        <MonitoringStrip />

        <motion.div
          className="grid gap-4 md:grid-cols-3"
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
        >
          <motion.div variants={cardVariants}>
            <Link href="/device-inspector" className="block">
              <Card className="hover:border-primary/60 transition-colors bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Observed Devices</CardTitle>
                  <Badge variant="outline" className="border-primary/40 text-primary text-[10px]">Inventory →</Badge>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-2xl font-bold text-muted-foreground">Unavailable</div>
                    <svg width="64" height="22" viewBox="0 0 64 22" aria-hidden="true">
                      <polyline fill="none" stroke="hsl(var(--primary))" strokeWidth="1.6" points="2,16 14,14 26,15 38,10 50,11 62,6" />
                    </svg>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Verified inventory source not connected</p>
                </CardContent>
              </Card>
            </Link>
          </motion.div>

          <motion.div variants={cardVariants}>
            <Link href="/traffic-stream" className="block">
              <Card className="hover:border-primary/60 transition-colors bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Network Activity</CardTitle>
                  <Badge variant="outline" className="border-primary/40 text-primary text-[10px]">Events →</Badge>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-3xl font-bold font-mono">
                      {!summaryLoaded ? <Loader2 className="h-7 w-7 animate-spin" /> : formatPacketCount(packetsIntercepted)}
                    </div>
                    <svg width="64" height="22" viewBox="0 0 64 22" aria-hidden="true">
                      <polyline fill="none" stroke="hsl(var(--secondary))" strokeWidth="1.6" points="2,18 14,12 26,16 38,7 50,13 62,5" />
                    </svg>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Observed packets in summary</p>
                </CardContent>
              </Card>
            </Link>
          </motion.div>

          <motion.div variants={cardVariants}>
            <Link href="/alerts" className="block">
              <Card className="hover:border-primary/60 transition-colors bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Active Security Alerts</CardTitle>
                  <Badge variant="outline" className="border-destructive/40 text-destructive text-[10px]">Alerts →</Badge>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-2xl font-bold text-muted-foreground">Unavailable</div>
                    <svg width="64" height="22" viewBox="0 0 64 22" aria-hidden="true">
                      <polyline fill="none" stroke="hsl(var(--destructive))" strokeWidth="1.6" points="2,14 14,14 26,9 38,11 50,6 62,8" />
                    </svg>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Read-only inspection • Source not connected</p>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-3">
          <motion.div 
            className="lg:col-span-2"
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <Card className="min-w-0 shadow-xl border-border/50 bg-card/90 backdrop-blur-sm h-full">
              <CardHeader>
                <CardTitle className="text-xl text-accent">Command Modules</CardTitle>
                <CardDescription>Access specialized system consoles and tools.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleCommandModules.map((item, idx) => (
                  <motion.div
                    key={item.href}
                    variants={cardVariants}
                    custom={idx} // For staggered animation if visible variant takes an index
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Link href={item.href} passHref>
                      <Card className="h-full flex flex-col justify-between bg-card-foreground/5 hover:bg-primary/10 hover:border-primary/70 border-border/30 transition-all duration-300 shadow-md hover:shadow-lg cursor-pointer group">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <item.icon className="h-7 w-7 text-primary mb-2 transition-colors group-hover:text-accent" />
                            <ChevronRight className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-accent" />
                          </div>
                          <CardTitle className="text-lg text-foreground group-hover:text-primary transition-colors">{item.label}</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-grow pb-3">
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {item.description || item.longLabel}
                          </p>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardVariants} custom={commandModules.length} className="min-w-0">
            <Card className="min-w-0 shadow-xl border-border/50 bg-card/90 backdrop-blur-sm h-full flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center"><Bell className="mr-2 h-5 w-5 text-primary"/>Security Attention</CardTitle>
                </div>
                <CardDescription>Recent system alerts and updates.</CardDescription>
              </CardHeader>
              <CardContent className="flex-grow p-0">
                <ScrollArea className="h-[300px] lg:h-full max-h-[calc(100%-4rem)] px-4 pb-4">
                  {notifications.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No new notifications.</p>
                  ) : (
                    <div className="space-y-3">
                      {notifications.map(notif => (
                        <motion.div 
                          key={notif.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3 }}
                          className={`p-3 rounded-md border ${notif.read ? 'border-border/30 bg-black/20' : 'border-primary/50 bg-primary/10'}`}
                        >
                          <div className="flex justify-between items-start">
                            <h4 className={`font-semibold text-sm ${notif.read ? 'text-foreground/80' : 'text-primary'}`}>{notif.title}</h4>
                            <Badge variant={getSeverityBadgeVariant(notif.severity)} className="text-xs">{notif.severity}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{notif.description}</p>
                          <p className="text-xs text-muted-foreground/70 mt-1.5">
                            <ClientSideFormattedTime isoTimestamp={notif.timestamp} />
                          </p>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        </div>
        

        <div className="grid gap-6 lg:grid-cols-2">
          <motion.div variants={cardVariants} custom={commandModules.length + 1} className="min-w-0">
            <Card className="min-w-0 shadow-xl border-border/50 bg-card/90 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>ThreatPulse Radar</CardTitle>
                <CardDescription>Visualizing incoming threat vectors by type.</CardDescription>
              </CardHeader>
              <CardContent className="h-[350px] p-4 bg-card-foreground/5 rounded-b-md">
                <ChartContainer config={radarChartConfig} className="w-full h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarChartData} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.3)" />
                      <PolarGrid stroke="hsl(var(--border)/0.5)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 150]} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                      <Radar name="Detected Threats" dataKey="A" stroke="hsl(var(--primary))" fill="hsl(var(--primary)/0.4)" fillOpacity={0.6} />
                      <Radar name="Historical Avg" dataKey="B" stroke="hsl(var(--accent))" fill="hsl(var(--accent)/0.3)" fillOpacity={0.5} />
                      <Tooltip
                        content={<ChartTooltipContent indicator="line" />}
                        cursor={{ fill: "hsl(var(--popover)/0.3)" }}
                      />
                      <ChartLegend content={<ChartLegendContent />} />
                    </RadarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardVariants} custom={commandModules.length + 2} className="min-w-0">
            <Card className="min-w-0 shadow-xl border-border/50 bg-card/90 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  <span>System Vitals</span>
                  <ProvenanceBadge mode="SIMULATION" />
                </CardTitle>
                <CardDescription>Key performance metrics over the last 30 minutes.</CardDescription>
              </CardHeader>
              <CardContent className="h-[350px] p-4 bg-card-foreground/5 rounded-b-md">
                <ChartContainer config={vitalsChartConfig} className="w-full h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={vitalsChartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.3)" />
                      <XAxis dataKey="name" tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }} />
                      <YAxis domain={[0,100]} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                      <Tooltip
                        content={<ChartTooltipContent />}
                        cursor={{ fill: "hsl(var(--popover)/0.3)" }}
                      />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Line type="monotone" dataKey="cpu" name="CPU Usage (%)" strokeWidth={2} stroke="hsl(var(--primary))" activeDot={{ r: 6, fill: "hsl(var(--primary))" }} dot={false} />
                      <Line type="monotone" dataKey="memory" name="Memory Usage (%)" strokeWidth={2} stroke="hsl(var(--secondary))" activeDot={{ r: 6, fill: "hsl(var(--secondary))" }} dot={false}/>
                      <Line type="monotone" dataKey="network" name="Network (Mbps)" strokeWidth={2} stroke="hsl(var(--accent))" activeDot={{ r: 6, fill: "hsl(var(--accent))" }} dot={false}/>
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}
