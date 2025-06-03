
'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Save, BellRing, Activity, Settings2, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import Link from 'next/link';

export default function ConfigurationPage() {
  const t = useTranslation();

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight">{t('ConfigurationPage.title')}</h1>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-6 w-6 text-primary" /> 
            {t('ConfigurationPage.deviceTypesCardTitle')}
          </CardTitle>
          <CardDescription>
            {t('ConfigurationPage.deviceTypesCardDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
           <Button asChild variant="outline">
            <Link href="/configuration/device-types">
              {t('ConfigurationPage.manageDeviceTypesButton')}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      <Separator />

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" /> 
            {t('ConfigurationPage.anomalyDetectionCardTitle')}
          </CardTitle>
          <CardDescription>
            {t('ConfigurationPage.anomalyDetectionCardDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="tempThreshold">{t('ConfigurationPage.defaultTempThreshold')}</Label>
              <Input id="tempThreshold" type="number" defaultValue="40" className="mt-1" />
              <p className="text-xs text-muted-foreground mt-1">{t('ConfigurationPage.defaultTempThresholdDescription')}</p>
            </div>
            <div>
              <Label htmlFor="pressureThreshold">{t('ConfigurationPage.defaultPressureThreshold')}</Label>
              <Input id="pressureThreshold" type="number" defaultValue="15" className="mt-1" />
              <p className="text-xs text-muted-foreground mt-1">{t('ConfigurationPage.defaultPressureThresholdDescription')}</p>
            </div>
          </div>
          <div>
            <Label htmlFor="sensitivity">{t('ConfigurationPage.detectionSensitivity')}</Label>
            <Input id="sensitivity" placeholder={t('ConfigurationPage.detectionSensitivityPlaceholder')} className="mt-1" />
            <p className="text-xs text-muted-foreground mt-1">{t('ConfigurationPage.detectionSensitivityDescription')}</p>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellRing className="h-6 w-6 text-primary" /> 
            {t('ConfigurationPage.notificationPreferencesCardTitle')}
          </CardTitle>
          <CardDescription>
            {t('ConfigurationPage.notificationPreferencesCardDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label htmlFor="emailNotifications">{t('ConfigurationPage.emailForNotifications')}</Label>
            <Input id="emailNotifications" type="email" placeholder={t('ConfigurationPage.emailPlaceholder')} className="mt-1" />
          </div>
          <div className="space-y-2">
            <h4 className="font-medium">{t('ConfigurationPage.notificationTriggersTitle')}</h4>
            <div className="flex items-center space-x-2">
              <Checkbox id="criticalAlerts" defaultChecked />
              <Label htmlFor="criticalAlerts" className="font-normal">{t('ConfigurationPage.criticalAlertsCheckbox')}</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="warningAlerts" defaultChecked />
              <Label htmlFor="warningAlerts" className="font-normal">{t('ConfigurationPage.warningAlertsCheckbox')}</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="infoAlerts" />
              <Label htmlFor="infoAlerts" className="font-normal">{t('ConfigurationPage.infoAlertsCheckbox')}</Label>
            </div>
          </div>
          <div>
            <Label htmlFor="notificationFrequency">{t('ConfigurationPage.notificationFrequency')}</Label>
            <Input id="notificationFrequency" placeholder={t('ConfigurationPage.notificationFrequencyPlaceholder')} className="mt-1" />
            <p className="text-xs text-muted-foreground mt-1">{t('ConfigurationPage.notificationFrequencyDescription')}</p>
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end">
        <Button size="lg">
          <Save className="mr-2 h-5 w-5" />
          {t('ConfigurationPage.saveAllButton')}
        </Button>
      </div>
    </div>
  );
}
