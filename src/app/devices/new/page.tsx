
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler, Controller } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import { ArrowLeft, PlusCircle, Save, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Device, DeviceType } from '@/lib/types';

// Zod schema using the t function for messages
const createDeviceFormSchema = (t: (key: string) => string) => z.object({
  name: z.string().min(3, { message: t('RegisterDevicePage.validation.nameMin') }),
  type: z.string().min(1, { message: t('RegisterDevicePage.validation.typeRequired') }), // Device type is now a string ID/name
  location: z.string().min(5, { message: t('RegisterDevicePage.validation.locationMin') }),
  ipAddress: z.string().ip({ message: t('RegisterDevicePage.validation.ipInvalid') }).optional().or(z.literal('')),
  firmwareVersion: z.string().optional(),
});

type CreateDeviceFormValues = z.infer<ReturnType<typeof createDeviceFormSchema>>;

export default function RegisterDevicePage() {
  const t = useTranslation();
  const { toast } = useToast();
  const router = useRouter();
  const currentFormSchema = createDeviceFormSchema(t);

  const [deviceTypes, setDeviceTypes] = useState<DeviceType[]>([]);
  const [isLoadingTypes, setIsLoadingTypes] = useState(true);

  useEffect(() => {
    const fetchDeviceTypes = async () => {
      setIsLoadingTypes(true);
      try {
        const response = await fetch('/api/device-types');
        if (!response.ok) {
          throw new Error(t('RegisterDevicePage.error.fetchTypesError'));
        }
        const data: DeviceType[] = await response.json();
        setDeviceTypes(data);
      } catch (error) {
        console.error('Error fetching device types:', error);
        toast({
          title: t('Error.genericTitle'),
          description: (error instanceof Error) ? error.message : t('Error.genericDescription'),
          variant: 'destructive',
        });
        setDeviceTypes([]); // Set to empty on error
      } finally {
        setIsLoadingTypes(false);
      }
    };
    fetchDeviceTypes();
  }, [t, toast]);

  const { register, handleSubmit, formState: { errors, isSubmitting }, control } = useForm<CreateDeviceFormValues>({
    resolver: zodResolver(currentFormSchema),
    defaultValues: {
      name: '',
      location: '',
      ipAddress: '',
      firmwareVersion: '',
      type: '', // Initialize type as empty
    }
  });

  const onSubmit: SubmitHandler<CreateDeviceFormValues> = async (data) => {
    try {
      const response = await fetch('/api/devices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || t('RegisterDevicePage.error.submitFailed'));
      }

      const newDevice: Device = await response.json();
      console.log('New Device registered via API:', newDevice);

      toast({
        title: t('RegisterDevicePage.toast.successTitle'),
        description: t('RegisterDevicePage.toast.successDescription', { deviceName: newDevice.name }),
      });
      router.push('/devices'); 
      router.refresh(); 
    } catch (error) {
      console.error('Error registering device:', error);
      toast({
        title: t('Error.genericTitle'),
        description: (error instanceof Error) ? error.message : t('Error.genericDescription'),
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Link href="/devices" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        {t('RegisterDevicePage.backToList')}
      </Link>
      <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
        <PlusCircle className="h-7 w-7" />
        {t('RegisterDevicePage.title')}
      </h1>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>{t('RegisterDevicePage.formCardTitle')}</CardTitle>
            <CardDescription>{t('RegisterDevicePage.formCardDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">{t('RegisterDevicePage.label.name')}</Label>
              <Input
                id="name"
                placeholder={t('RegisterDevicePage.placeholder.name')}
                {...register('name')}
                aria-invalid={errors.name ? 'true' : 'false'}
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">{t('RegisterDevicePage.label.type')}</Label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                    disabled={isLoadingTypes || deviceTypes.length === 0}
                  >
                    <SelectTrigger id="type" aria-invalid={errors.type ? 'true' : 'false'}>
                      <SelectValue placeholder={isLoadingTypes ? t('RegisterDevicePage.placeholder.loadingTypes') : t('RegisterDevicePage.placeholder.type')} />
                    </SelectTrigger>
                    <SelectContent>
                      {deviceTypes.map(dt => (
                        <SelectItem key={dt.name} value={dt.name}>{dt.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
               {isLoadingTypes && <p className="text-xs text-muted-foreground mt-1">{t('RegisterDevicePage.loadingTypes')}</p>}
               {!isLoadingTypes && deviceTypes.length === 0 && <p className="text-xs text-destructive mt-1">{t('RegisterDevicePage.noTypesAvailable')}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">{t('RegisterDevicePage.label.location')}</Label>
              <Input
                id="location"
                placeholder={t('RegisterDevicePage.placeholder.location')}
                {...register('location')}
                aria-invalid={errors.location ? 'true' : 'false'}
              />
              {errors.location && <p className="text-sm text-destructive">{errors.location.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="ipAddress">{t('RegisterDevicePage.label.ipAddress')}</Label>
                <Input
                  id="ipAddress"
                  placeholder={t('RegisterDevicePage.placeholder.ipAddress')}
                  {...register('ipAddress')}
                  aria-invalid={errors.ipAddress ? 'true' : 'false'}
                />
                {errors.ipAddress && <p className="text-sm text-destructive">{errors.ipAddress.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="firmwareVersion">{t('RegisterDevicePage.label.firmwareVersion')}</Label>
                <Input
                  id="firmwareVersion"
                  placeholder={t('RegisterDevicePage.placeholder.firmwareVersion')}
                  {...register('firmwareVersion')}
                  aria-invalid={errors.firmwareVersion ? 'true' : 'false'}
                />
                {errors.firmwareVersion && <p className="text-sm text-destructive">{errors.firmwareVersion.message}</p>}
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting || isLoadingTypes || deviceTypes.length === 0} size="lg" className="ml-auto">
              {isSubmitting ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <Save className="mr-2 h-5 w-5" />
              )}
              {t('RegisterDevicePage.submitButton')}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
