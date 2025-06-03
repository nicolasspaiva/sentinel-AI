
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import { ArrowLeft, PlusCircle, Save, Loader2, ListChecks, Settings2, AlertTriangle, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { DeviceType, DefaultMetricDefinition } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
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

const defaultMetricDefinitionSchema = z.object({
  name: z.string().min(1, "Metric name is required"),
  unit: z.string().min(1, "Metric unit is required"),
  valueRange: z.tuple([z.number(), z.number()]).refine(data => data[0] <= data[1], { // Changed to <= to allow same min/max for status
    message: "Min value in range must be less than or equal to max value",
  }),
  precision: z.number().int().min(0, "Precision must be 0 or greater"),
  isStatusMetric: z.boolean().optional(),
});

const createDeviceTypeFormSchema = (t: (key: string) => string) => z.object({
  name: z.string().min(3, { message: t('DeviceTypeManagementPage.validation.nameMin') }),
  defaultMetricsJson: z.string()
    .min(1, { message: t('DeviceTypeManagementPage.validation.metricsJsonRequired')})
    .transform((jsonString, ctx) => {
      try {
        const parsed = JSON.parse(jsonString);
        const metricsValidation = z.array(defaultMetricDefinitionSchema).safeParse(parsed);
        if (!metricsValidation.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('DeviceTypeManagementPage.validation.metricsJsonInvalidSchema') + `: ${metricsValidation.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`,
          });
          return z.NEVER;
        }
        return metricsValidation.data;
      } catch (e) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t('DeviceTypeManagementPage.validation.metricsJsonInvalid'),
        });
        return z.NEVER;
      }
    }),
});

type CreateDeviceTypeFormValues = z.infer<ReturnType<typeof createDeviceTypeFormSchema>>;

export default function DeviceTypeManagementPage() {
  const t = useTranslation();
  const { toast } = useToast();
  const currentFormSchema = createDeviceTypeFormSchema(t);

  const [deviceTypes, setDeviceTypes] = useState<DeviceType[]>([]);
  const [isLoadingTypes, setIsLoadingTypes] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [typeToDelete, setTypeToDelete] = useState<DeviceType | null>(null);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<CreateDeviceTypeFormValues>({
    resolver: zodResolver(currentFormSchema),
    defaultValues: {
      name: '',
      defaultMetricsJson: '[\n  {\n    "name": "Temperature",\n    "unit": "°C",\n    "valueRange": [10, 40],\n    "precision": 1\n  },\n  {\n    "name": "Device Status",\n    "unit": "-",\n    "valueRange": [0, 1],\n    "precision": 0,\n    "isStatusMetric": true\n  }\n]',
    }
  });

  const fetchDeviceTypes = async () => {
    setIsLoadingTypes(true);
    setFetchError(null);
    try {
      const response = await fetch('/api/device-types');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || t('DeviceTypeManagementPage.error.fetchTypesError'));
      }
      const data: DeviceType[] = await response.json();
      setDeviceTypes(data);
    } catch (error) {
      console.error('Error fetching device types:', error);
      setFetchError((error instanceof Error) ? error.message : t('Error.genericDescription'));
      setDeviceTypes([]);
    } finally {
      setIsLoadingTypes(false);
    }
  };

  useEffect(() => {
    fetchDeviceTypes();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmitNewType: SubmitHandler<CreateDeviceTypeFormValues> = async (data) => {
    try {
      const payload = {
        name: data.name,
        defaultMetrics: data.defaultMetricsJson
      };
      const response = await fetch('/api/device-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || t('DeviceTypeManagementPage.error.submitFailed'));
      }

      const newDeviceType: DeviceType = await response.json();
      toast({
        title: t('DeviceTypeManagementPage.toast.successTitle'),
        description: t('DeviceTypeManagementPage.toast.successDescription', { typeName: newDeviceType.name }),
      });
      reset();
      fetchDeviceTypes(); 
    } catch (error) {
      console.error('Error creating device type:', error);
      toast({
        title: t('Error.genericTitle'),
        description: (error instanceof Error) ? error.message : t('Error.genericDescription'),
        variant: 'destructive',
      });
    }
  };

  const openDeleteDialog = (deviceType: DeviceType) => {
    setTypeToDelete(deviceType);
    setDeleteConfirmationInput('');
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDeleteType = async () => {
    if (!typeToDelete || deleteConfirmationInput !== typeToDelete.name) {
      toast({
        title: t('DeviceTypeManagementPage.deleteType.error.confirmationMismatchTitle'),
        description: t('DeviceTypeManagementPage.deleteType.error.confirmationMismatchDescription'),
        variant: 'destructive',
      });
      return;
    }
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/device-types/${encodeURIComponent(typeToDelete.name)}`, {
        method: 'DELETE',
      });
      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.message || t('DeviceTypeManagementPage.deleteType.error.apiError'));
      }
      toast({
        title: t('DeviceTypeManagementPage.deleteType.toast.successTitle'),
        description: t('DeviceTypeManagementPage.deleteType.toast.successDescription', { typeName: typeToDelete.name }),
      });
      setIsDeleteDialogOpen(false);
      setTypeToDelete(null);
      fetchDeviceTypes(); // Refresh the list
    } catch (error) {
      console.error('Error deleting device type:', error);
      toast({
        title: t('Error.genericTitle'),
        description: (error instanceof Error) ? error.message : t('Error.genericDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };


  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Settings2 className="h-7 w-7" />
          {t('DeviceTypeManagementPage.title')}
        </h1>
        <Button variant="outline" asChild>
          <Link href="/configuration">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('DeviceTypeManagementPage.backToConfiguration')}
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('DeviceTypeManagementPage.existingTypesCardTitle')}</CardTitle>
          <CardDescription>
            {isLoadingTypes && t('Loading.text')}
            {!isLoadingTypes && !fetchError && t('DeviceTypeManagementPage.existingTypesCardDescription', { count: deviceTypes.length })}
            {fetchError && <span className="text-destructive">{fetchError}</span>}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingTypes ? (
            <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : fetchError ? (
             <div className="text-center py-4 text-destructive">
                <AlertTriangle className="mx-auto h-8 w-8" />
                <p>{t('Error.fetchGenericError')}</p>
            </div>
          ) : deviceTypes.length > 0 ? (
            <ul className="space-y-3">
              {deviceTypes.map(dt => (
                <li key={dt.name} className="p-4 border rounded-md shadow-sm bg-card">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-primary">{dt.name}</h3>
                      <Badge variant="secondary" className="mt-1">{t('DeviceTypeManagementPage.metricsCount', { count: dt.defaultMetrics.length })}</Badge>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => openDeleteDialog(dt)}
                      disabled={isDeleting && typeToDelete?.name === dt.name}
                    >
                      {isDeleting && typeToDelete?.name === dt.name ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="mr-2 h-4 w-4" />
                      )}
                      {t('DeviceTypeManagementPage.deleteType.buttonText')}
                    </Button>
                  </div>
                  {dt.defaultMetrics.length > 0 && (
                    <div className="mt-2 space-y-1 text-sm">
                      <p className="font-medium text-muted-foreground">{t('DeviceTypeManagementPage.defaultMetricsLabel')}:</p>
                      <ul className="list-disc list-inside pl-2 text-muted-foreground">
                        {dt.defaultMetrics.slice(0, 3).map(m => (
                          <li key={m.name}>{m.name} ({m.unit}) {m.isStatusMetric && <Badge variant="outline" className="ml-1 text-xs">{t('DeviceDetailsPage.statusMetricBadge')}</Badge>}</li>
                        ))}
                        {dt.defaultMetrics.length > 3 && <li>{t('DeviceTypeManagementPage.andMoreMetrics', { count: dt.defaultMetrics.length - 3 })}</li>}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-muted-foreground py-4">{t('DeviceTypeManagementPage.noTypesYet')}</p>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={(open) => {
        if (!open) setTypeToDelete(null); // Clear typeToDelete when dialog closes
        setIsDeleteDialogOpen(open);
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('DeviceTypeManagementPage.deleteType.dialog.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('DeviceTypeManagementPage.deleteType.dialog.description', { typeName: typeToDelete?.name || '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 my-4">
              <Label htmlFor="deleteTypeConfirmInput" className="text-sm font-medium">
                  {t('DeviceTypeManagementPage.deleteType.dialog.confirmInputLabel', { typeName: typeToDelete?.name || '' })}
              </Label>
              <Input
                  id="deleteTypeConfirmInput"
                  value={deleteConfirmationInput}
                  onChange={(e) => setDeleteConfirmationInput(e.target.value)}
                  placeholder={typeToDelete?.name || ''}
                  className="text-sm"
              />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('DeviceTypeManagementPage.deleteType.dialog.cancelButton')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteType}
              disabled={deleteConfirmationInput !== (typeToDelete?.name || '') || isDeleting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              {t('DeviceTypeManagementPage.deleteType.dialog.confirmButton')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <PlusCircle className="h-6 w-6" />
            {t('DeviceTypeManagementPage.addNewTypeCardTitle')}
          </CardTitle>
          <CardDescription>{t('DeviceTypeManagementPage.addNewTypeCardDescription')}</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmitNewType)}>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">{t('DeviceTypeManagementPage.label.typeName')}</Label>
              <Input
                id="name"
                placeholder={t('DeviceTypeManagementPage.placeholder.typeName')}
                {...register('name')}
                aria-invalid={errors.name ? 'true' : 'false'}
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="defaultMetricsJson">{t('DeviceTypeManagementPage.label.defaultMetricsJson')}</Label>
              <Textarea
                id="defaultMetricsJson"
                placeholder={t('DeviceTypeManagementPage.placeholder.defaultMetricsJson')}
                {...register('defaultMetricsJson')}
                className="min-h-[200px] font-mono text-xs"
                aria-invalid={errors.defaultMetricsJson ? 'true' : 'false'}
              />
              <p className="text-xs text-muted-foreground">{t('DeviceTypeManagementPage.hint.defaultMetricsJsonWithStatus')}</p>
              {errors.defaultMetricsJson && <p className="text-sm text-destructive">{errors.defaultMetricsJson.message}</p>}
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting} size="lg" className="ml-auto">
              {isSubmitting ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <Save className="mr-2 h-5 w-5" />
              )}
              {t('DeviceTypeManagementPage.submitButton')}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
