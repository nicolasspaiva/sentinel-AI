
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
} from '@/components/ui/sidebar';
import { NAV_ITEMS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { LogOut, Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useEffect, useState } from 'react';
import type { Device } from '@/lib/types';
import { generateRawAlertDataForAllDevices } from '@/lib/alert-utils';

export function AppSidebar() {
  const pathname = usePathname();
  const t = useTranslation();
  const [activeAlertsCount, setActiveAlertsCount] = useState<number | null>(null);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(true);

  useEffect(() => {
    const fetchDeviceDataAndCountAlerts = async () => {
      setIsLoadingAlerts(true);
      try {
        const response = await fetch('/api/devices');
        if (!response.ok) {
          console.error('Sidebar: Failed to fetch devices for alert count');
          setActiveAlertsCount(0); // Default to 0 on error
          return;
        }
        const devices: Device[] = await response.json();
        const rawAlerts = generateRawAlertDataForAllDevices(devices);
        // For the sidebar, we are interested in all potential alerts that are not 'info'
        const activeCriticalOrWarning = rawAlerts.filter(alert => alert.severity === 'critical' || alert.severity === 'warning');
        setActiveAlertsCount(activeCriticalOrWarning.length);
      } catch (error) {
        console.error('Sidebar: Error counting alerts:', error);
        setActiveAlertsCount(0); // Default to 0 on error
      } finally {
        setIsLoadingAlerts(false);
      }
    };

    fetchDeviceDataAndCountAlerts();
    // Optionally, set an interval to refresh the count, e.g., every 60 seconds
    // const intervalId = setInterval(fetchDeviceDataAndCountAlerts, 60000);
    // return () => clearInterval(intervalId);
  }, []);

  return (
    <Sidebar side="left" variant="sidebar" collapsible="icon">
      <SidebarHeader className="p-4">
         <Link href="/dashboard" className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8 text-sidebar-primary group-data-[collapsible=icon]:h-7 group-data-[collapsible=icon]:w-7">
                <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                <path d="M2 17l10 5 10-5"></path>
                <path d="M2 12l10 5 10-5"></path>
                <circle cx="12" cy="12" r="3" fill="currentColor" stroke="hsl(var(--sidebar-background))" strokeWidth="1.5"></circle>
            </svg>
            <span className="text-xl font-semibold text-sidebar-foreground group-data-[collapsible=icon]:hidden">
            {t('AppHeader.title')}
            </span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="flex-1 p-2">
        <SidebarMenu>
          {NAV_ITEMS.map((item) => (
            <SidebarMenuItem key={item.path}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path))}
                tooltip={{ children: t(item.labelKey), className: "translate-x-1" }}
                className={cn(
                  "justify-start",
                  (pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path)))
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <Link href={item.path}>
                  <item.icon className="h-5 w-5" />
                  <span className="group-data-[collapsible=icon]:hidden">{t(item.labelKey)}</span>
                </Link>
              </SidebarMenuButton>
              {item.labelKey === 'AppSidebar.alerts' && (
                (isLoadingAlerts || activeAlertsCount === null) ? (
                  <SidebarMenuBadge className="bg-muted text-muted-foreground group-data-[collapsible=icon]:right-1.5 group-data-[collapsible=icon]:top-1.5 group-data-[collapsible=icon]:h-2 group-data-[collapsible=icon]:w-2 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:text-transparent">
                    <Loader2 className="h-3 w-3 animate-spin group-data-[collapsible=icon]:hidden" />
                    <span className="hidden group-data-[collapsible=icon]:inline">•</span>
                  </SidebarMenuBadge>
                ) : activeAlertsCount > 0 ? (
                  <SidebarMenuBadge className="bg-destructive text-destructive-foreground group-data-[collapsible=icon]:right-1.5 group-data-[collapsible=icon]:top-1.5 group-data-[collapsible=icon]:h-2 group-data-[collapsible=icon]:w-2 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:text-transparent">
                    {activeAlertsCount}
                  </SidebarMenuBadge>
                ) : null 
              )}
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-2">
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton
                    className="justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    tooltip={{ children: t('AppSidebar.logout'), className: "translate-x-1" }}
                >
                    <LogOut className="h-5 w-5" />
                    <span className="group-data-[collapsible=icon]:hidden">{t('AppSidebar.logout')}</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
