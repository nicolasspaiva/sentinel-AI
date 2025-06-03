
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Brain } from 'lucide-react';
import { summarizeDeviceData } from '@/ai/flows/summarize-device-data';
import type { Device, DeviceDataSummary as SummaryType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/contexts/LanguageContext'; // Import useLanguage

interface DeviceDataSummaryCardProps {
  device: Device;
}

export function DeviceDataSummaryCard({ device }: DeviceDataSummaryCardProps) {
  const t = useTranslation();
  const { toast } = useToast();
  const { locale } = useLanguage(); // Get current locale
  const [summary, setSummary] = useState<SummaryType | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSummary = async () => {
    if (!device) return; // Ensure device is available

    setIsLoading(true);
    setSummary(null);
    try {
      const deviceDataString = `
        Device ID: ${device.id}
        Name: ${device.name}
        Type: ${device.type}
        Status: ${device.status}
        Last Seen: ${device.lastSeen}
        Location: ${device.location}
        Firmware: ${device.firmwareVersion}
        Current Metrics:
        ${device.metrics.map(m => `- ${m.name}: ${m.value} ${m.unit}`).join('\n')}
      `;

      const result = await summarizeDeviceData({ deviceData: deviceDataString, language: locale }); // Pass current locale
      setSummary(result);
    } catch (error) {
      console.error("Failed to generate device data summary:", error);
      toast({
        title: t('Error.genericTitle'),
        description: t('DeviceDataSummaryCard.error.generateSummary'),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    if (device) { 
      fetchSummary();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device?.id, locale]); // Re-fetch if device ID or locale changes


  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Brain className="h-5 w-5 text-primary" /> {t('DeviceDataSummaryCard.title')}</CardTitle>
        <CardDescription>{t('DeviceDataSummaryCard.description')}</CardDescription>
      </CardHeader>
      <CardContent className="min-h-[100px]">
        {isLoading && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-2 text-muted-foreground">{t('DeviceDataSummaryCard.loading')}</p>
          </div>
        )}
        {summary && !isLoading && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{summary.summary}</p>
        )}
        {!summary && !isLoading && (
           <p className="text-sm text-muted-foreground">{t('DeviceDataSummaryCard.noSummary')}</p>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={fetchSummary} disabled={isLoading || !device} variant="outline">
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Brain className="mr-2 h-4 w-4" />
          )}
          {t('DeviceDataSummaryCard.refreshButton')}
        </Button>
      </CardFooter>
    </Card>
  );
}
