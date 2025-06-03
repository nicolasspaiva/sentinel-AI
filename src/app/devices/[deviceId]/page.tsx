
'use client';
import { DeviceMetricsChart } from '@/components/devices/DeviceMetricsChart';
import { AlertItem } from '@/components/alerts/AlertItem';
import { DeviceStatusBadge } from '@/components/dashboard/DeviceStatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, MapPin, Layers, Edit3, Cpu, FileText, RotateCcw, Settings2, Trash2, PlusCircle, Loader2, AlertTriangle as AlertTriangleIcon, SlidersHorizontal, Thermometer, Zap, Save } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { DeviceDataSummaryCard } from '@/components/devices/DeviceDataSummaryCard';
import { SuggestConfigurationChangesCard } from '@/components/devices/SuggestConfigurationChangesCard';
import { useTranslation } from '@/hooks/useTranslation';
import { useEffect, useState, use } from 'react';
import type { Device, DeviceMetricHistory as DeviceMetricHistoryType, Alert as AlertType, MetricParameterConfig, RawAlertData } from '@/lib/types';
import { generateSingleMetricHistory } from '@/data/mock';
import { EditDeviceDialog } from '@/components/devices/EditDeviceDialog';
import { Separator } from '@/components/ui/separator';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { generateRawAlertDataForDevice } from '@/lib/alert-utils';


const iotParameterSchema = z.object({
  expectedValue: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : parseFloat(String(val))),
    z.number().optional().nullable()
  ),
  expectedMin: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : parseFloat(String(val))),
    z.number().optional().nullable()
  ),
  expectedMax: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : parseFloat(String(val))),
    z.number().optional().nullable()
  ),
  alertValue: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : parseFloat(String(val))),
    z.number().optional().nullable()
  ),
  alertThreshold: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : parseFloat(String(val))),
    z.number().optional().nullable()
  ),
}).refine(data => {
    if (data.expectedMin !== undefined && data.expectedMax !== undefined && data.expectedMin !== null && data.expectedMax !== null) {
        if (data.expectedValue === undefined || data.expectedValue === null) { 
             return data.expectedMax >= data.expectedMin;
        }
    }
    return true;
}, {
    message: "Max value must be greater than or equal to Min value for range metrics",
    path: ["expectedMax"], 
});

const deviceParametersFormSchema = (t: (key: string) => string) => z.object({
  parameters: z.record(z.string(), iotParameterSchema).optional(),
});

type DeviceParametersFormValues = z.infer<ReturnType<typeof deviceParametersFormSchema>>;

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


export default function DeviceDetailsPage({ params: paramsFromProps }: { params: { deviceId: string } }) {
  const resolvedParams = use(paramsFromProps);
  const { deviceId } = resolvedParams;

  const t = useTranslation();
  const { toast } = useToast();
  const router = useRouter();
  const [device, setDevice] = useState<Device | null>(null);
  const [metricHistories, setMetricHistories] = useState<DeviceMetricHistoryType[]>([]);
  const [deviceAlerts, setDeviceAlerts] = useState<AlertType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);


  const currentParametersFormSchema = deviceParametersFormSchema(t);
  const { register, handleSubmit, formState: { errors: paramErrors, isSubmitting: isSavingParams }, reset: resetParamsForm } = useForm<DeviceParametersFormValues>({
    resolver: zodResolver(currentParametersFormSchema),
    defaultValues: { parameters: {} }
  });

  const fetchDevice = async () => {
    setIsLoading(true);
    setError(null);
    setMetricHistories([]);
    setDeviceAlerts([]);
    console.log(`[DeviceDetailsPage] Fetching device with ID: ${deviceId} from API...`);
    try {
      const response = await fetch(`/api/devices/${deviceId}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: t('DeviceDetailsPage.error.fetchDeviceError') }));
        throw new Error(errorData.message || `Failed to fetch device: ${response.statusText}`);
      }
      const apiDeviceData: Device = await response.json();
      console.log('[DeviceDetailsPage] Device fetched successfully from API:', apiDeviceData);
      setDevice(apiDeviceData);
      
    } catch (err) {
      console.error(`[DeviceDetailsPage] Error fetching device ${deviceId} from API:`, err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      setDevice(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (deviceId) {
      fetchDevice();
    } else {
      setError(t('DeviceDetailsPage.noDeviceIdProvided') || 'No device ID provided.');
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId, t]);

  useEffect(() => { 
    if (device && device.metrics) {
        const initialParams: Record<string, any> = {};
        device.metrics.forEach(metric => {
            const config = device.parameterConfig?.[metric.name];
            initialParams[metric.name] = {
                expectedValue: config?.expectedValue !== undefined ? String(config.expectedValue) : '',
                expectedMin: config?.expectedMin !== undefined ? String(config.expectedMin) : '',
                expectedMax: config?.expectedMax !== undefined ? String(config.expectedMax) : '',
                alertValue: config?.alertValue !== undefined ? String(config.alertValue) : '',
                alertThreshold: config?.alertThreshold !== undefined ? String(config.alertThreshold) : '',
            };
        });
        resetParamsForm({ parameters: initialParams });
        
        // Generate alerts for the current device
        const rawDeviceAlerts = generateRawAlertDataForDevice(device);
        setDeviceAlerts(mapRawDataToAlerts(rawDeviceAlerts, t));

        // Generate metric histories
        if (device.metrics && device.metrics.length > 0) {
          const histories = device.metrics.map(metric =>
            generateSingleMetricHistory(metric.name, metric.unit, metric.value, 50)
          );
          setMetricHistories(histories);
        } else {
          setMetricHistories([]);
        }


    } else {
      setDeviceAlerts([]); 
      setMetricHistories([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device, t, resetParamsForm]);


  const handleUpdateSuccess = (updatedDevice: Device) => {
    setDevice(updatedDevice); 
    // useEffect [device] will re-generate alerts and metric histories
  };

  const onSaveParameters: SubmitHandler<DeviceParametersFormValues> = async (data) => {
    if (!device || !device.metrics) return;

    const processedParameters: Record<string, MetricParameterConfig> = {};
    for (const metricName in data.parameters) {
        const metricParams = data.parameters[metricName];
        const currentMetric = device.metrics.find(m => m.name === metricName);
        
        if (currentMetric?.isStatusMetric) {
            processedParameters[metricName] = {
                expectedValue: metricParams.expectedValue === undefined || metricParams.expectedValue === null ? undefined : Number(metricParams.expectedValue),
                alertValue: metricParams.alertValue === undefined || metricParams.alertValue === null ? undefined : Number(metricParams.alertValue),
            };
        } else {
            processedParameters[metricName] = {
                expectedMin: metricParams.expectedMin === undefined || metricParams.expectedMin === null ? undefined : Number(metricParams.expectedMin),
                expectedMax: metricParams.expectedMax === undefined || metricParams.expectedMax === null ? undefined : Number(metricParams.expectedMax),
                alertThreshold: metricParams.alertThreshold === undefined || metricParams.alertThreshold === null ? undefined : Number(metricParams.alertThreshold),
            };
        }
    }
    
    try {
      const response = await fetch(`/api/devices/${device.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parameterConfig: processedParameters }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || t('DeviceDetailsPage.iotParamsConfig.error.submitFailed'));
      }
      const updatedDeviceData: Device = await response.json();
      handleUpdateSuccess(updatedDeviceData);
      toast({
        title: t('DeviceDetailsPage.iotParamsConfig.toast.successTitle'),
        description: t('DeviceDetailsPage.iotParamsConfig.toast.successDescription', { deviceName: updatedDeviceData.name }),
      });
    } catch (error) {
      console.error('Error saving IoT parameters:', error);
      toast({
        title: t('Error.genericTitle'),
        description: (error instanceof Error) ? error.message : t('Error.genericDescription'),
        variant: 'destructive',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!device || deleteConfirmationInput !== device.name) {
      toast({
        title: t('DeviceDetailsPage.deleteDevice.error.confirmationMismatchTitle'),
        description: t('DeviceDetailsPage.deleteDevice.error.confirmationMismatchDescription'),
        variant: 'destructive',
      });
      return;
    }
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/devices/${device.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || t('DeviceDetailsPage.deleteDevice.error.apiError'));
      }
      toast({
        title: t('DeviceDetailsPage.deleteDevice.toast.successTitle'),
        description: t('DeviceDetailsPage.deleteDevice.toast.successDescription', { deviceName: device.name }),
      });
      setIsDeleteDialogOpen(false);
      router.push('/devices');
      router.refresh(); 
    } catch (error) {
      console.error('Error deleting device:', error);
      toast({
        title: t('Error.genericTitle'),
        description: (error instanceof Error) ? error.message : t('Error.genericDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };


  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 space-y-2">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p>{t('Loading.text')}</p>
      </div>
    );
  }

  if (error) {
     return (
      <div className="text-center py-10">
        <AlertTriangleIcon className="h-12 w-12 mx-auto mb-4 text-destructive" />
        <p className="text-lg font-semibold text-destructive">{t('DeviceDetailsPage.errorLoadingDevice')}</p>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/devices">{t('DeviceDetailsPage.backToList')}</Link>
        </Button>
      </div>
    );
  }

  if (!device) {
    return (
        <div className="text-center py-10">
            <AlertTriangleIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-semibold text-muted-foreground">{t('DeviceDetailsPage.noDeviceFound')}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t('DeviceDetailsPage.noDeviceFoundSuggestion', { deviceId: deviceId })}</p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/devices">{t('DeviceDetailsPage.backToList')}</Link>
            </Button>
        </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/devices" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        {t('DeviceDetailsPage.backToList')}
      </Link>

      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            {device.name}
            <DeviceStatusBadge status={device.status} className="text-base px-3 py-1" />
          </h1>
          <p className="text-muted-foreground mt-1">{t('DeviceDetailsPage.deviceIdLabel')}: {device.id}</p>
        </div>
        <div className="flex gap-2">
             <EditDeviceDialog 
              device={device} 
              onUpdateSuccess={handleUpdateSuccess}
              open={isEditModalOpen}
              onOpenChange={setIsEditModalOpen}
            >
              <Button variant="outline">
                <Edit3 className="mr-2 h-4 w-4" /> {t('DeviceDetailsPage.editDeviceButton')}
              </Button>
            </EditDeviceDialog>
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" onClick={() => { setIsDeleteDialogOpen(true); setDeleteConfirmationInput(''); }}>
                  <Trash2 className="mr-2 h-4 w-4" /> {t('DeviceDetailsPage.deleteDevice.buttonText')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('DeviceDetailsPage.deleteDevice.dialog.title')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('DeviceDetailsPage.deleteDevice.dialog.description', { deviceName: device.name })}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-2 my-4">
                    <Label htmlFor="deleteConfirmInput" className="text-sm font-medium">
                        {t('DeviceDetailsPage.deleteDevice.dialog.confirmInputLabel', { deviceName: device.name })}
                    </Label>
                    <Input
                        id="deleteConfirmInput"
                        value={deleteConfirmationInput}
                        onChange={(e) => setDeleteConfirmationInput(e.target.value)}
                        placeholder={device.name}
                        className="text-sm"
                    />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t('DeviceDetailsPage.deleteDevice.dialog.cancelButton')}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleConfirmDelete}
                    disabled={deleteConfirmationInput !== device.name || isDeleting}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    {t('DeviceDetailsPage.deleteDevice.dialog.confirmButton')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">{t('DeviceDetailsPage.overviewTab')}</TabsTrigger>
          <TabsTrigger value="metrics">{t('DeviceDetailsPage.metricsTab')}</TabsTrigger>
          <TabsTrigger value="alerts">{t('DeviceDetailsPage.alertsTab', { count: deviceAlerts.length })}</TabsTrigger>
          <TabsTrigger value="parameters">{t('DeviceDetailsPage.parametersTab')}</TabsTrigger>
          <TabsTrigger value="ai-insights">{t('DeviceDetailsPage.aiInsightsTab')}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" /> {t('DeviceDetailsPage.locationCardTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{device.location}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><Layers className="h-5 w-5 text-primary" /> {t('DeviceDetailsPage.typeCardTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{device.type}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><Cpu className="h-5 w-5 text-primary" /> {t('DeviceDetailsPage.lastSeenCardTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{format(new Date(device.lastSeen), "PPPppp")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><FileText className="h-5 w-5 text-primary" /> {t('DeviceDetailsPage.firmwareCardTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{device.firmwareVersion || t('DeviceDetailsPage.notSet')}</p>
              </CardContent>
              <CardFooter>
                <Button variant="outline" size="sm" disabled><RotateCcw className="mr-2 h-4 w-4" /> {t('DeviceDetailsPage.updateFirmwareButton')}</Button>
              </CardFooter>
            </Card>
             <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><Settings2 className="h-5 w-5 text-primary" /> {t('DeviceDetailsPage.currentMetricsCardTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                {device.metrics && device.metrics.length > 0 ? (
                  <ul className="space-y-1">
                  {device.metrics.map(metric => (
                    <li key={metric.name} className="flex justify-between">
                      <span>{metric.name}{metric.isStatusMetric && <Badge variant="outline" className="ml-2 text-xs">{t('DeviceDetailsPage.statusMetricBadge')}</Badge>}:</span>
                      <span className="font-semibold">{metric.value} {metric.unit}</span>
                    </li>
                  ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">{t('DeviceDetailsPage.noMetricsConfiguredOverview')}</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="metrics">
            {metricHistories.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
                {metricHistories.map((history) => (
                    <DeviceMetricsChart key={history.metricName} metricHistory={history} />
                ))}
                </div>
            ) : (
                 <Card>
                    <CardHeader>
                        <CardTitle>{t('DeviceDetailsPage.noMetricHistoryCardTitle')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">
                          {device.metrics && device.metrics.length > 0 
                            ? t('DeviceDetailsPage.noMetricHistoryGenerated') 
                            : t('DeviceDetailsPage.noMetricsConfiguredForHistory')
                          }
                        </p>
                         {!(device.metrics && device.metrics.length > 0) && (
                            <Button variant="outline" className="mt-4" disabled>
                                <PlusCircle className="mr-2 h-4 w-4" /> {t('DeviceDetailsPage.addMetricButtonPlaceholder')}
                            </Button>
                         )}
                    </CardContent>
                </Card>
            )}
        </TabsContent>

        <TabsContent value="alerts">
          {deviceAlerts.length > 0 ? (
            <div className="space-y-4">
              {deviceAlerts.map((alert) => (
                <AlertItem key={alert.id} alert={alert} isResolved={alert.resolved} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">{t('DeviceDetailsPage.noAlerts')}</p>
          )}
        </TabsContent>

        <TabsContent value="parameters">
            <form onSubmit={handleSubmit(onSaveParameters)}>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <SlidersHorizontal className="h-5 w-5 text-primary" />
                            {t('DeviceDetailsPage.iotParamsConfig.title')}
                        </CardTitle>
                        <CardDescription>{t('DeviceDetailsPage.iotParamsConfig.description')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {device.metrics && device.metrics.length > 0 ? (
                            device.metrics.map((metric, index) => {
                                const isStatusTypeMetric = metric.isStatusMetric;
                                return (
                                <div key={metric.name} className="space-y-4">
                                    <div className="space-y-3 p-4 border rounded-md">
                                        <h4 className="text-md font-semibold flex items-center gap-2">
                                            {metric.unit.toLowerCase().includes('temp') && !isStatusTypeMetric && <Thermometer className="h-5 w-5 text-destructive" />}
                                            {metric.unit.toLowerCase().includes('bar') && !isStatusTypeMetric && <Zap className="h-5 w-5 text-blue-500" />}
                                            {metric.name} <span className="text-sm text-muted-foreground">({metric.unit})</span>
                                            {isStatusTypeMetric && <Badge variant="outline" className="text-xs">{t('DeviceDetailsPage.statusMetricBadge')}</Badge>}
                                        </h4>
                                        
                                        {isStatusTypeMetric ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <Label htmlFor={`param-expectedValue-${metric.name}`}>{t('DeviceDetailsPage.iotParamsConfig.expectedValue')}</Label>
                                                    <Input 
                                                        id={`param-expectedValue-${metric.name}`} 
                                                        type="number" 
                                                        step="any"
                                                        placeholder={t('DeviceDetailsPage.iotParamsConfig.placeholder.expectedValue')}
                                                        {...register(`parameters.${metric.name}.expectedValue`)} 
                                                    />
                                                    {paramErrors.parameters?.[metric.name]?.expectedValue && <p className="text-sm text-destructive">{paramErrors.parameters[metric.name]?.expectedValue?.message}</p>}
                                                </div>
                                                <div className="space-y-1">
                                                    <Label htmlFor={`param-alertValue-${metric.name}`}>{t('DeviceDetailsPage.iotParamsConfig.alertValue')}</Label>
                                                    <Input 
                                                        id={`param-alertValue-${metric.name}`} 
                                                        type="number" 
                                                        step="any"
                                                        placeholder={t('DeviceDetailsPage.iotParamsConfig.placeholder.alertValue')}
                                                        {...register(`parameters.${metric.name}.alertValue`)} 
                                                    />
                                                    {paramErrors.parameters?.[metric.name]?.alertValue && <p className="text-sm text-destructive">{paramErrors.parameters[metric.name]?.alertValue?.message}</p>}
                                                    <p className="text-xs text-muted-foreground">{t('DeviceDetailsPage.iotParamsConfig.alertValueHint')}</p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                <div className="space-y-1">
                                                    <Label htmlFor={`param-min-${metric.name}`}>{t('DeviceDetailsPage.iotParamsConfig.expectedMin')}</Label>
                                                    <Input 
                                                        id={`param-min-${metric.name}`} 
                                                        type="number" 
                                                        step="any"
                                                        placeholder={t('DeviceDetailsPage.iotParamsConfig.placeholder.expectedMin')}
                                                        {...register(`parameters.${metric.name}.expectedMin`)} 
                                                    />
                                                    {paramErrors.parameters?.[metric.name]?.expectedMin && <p className="text-sm text-destructive">{paramErrors.parameters[metric.name]?.expectedMin?.message}</p>}
                                                </div>
                                                <div className="space-y-1">
                                                    <Label htmlFor={`param-max-${metric.name}`}>{t('DeviceDetailsPage.iotParamsConfig.expectedMax')}</Label>
                                                    <Input 
                                                        id={`param-max-${metric.name}`} 
                                                        type="number" 
                                                        step="any"
                                                        placeholder={t('DeviceDetailsPage.iotParamsConfig.placeholder.expectedMax')}
                                                        {...register(`parameters.${metric.name}.expectedMax`)} 
                                                    />
                                                    {paramErrors.parameters?.[metric.name]?.expectedMax && <p className="text-sm text-destructive">{paramErrors.parameters[metric.name]?.expectedMax?.message}</p>}
                                                </div>
                                                <div className="space-y-1">
                                                    <Label htmlFor={`param-threshold-${metric.name}`}>{t('DeviceDetailsPage.iotParamsConfig.alertThreshold')}</Label>
                                                    <Input 
                                                        id={`param-threshold-${metric.name}`} 
                                                        type="number" 
                                                        step="any"
                                                        placeholder={t('DeviceDetailsPage.iotParamsConfig.placeholder.alertThreshold')}
                                                        {...register(`parameters.${metric.name}.alertThreshold`)} 
                                                    />
                                                    {paramErrors.parameters?.[metric.name]?.alertThreshold && <p className="text-sm text-destructive">{paramErrors.parameters[metric.name]?.alertThreshold?.message}</p>}
                                                    <p className="text-xs text-muted-foreground">{t('DeviceDetailsPage.iotParamsConfig.alertThresholdHint')}</p>
                                                </div>
                                            </div>
                                        )}
                                        {paramErrors.parameters?.[metric.name] && typeof paramErrors.parameters[metric.name]?.message === 'string' && (
                                            <p className="text-sm text-destructive">{paramErrors.parameters[metric.name]?.message}</p>
                                        )}
                                    </div>
                                    {index < device.metrics.length - 1 && <Separator />}
                                </div>
                            )})
                        ) : (
                            <p className="text-muted-foreground">{t('DeviceDetailsPage.iotParamsConfig.noMetricsToConfigure')}</p>
                        )}
                    </CardContent>
                    {device.metrics && device.metrics.length > 0 && (
                        <CardFooter>
                            <Button type="submit" disabled={isSavingParams} className="ml-auto">
                                {isSavingParams ? (
                                   <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                   <Save className="mr-2 h-4 w-4" />
                                )}
                                {t('DeviceDetailsPage.iotParamsConfig.saveButton')}
                            </Button>
                        </CardFooter>
                    )}
                </Card>
            </form>
        </TabsContent>

        <TabsContent value="ai-insights">
            <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
                <DeviceDataSummaryCard device={device} />
                <SuggestConfigurationChangesCard device={device} alerts={deviceAlerts} />
            </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}
