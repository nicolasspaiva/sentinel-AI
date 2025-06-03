
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Settings, Lightbulb } from 'lucide-react';
import { suggestConfigurationChanges } from '@/ai/flows/suggest-configuration-changes';
import type { Device, Alert, ConfigurationSuggestion } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/contexts/LanguageContext'; // Import useLanguage

interface SuggestConfigurationChangesCardProps {
  device: Device;
  alerts: Alert[];
}

export function SuggestConfigurationChangesCard({ device, alerts }: SuggestConfigurationChangesCardProps) {
  const t = useTranslation();
  const { toast } = useToast();
  const { locale } = useLanguage(); // Get current locale
  const [suggestions, setSuggestions] = useState<ConfigurationSuggestion | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSuggestions = async () => {
    if (!device) return; // Ensure device is available
    setIsLoading(true);
    setSuggestions(null);
    try {
      const historicalDataString = `
        Current Metrics:
        ${device.metrics.map(m => `- ${m.name}: ${m.value} ${m.unit}`).join('\n')}
      `;
      const anomalyPatternsString = alerts.length > 0 ? 
        `Recent Alerts:
        ${alerts.slice(0, 5).map(a => `- ${a.timestamp}: ${a.message} (Severity: ${a.severity})`).join('\n')}`
        : "No recent anomalies detected.";

      const result = await suggestConfigurationChanges({
        deviceId: device.id,
        historicalData: historicalDataString,
        anomalyPatterns: anomalyPatternsString,
        language: locale, // Pass current locale
      });
      setSuggestions(result);
    } catch (error) {
      console.error("Failed to generate configuration suggestions:", error);
      toast({
        title: t('Error.genericTitle'),
        description: t('SuggestConfigurationChangesCard.error.generateSuggestions'),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if(device) { 
        fetchSuggestions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device?.id, locale]); // Re-fetch if device ID or locale changes

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Lightbulb className="h-5 w-5 text-primary" /> {t('SuggestConfigurationChangesCard.title')}</CardTitle>
        <CardDescription>{t('SuggestConfigurationChangesCard.description')}</CardDescription>
      </CardHeader>
      <CardContent className="min-h-[150px]">
        {isLoading && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-2 text-muted-foreground">{t('SuggestConfigurationChangesCard.loading')}</p>
          </div>
        )}
        {suggestions && !isLoading && (
          <div className="space-y-3">
            <div>
              <h4 className="font-semibold text-sm mb-1">{t('SuggestConfigurationChangesCard.suggestedChangesTitle')}</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{suggestions.suggestedChanges}</p>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-1">{t('SuggestConfigurationChangesCard.reasoningTitle')}</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{suggestions.reasoning}</p>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-1">{t('SuggestConfigurationChangesCard.confidenceScoreTitle')}</h4>
              <Badge variant={suggestions.confidenceScore > 0.7 ? "default" : "secondary"} 
                     className={suggestions.confidenceScore > 0.7 ? 'bg-green-500 text-white' : suggestions.confidenceScore > 0.4 ? 'bg-yellow-400 text-black' : 'bg-red-500 text-white'}>
                {(suggestions.confidenceScore * 100).toFixed(0)}%
              </Badge>
            </div>
          </div>
        )}
        {!suggestions && !isLoading && (
           <p className="text-sm text-muted-foreground">{t('SuggestConfigurationChangesCard.noSuggestions')}</p>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={fetchSuggestions} disabled={isLoading || !device} variant="outline">
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Settings className="mr-2 h-4 w-4" />
          )}
          {t('SuggestConfigurationChangesCard.refreshButton')}
        </Button>
      </CardFooter>
    </Card>
  );
}
