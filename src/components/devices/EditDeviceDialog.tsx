
'use client';

import { useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import type { Device } from '@/lib/types';

const editDeviceFormSchema = (t: (key: string) => string) =>
  z.object({
    name: z.string().min(3, { message: t('EditDeviceDialog.validation.nameMin') }),
    location: z.string().min(5, { message: t('EditDeviceDialog.validation.locationMin') }),
  });

type EditDeviceFormValues = z.infer<ReturnType<typeof editDeviceFormSchema>>;

interface EditDeviceDialogProps {
  device: Device;
  onUpdateSuccess: (updatedDevice: Device) => void;
  children: React.ReactNode; // To be used as DialogTrigger
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditDeviceDialog({ device, onUpdateSuccess, children, open, onOpenChange }: EditDeviceDialogProps) {
  const t = useTranslation();
  const { toast } = useToast();
  const currentSchema = editDeviceFormSchema(t);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<EditDeviceFormValues>({
    resolver: zodResolver(currentSchema),
    defaultValues: {
      name: device.name,
      location: device.location,
    },
  });

  // Reset form when device prop changes (e.g., after a successful update from parent)
  useEffect(() => {
    if (device) {
      reset({
        name: device.name,
        location: device.location,
      });
    }
  }, [device, reset]);

  const onSubmit: SubmitHandler<EditDeviceFormValues> = async (data) => {
    try {
      const response = await fetch(`/api/devices/${device.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || t('EditDeviceDialog.error.submitFailed'));
      }

      const updatedDevice: Device = await response.json();
      toast({
        title: t('EditDeviceDialog.toast.successTitle'),
        description: t('EditDeviceDialog.toast.successDescription', { deviceName: updatedDevice.name }),
      });
      onUpdateSuccess(updatedDevice); // Notify parent
      onOpenChange(false); // Close dialog
    } catch (error) {
      console.error('Error updating device:', error);
      toast({
        title: t('Error.genericTitle'),
        description: (error instanceof Error) ? error.message : t('Error.genericDescription'),
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('EditDeviceDialog.title')}</DialogTitle>
          <DialogDescription>{t('EditDeviceDialog.description', { deviceName: device.name })}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="edit-device-name">{t('EditDeviceDialog.label.name')}</Label>
            <Input
              id="edit-device-name"
              {...register('name')}
              placeholder={t('EditDeviceDialog.placeholder.name')}
              aria-invalid={errors.name ? 'true' : 'false'}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-device-location">{t('EditDeviceDialog.label.location')}</Label>
            <Input
              id="edit-device-location"
              {...register('location')}
              placeholder={t('EditDeviceDialog.placeholder.location')}
              aria-invalid={errors.location ? 'true' : 'false'}
            />
            {errors.location && <p className="text-sm text-destructive">{errors.location.message}</p>}
          </div>
          <DialogFooter>
            <DialogClose asChild>
                <Button type="button" variant="outline">{t('EditDeviceDialog.cancelButton')}</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting || !Object.keys(dirtyFields).length}>
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {t('EditDeviceDialog.saveButton')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
