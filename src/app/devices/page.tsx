
'use client';
import Link from 'next/link';
import { DeviceStatusBadge } from '@/components/dashboard/DeviceStatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Edit3, PlusCircle, HardDrive, Loader2, AlertTriangle } from 'lucide-react'; // Added AlertTriangle
import { formatDistanceToNow } from 'date-fns';
import { useTranslation } from '@/hooks/useTranslation';
import { useState, useEffect } from 'react';
import type { Device } from '@/lib/types';

export default function ManageDevicesPage() {
  const t = useTranslation();
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const [error, setError] = useState<string | null>(null); // Added error state

  useEffect(() => {
    setIsMounted(true);
    const fetchDevices = async () => {
      setIsLoading(true);
      setError(null); // Reset error before new fetch
      try {
        console.log('[ManageDevicesPage] Fetching devices from /api/devices...');
        const response = await fetch('/api/devices');
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Failed to fetch devices' }));
          throw new Error(errorData.message || `Failed to fetch devices: ${response.statusText}`);
        }
        const data: Device[] = await response.json();
        console.log('[ManageDevicesPage] Devices fetched successfully:', data);
        // Sort by createdAt in descending order (newest first)
        data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setDevices(data);
      } catch (err) {
        console.error('[ManageDevicesPage] Error fetching devices:', err);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsLoading(false);
      }
    };
    fetchDevices();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <HardDrive className="h-7 w-7" />
          {t('DeviceListPage.title')}
        </h1>
        <Button asChild>
          <Link href="/devices/new">
            <PlusCircle className="mr-2 h-5 w-5" />
            {t('DeviceListPage.registerNewDeviceButton')}
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('DeviceListPage.deviceListCardTitle')}</CardTitle>
          <CardDescription>
            {isLoading 
              ? t('Loading.text') 
              : error
              ? t('Error.fetchDevicesError') // Add this translation key
              : t('DeviceListPage.deviceListCardDescription', { count: devices.length })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="ml-2">{t('Loading.text')}</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-10 text-destructive">
              <AlertTriangle className="h-12 w-12 mb-4" />
              <p className="text-lg font-semibold">{t('Error.fetchDevicesErrorTitle')}</p> 
              <p>{error}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t('Error.fetchDevicesErrorSuggestion')}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('DeviceListPage.tableHeaderName')}</TableHead>
                  <TableHead>{t('DeviceListPage.tableHeaderStatus')}</TableHead>
                  <TableHead>{t('DeviceListPage.tableHeaderType')}</TableHead>
                  <TableHead>{t('DeviceListPage.tableHeaderLocation')}</TableHead>
                  <TableHead>{t('DeviceListPage.tableHeaderLastSeen')}</TableHead>
                  <TableHead className="text-right">{t('DeviceListPage.tableHeaderActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devices.map((device) => (
                  <TableRow key={device.id}>
                    <TableCell className="font-medium">
                      <Link href={`/devices/${device.id}`} className="hover:underline text-primary">
                        {device.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <DeviceStatusBadge status={device.status} />
                    </TableCell>
                    <TableCell>{device.type}</TableCell>
                    <TableCell>{device.location}</TableCell>
                    <TableCell>
                      {isMounted && device.lastSeen ? formatDistanceToNow(new Date(device.lastSeen), { addSuffix: true }) : '...'}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/devices/${device.id}`}>
                          <Eye className="mr-1 h-4 w-4" />
                          {t('DeviceListPage.viewAction')}
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" disabled> {/* Placeholder for edit functionality */}
                        <Edit3 className="mr-1 h-4 w-4" />
                        {t('DeviceListPage.editAction')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!isLoading && !error && devices.length === 0 && (
            <p className="py-8 text-center text-muted-foreground">
              {t('DeviceListPage.noDevices')}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
