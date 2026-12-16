
import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, Globe, ListFilter, BotMessageSquare, Network, Settings2, Map, Cpu, GitFork, ShieldAlert, Terminal, LogOut, Users, FileText } from 'lucide-react';

export type UserRole = 'admin' | 'analyst' | 'viewer';

export type NavGroup = 'OVERVIEW' | 'MONITORING' | 'INTELLIGENCE' | 'ANALYSIS' | 'SYSTEM';

export type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  longLabel?: string;
  description?: string;
  adminOnly?: boolean;
  allowedRoles?: UserRole[];
  group?: NavGroup;
};

export const VIEWER_ALLOWED_ROUTES = [
  '/dashboard',
  '/network',
  '/traffic-stream',
  '/device-inspector',
  '/network-visualization',
  '/wan-view',
  '/security',
  '/threat-intelligence',
  '/threat-map',
  '/alerts',
  '/ai-lab',
  '/settings',
];

export const APP_NAME = "Zizo_NetVerse";
export const APP_DESCRIPTION = "Cybersecurity Command Deck";

// Updated NAV_LINKS for Zizo_NetVerse
export const NAV_LINKS: NavLink[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    group: 'OVERVIEW',
    longLabel: 'Dashboard',
    description: 'Central overview of all system operations and alerts.'
  },
  {
    href: '/security-overview',
    label: 'Security Overview',
    icon: ShieldAlert,
    group: 'OVERVIEW',
    longLabel: 'Security Overview',
    description: 'Aggregated organizational security posture and feed health.'
  },
  {
    href: '/alerts',
    label: 'Alerts',
    icon: ShieldAlert,
    group: 'INTELLIGENCE',
    longLabel: 'Security Alerts',
    description: 'Read-only awareness of authorized security alerts.'
  },
  {
    href: '/network',
    label: 'Network Hub',
    icon: Network,
    group: 'MONITORING',
    longLabel: 'Network Hub',
    description: 'Observed network activity, devices and connectivity.'
  },
  {
    href: '/traffic-stream',
    label: 'Network Activity',
    icon: Terminal,
    group: 'MONITORING',
    longLabel: 'Network Activity & Packet Stream',
    description: 'Real-time packet stream, system logs, and alert history.'
  },
  {
    href: '/threat-intelligence',
    label: 'Threat Intel',
    icon: ShieldAlert,
    group: 'INTELLIGENCE',
    longLabel: 'Threat Intelligence Feed',
    description: 'Curated and AI-analyzed threat profiles and indicators.'
  },
  {
    href: '/incidents',
    label: 'Incidents',
    icon: ShieldAlert,
    group: 'INTELLIGENCE',
    allowedRoles: ['admin', 'analyst'],
    longLabel: 'Incidents Management Command Deck',
    description: 'Monitor, investigate, prioritize, and resolve security incidents.'
  },
  {
    href: '/ai-lab',
    label: 'AI Lab',
    icon: BotMessageSquare,
    group: 'ANALYSIS',
    longLabel: 'AI Threat Emulation & Reporting',
    description: 'Simulate attacks, generate reports, and test defenses.'
  },
  {
    href: '/device-inspector',
    label: 'Devices',
    icon: Cpu,
    group: 'MONITORING',
    longLabel: 'Devices & Endpoint Dossier',
    description: 'Detailed information and controls for specific network devices.'
  },
  {
    href: '/network-visualization',
    label: 'LAN Topology',
    icon: GitFork,
    group: 'MONITORING',
    longLabel: 'LAN Topology (3D Local Network)',
    description: '3D visualization of local network devices and connections.'
  },
  {
    href: '/wan-view',
    label: 'WAN View',
    icon: Globe,
    group: 'MONITORING',
    longLabel: 'WAN View (Global Traffic Monitor)',
    description: 'Real-time 3D globe visualizing global packet travel.'
  },
  {
    href: '/threat-map',
    label: 'Threat Map',
    icon: Map,
    group: 'INTELLIGENCE',
    longLabel: 'Global Threat Activity Map',
    description: 'Visualize active and historical cyber threats globally.'
  },
  {
    href: '/proxy-engine',
    label: 'Proxy Engine',
    icon: Network,
    group: 'SYSTEM',
    adminOnly: true,
    longLabel: 'Proxy & Interception Engine',
    description: 'Configure and monitor proxy servers and interception rules.'
  },
  {
    href: '/settings',
    label: 'Settings',
    icon: Settings2,
    group: 'SYSTEM',
    longLabel: 'Profile & Preferences',
    description: 'Manage appearance, accessibility preferences, and system configuration.',
  },
];
