
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_LINKS, ROUTE_PERMISSIONS, type NavGroup, type NavLink } from '@/lib/constants';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { useAuth, type UserRole } from '@/contexts/AuthContext';
import { LogOut } from 'lucide-react';
import { Button } from '../ui/button';
import { useRouter } from 'next/navigation';

// Function to filter links based on user role
const getVisibleLinks = (role: UserRole | null): NavLink[] => {
  if (!role) return [];

  return NAV_LINKS.filter(link => {
    if (link.allowedRoles) {
      return link.allowedRoles.includes(role);
    }
    if (link.adminOnly) {
      return role === 'admin' || role === 'network_admin';
    }
    const permEntry = Object.entries(ROUTE_PERMISSIONS).find(([route]) =>
      link.href.startsWith(route)
    );
    if (permEntry) {
      return permEntry[1].includes(role);
    }
    return true;
  });
};


export default function AppSidebar() {
  const pathname = usePathname();
  const { state } = useSidebar();
  const { role, logout } = useAuth();
  const router = useRouter();
  
  const visibleLinks = getVisibleLinks(role);

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };


  const groups: NavGroup[] = ['OVERVIEW', 'MONITORING', 'INTELLIGENCE', 'ANALYSIS', 'SYSTEM'];

  return (
    <>
      <div className="flex-grow space-y-1">
        {groups.map((group) => {
          const groupLinks = visibleLinks.filter((l) => (l.group || 'OVERVIEW') === group);
          if (groupLinks.length === 0) return null;
          return (
            <SidebarGroup key={group} className="py-1">
              <SidebarGroupLabel className="text-[10px] font-semibold tracking-wider text-muted-foreground/70">
                {group}
              </SidebarGroupLabel>
              <SidebarMenu>
                {groupLinks.map((link) => (
                  <SidebarMenuItem key={link.href}>
                    <Link href={link.href} passHref legacyBehavior>
                      <SidebarMenuButton
                        isActive={pathname === link.href}
                        tooltip={{ children: link.longLabel || link.label, className: "bg-popover text-popover-foreground shadow-lg" }}
                        className={cn(
                          "justify-start",
                          state === 'collapsed' && "justify-center"
                        )}
                      >
                        <link.icon className="shrink-0" />
                        <span className={cn(state === 'collapsed' && "sr-only")}>{link.label}</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          );
        })}
      </div>
      {/* Logout Button at the bottom of the sidebar */}
      <div className="p-2 mt-auto">
         <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              tooltip={{ children: "Log Out", className: "bg-popover text-popover-foreground shadow-lg" }}
              className={cn(
                "justify-start w-full",
                state === 'collapsed' && "justify-center"
              )}
            >
              <LogOut className="shrink-0" />
              <span className={cn(state === 'collapsed' && "sr-only")}>Log Out</span>
            </SidebarMenuButton>
        </SidebarMenuItem>
      </div>
    </>
  );
}
