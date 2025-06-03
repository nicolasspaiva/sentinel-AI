
'use client';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Device, Metric } from '@/lib/types';
import { DeviceStatusBadge } from './DeviceStatusBadge';
import { DEVICE_TYPE_ICONS } from '@/lib/constants';
import { ArrowRight, Eye } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useTranslation } from '@/hooks/useTranslation';
import { useState, useEffect } from 'react';

interface DeviceCardProps {
  device: Device;
}

export function DeviceCard({ device }: DeviceCardProps) {
  const t = useTranslation();
  const Icon = DEVICE_TYPE_ICONS[device.type] || DEVICE_TYPE_ICONS.Default;
  const [lastSeenFormatted, setLastSeenFormatted] = useState<string | null>(null);
  const [displayableMetrics, setDisplayableMetrics] = useState<Metric[] | null>(null);

  useEffect(() => {
    setLastSeenFormatted(formatDistanceToNow(new Date(device.lastSeen), { addSuffix: true }));
    if (device && device.metrics) {
      setDisplayableMetrics(device.metrics.slice(0, 2));
    } else {
      setDisplayableMetrics([]); // Ensure it's an empty array if metrics are undefined/null
    }
  }, [device.lastSeen, device.metrics]);

  return (
    <Card className="flex flex-col justify-between shadow-lg hover:shadow-xl transition-shadow duration-300">
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <CardTitle className="text-lg font-semibold leading-tight group flex items-center gap-2">
            <Icon className="h-6 w-6 text-primary" />
            <Link href={`/devices/${device.id}`} className="hover:underline group-hover:text-accent transition-colors">
              {device.name}
            </Link>
          </CardTitle>
          <DeviceStatusBadge status={device.status} />
        </div>
        <CardDescription className="text-sm">
          <p>{t('DeviceCard.type', { type: device.type })}</p>
          <p>{t('DeviceCard.location', { location: device.location })}</p>
          {lastSeenFormatted ? (
            <p className="flex items-center gap-1">
              <Eye className="h-4 w-4 text-muted-foreground" />
              {t('DeviceCard.lastSeen', { time: lastSeenFormatted })}
            </p>
          ) : (
            <p className="flex items-center gap-1 h-[20px] animate-pulse">
                <Eye className="h-4 w-4 text-muted-foreground" />
            </p>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">{t('DeviceCard.keyMetrics')}</h4>
          <ul className="space-y-1 text-sm min-h-[40px]">
            {displayableMetrics && displayableMetrics.length > 0 ? (
              displayableMetrics.map((metric) => (
                <li key={metric.name} className="flex justify-between">
                  <span>{metric.name}:</span>
                  <span className="font-semibold">{metric.value} {metric.unit}</span>
                </li>
              ))
            ) : displayableMetrics === null ? (
              <>
                <li className="h-[20px] bg-muted rounded animate-pulse w-3/4"></li>
                <li className="h-[20px] bg-muted rounded animate-pulse w-1/2 mt-1"></li>
              </>
            ) : (
              <li className="text-muted-foreground text-xs">{t('DeviceCard.noMetricsConfigured')}</li>
            )}
          </ul>
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link href={`/devices/${device.id}`}>
            {t('DeviceCard.viewDetails')} <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
