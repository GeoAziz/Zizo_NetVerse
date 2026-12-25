
'use client';
import type { PropsWithChildren } from 'react';
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from './Sidebar';
import AppHeader from './Header';
import { APP_NAME, ROUTE_PERMISSIONS } from '@/lib/constants';
import { useAuth, type UserRole } from '@/contexts/AuthContext';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ForbiddenState } from '@/components/shared/ForbiddenState';

// Define a map of the default page for each role
const roleDefaultPages: Record<UserRole, string> = {
  admin: '/admin/command',
  platform_admin: '/platform-admin/command',
  network_admin: '/admin/command',
  analyst: '/incidents',
  network_analyst: '/incidents',
  responder: '/responder/command',
  viewer: '/security-overview',
  stakeholder: '/stakeholder/home',
};


export default function AppLayout({ children }: PropsWithChildren) {
  const { user, loading, role } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="ml-4 text-lg text-muted-foreground">Authenticating & Preparing Your Deck...</p>
        </div>
    );
  }

  // If the user is loaded but has no role yet, they are not fully authenticated.
  // This can happen for a split second while claims are loading.
  if (!user || !role) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg text-muted-foreground">Finalizing session...</p>
      </div>
    );
  }

  // Enforce central route-to-role authorization with zero data flash.
  const matchedRoute = pathname
    ? Object.keys(ROUTE_PERMISSIONS).find((route) => pathname.startsWith(route))
    : undefined;
  const isAuthorized = !matchedRoute || ROUTE_PERMISSIONS[matchedRoute].includes(role);

  if (!isAuthorized) {
    return (
      <ForbiddenState
        fallbackPath={roleDefaultPages[role]}
      />
    );
  }

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon" variant="sidebar" className="border-r border-sidebar-border" >
        <SidebarHeader className="p-4">
          <h1 className="text-2xl font-semibold text-primary group-data-[collapsible=icon]:hidden">
            {APP_NAME}
          </h1>
           <div className="block group-data-[collapsible=icon]:hidden text-xs text-muted-foreground">
            Role: <span className="font-bold text-accent">{role.charAt(0).toUpperCase() + role.slice(1)}</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <AppSidebar />
        </SidebarContent>
        <SidebarFooter className="px-4 pt-3 pb-14 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden border-t border-sidebar-border/50">
          © {new Date().getFullYear()} {APP_NAME}
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex min-h-svh flex-col min-w-0">
        <AppHeader />
        <main className="flex-1 min-w-0 p-6 bg-background/95 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(53,198,232,0.12),rgba(255,255,255,0))]">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
