'use client';
import { Badge } from '@/components/ui/badge';
import type { DeviceStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';

interface DeviceStatusBadgeProps {
  status: DeviceStatus;
  className?: string;
}

export function DeviceStatusBadge({ status, className }: DeviceStatusBadgeProps) {
  const t = useTranslation();
  
  const statusStyles: Record<DeviceStatus, string> = {
    active: 'bg-[hsl(var(--status-ok))] text-[hsl(var(--status-ok-foreground))] hover:bg-[hsl(var(--status-ok))]',
    inactive: 'bg-[hsl(var(--status-inactive))] text-[hsl(var(--status-inactive-foreground))] hover:bg-[hsl(var(--status-inactive))]',
    anomalous: 'bg-[hsl(var(--status-anomalous))] text-[hsl(var(--status-anomalous-foreground))] hover:bg-[hsl(var(--status-anomalous))] animate-pulse',
  };

  const statusTextKeys: Record<DeviceStatus, string> = {
    active: 'DeviceStatusBadge.active',
    inactive: 'DeviceStatusBadge.inactive',
    anomalous: 'DeviceStatusBadge.anomalous',
  };

  return (
    <Badge className={cn('capitalize', statusStyles[status], className)}>
      {t(statusTextKeys[status])}
    </Badge>
  );
}
