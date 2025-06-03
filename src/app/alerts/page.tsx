
'use client';
import { useState, useEffect } from 'react';
import type { Alert as AlertType, Device, RawAlertData } from '@/lib/types'; // Renamed Alert to AlertType
import { AlertItem } from '@/components/alerts/AlertItem';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Loader2, AlertTriangle as AlertTriangleIcon } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { generateRawAlertDataForAllDevices } from '@/lib/alert-utils';

type SeverityFilter = AlertType['severity'] | 'all';

function mapRawDataToAlerts(rawAlerts: RawAlertData[], t: (key: string, params?: Record<string, string | number>) => string): AlertType[] {
  return rawAlerts.map((raw, index) => ({
    id: `alert-${raw.deviceId}-${raw.metricName}-${raw.timestamp}-${index}`,
    deviceId: raw.deviceId,
    deviceName: raw.deviceName,
    timestamp: raw.timestamp,
    severity: raw.severity,
    message: t(`AlertsPage.generatedAlert.${raw.translationKey}`, { ...raw.translationParams }),
    metricName: raw.metricName,
    metricValue: raw.metricValue,
    expectedValue: raw.expectedValueNumeric,
    resolved: false, 
  }));
}


export default function AlertsPage() {
  const t = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<SeverityFilter>('all');
  const [allAlerts, setAllAlerts] = useState<AlertType[]>([]);
  const [resolvedAlertIds, setResolvedAlertIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filteredActiveAlerts, setFilteredActiveAlerts] = useState<AlertType[]>([]);
  const [filteredResolvedAlerts, setFilteredResolvedAlerts] = useState<AlertType[]>([]);

  useEffect(() => {
    const fetchDevicesAndGenerateAlerts = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/devices');
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || t('Error.fetchGenericError'));
        }
        const devices: Device[] = await response.json();
        if (devices.length > 0) {
            const rawAlertsData = generateRawAlertDataForAllDevices(devices);
            const generated = mapRawDataToAlerts(rawAlertsData, t);
            setAllAlerts(generated);
        } else {
            setAllAlerts([]);
        }
      } catch (err) {
        console.error('Error fetching devices or generating alerts:', err);
        setError(err instanceof Error ? err.message : t('Error.genericDescription'));
        setAllAlerts([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDevicesAndGenerateAlerts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]); 

  useEffect(() => {
    const filterAndCategorizeAlerts = () => {
      const active = allAlerts.filter(alert => !resolvedAlertIds.has(alert.id));
      const resolved = allAlerts.filter(alert => resolvedAlertIds.has(alert.id));

      const filterAlertsLogic = (alertsToFilter: AlertType[]): AlertType[] => {
        return alertsToFilter.filter(alert => {
          const matchesSearch = alert.deviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                alert.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                (alert.metricName && alert.metricName.toLowerCase().includes(searchTerm.toLowerCase()));
          const matchesSeverity = selectedSeverity === 'all' || alert.severity === selectedSeverity;
          return matchesSearch && matchesSeverity;
        });
      };

      setFilteredActiveAlerts(filterAlertsLogic(active));
      setFilteredResolvedAlerts(filterAlertsLogic(resolved));
    };

    filterAndCategorizeAlerts();
  }, [searchTerm, selectedSeverity, allAlerts, resolvedAlertIds]);

  const handleResolveAlert = (alertId: string) => {
    setResolvedAlertIds(prev => new Set(prev).add(alertId));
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
        <p className="text-lg font-semibold text-destructive">{t('Error.genericTitle')}</p>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight">{t('AlertsPage.title')}</h1>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder={t('AlertsPage.searchPlaceholder')}
              className="pl-8 sm:w-[200px] md:w-[250px] lg:w-[300px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select 
            value={selectedSeverity} 
            onValueChange={(value: SeverityFilter) => setSelectedSeverity(value)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={t('AlertsPage.filterSeverityPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('AlertsPage.allSeverities')}</SelectItem>
              <SelectItem value="critical">{t('AlertsPage.critical')}</SelectItem>
              <SelectItem value="warning">{t('AlertsPage.warning')}</SelectItem>
              <SelectItem value="info">{t('AlertsPage.info')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="active">
        <TabsList className="grid w-full grid-cols-2 sm:w-[400px]">
          <TabsTrigger value="active">{t('AlertsPage.activeAlertsTab', { count: filteredActiveAlerts.length })}</TabsTrigger>
          <TabsTrigger value="resolved">{t('AlertsPage.resolvedAlertsTab', { count: filteredResolvedAlerts.length })}</TabsTrigger>
        </TabsList>
        <TabsContent value="active">
          {filteredActiveAlerts.length > 0 ? (
            <div className="space-y-4 mt-4">
              {filteredActiveAlerts.map((alert) => (
                <AlertItem key={alert.id} alert={alert} onResolve={handleResolveAlert} isResolved={false} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground mt-4 text-center py-8">{t('AlertsPage.noActiveAlerts')}</p>
          )}
        </TabsContent>
        <TabsContent value="resolved">
          {filteredResolvedAlerts.length > 0 ? (
          <div className="space-y-4 mt-4">
            {filteredResolvedAlerts.map((alert) => (
              <AlertItem key={alert.id} alert={alert} isResolved={true} />
            ))}
          </div>
          ) : (
            <p className="text-muted-foreground mt-4 text-center py-8">{t('AlertsPage.noResolvedAlerts')}</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
