
'use client'; 

import { useState, useEffect } from 'react';
import { DeviceCard } from '@/components/dashboard/DeviceCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart as BarChartIconLucide, CheckCircle, AlertTriangle as AlertTriangleIcon, XCircle, ListChecks, Loader2 } from 'lucide-react'; 
import { ChartContainer, ChartTooltip, ChartTooltipContent, Bar, XAxis, YAxis, CartesianGrid, BarChart as ActualBarChart } from '@/components/ui/chart';
import type { Device, DeviceStatus } from '@/lib/types';
import { useTranslation } from '@/hooks/useTranslation';

export default function DashboardPage() {
  const t = useTranslation();
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDevices = async () => {
      setIsLoading(true);
      setError(null);
      try {
        console.log('[DashboardPage] Fetching devices from /api/devices...');
        const response = await fetch('/api/devices');
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Failed to fetch devices' }));
          throw new Error(errorData.message || `Failed to fetch devices: ${response.statusText}`);
        }
        const data: Device[] = await response.json();
        console.log('[DashboardPage] Devices fetched successfully:', data);
        setDevices(data);
      } catch (err) {
        console.error('[DashboardPage] Error fetching devices:', err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setIsLoading(false);
      }
    };
    fetchDevices();
  }, []);

  const statusCounts = devices.reduce(
    (acc, device) => {
      acc[device.status]++;
      return acc;
    },
    { active: 0, inactive: 0, anomalous: 0 } as Record<DeviceStatus, number>
  );

  const totalDevices = devices.length;

  const chartData = [
    { status: t('DeviceStatusBadge.active'), count: statusCounts.active, fill: 'hsl(var(--status-ok))' },
    { status: t('DeviceStatusBadge.anomalous'), count: statusCounts.anomalous, fill: 'hsl(var(--status-anomalous))' },
    { status: t('DeviceStatusBadge.inactive'), count: statusCounts.inactive, fill: 'hsl(var(--status-inactive))' },
  ];

  const chartConfig = {
    count: {
      label: t('DashboardPage.totalDevices'),
    },
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-2">{t('Loading.text')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10">
        <AlertTriangleIcon className="h-12 w-12 mx-auto mb-4 text-destructive" />
        <p className="text-lg font-semibold text-destructive">{t('Error.fetchDevicesErrorTitle')}: {error}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t('Error.fetchDevicesErrorSuggestion')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">{t('DashboardPage.title')}</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('DashboardPage.totalDevices')}</CardTitle>
            <ListChecks className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDevices}</div>
            <p className="text-xs text-muted-foreground">{t('DashboardPage.totalDevicesDescription')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('DashboardPage.activeDevices')}</CardTitle>
            <CheckCircle className="h-5 w-5 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statusCounts.active}</div>
            <p className="text-xs text-muted-foreground">{t('DashboardPage.activeDevicesDescription')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('DashboardPage.anomalousDevices')}</CardTitle>
            <AlertTriangleIcon className="h-5 w-5 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statusCounts.anomalous}</div>
            <p className="text-xs text-muted-foreground">{t('DashboardPage.anomalousDevicesDescription')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('DashboardPage.inactiveDevices')}</CardTitle>
            <XCircle className="h-5 w-5 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statusCounts.inactive}</div>
            <p className="text-xs text-muted-foreground">{t('DashboardPage.inactiveDevicesDescription')}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChartIconLucide className="h-6 w-6" /> 
            {t('DashboardPage.deviceStatusOverview')}
          </CardTitle>
        </CardHeader>
        <CardContent className="pl-2">
          {devices.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[200px] w-full">
              <ActualBarChart accessibilityLayer data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="status" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Bar dataKey="count" radius={8} />
              </ActualBarChart>
            </ChartContainer>
          ) : (
            <p className="text-center text-muted-foreground py-4">{t('DashboardPage.noDataForChart')}</p> 
          )}
        </CardContent>
      </Card>
      
      {devices.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {devices.map((device) => (
            <DeviceCard key={device.id} device={device} />
          ))}
        </div>
      ) : (
         !isLoading && !error && <p className="text-center text-muted-foreground py-8">{t('DeviceListPage.noDevices')}</p> 
      )}
    </div>
  );
}

