
import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, AlertTriangle, Settings, LifeBuoy, HardDrive, Zap, Thermometer, Wind } from 'lucide-react';

export interface NavItem {
  path: string;
  labelKey: string; // Changed from label to labelKey for translation
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  {
    path: '/dashboard',
    labelKey: 'AppSidebar.dashboard',
    icon: LayoutDashboard,
  },
  {
    path: '/devices',
    labelKey: 'AppSidebar.devices',
    icon: HardDrive,
  },
  {
    path: '/alerts',
    labelKey: 'AppSidebar.alerts',
    icon: AlertTriangle,
  },
  {
    path: '/configuration',
    labelKey: 'AppSidebar.configuration',
    icon: Settings,
  },
  {
    path: '/support',
    labelKey: 'AppSidebar.support',
    icon: LifeBuoy,
  },
];

export const DEVICE_TYPE_ICONS: Record<string, LucideIcon> = {
  Pump: Zap,
  Sensor: Thermometer,
  Motor: Wind,
  Default: Settings,
};
