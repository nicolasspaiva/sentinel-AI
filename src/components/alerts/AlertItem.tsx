
'use client';

import { useState } from 'react';
import type { Alert, AnomalyExplanation } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, Info, Cpu, Loader2 } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns'; // Added format
import Link from 'next/link';
import { generateAnomalyExplanation as genExplain } from '@/ai/flows/generate-anomaly-explanation';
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
} from "@/components/ui/alert-dialog"; // Removed AlertDialogTrigger as it's not directly used if Button is the trigger
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/contexts/LanguageContext';


interface AlertItemProps {
  alert: Alert;
  onResolve?: (alertId: string) => void;
  isResolved: boolean;
}

export function AlertItem({ alert, onResolve, isResolved }: AlertItemProps) {
  const t = useTranslation();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const [explanation, setExplanation] = useState<AnomalyExplanation | null>(null);
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
  const [isExplainDialogOpen, setIsExplainDialogOpen] = useState(false);


  const severityIcons: Record<Alert['severity'], React.ElementType> = {
    critical: AlertTriangle,
    warning: AlertTriangle,
    info: Info,
  };

  const severityColors: Record<Alert['severity'], string> = {
    critical: 'bg-red-500 text-white hover:bg-red-500/90',
    warning: 'bg-yellow-400 text-black hover:bg-yellow-400/90',
    info: 'bg-blue-500 text-white hover:bg-blue-500/90',
  };

  const severityTextKeys: Record<Alert['severity'], string> = {
    critical: 'AlertItem.severity.critical',
    warning: 'AlertItem.severity.warning',
    info: 'AlertItem.severity.info',
  };

  const Icon = severityIcons[alert.severity];

  const handleExplainAnomaly = async () => {
    setIsLoadingExplanation(true);
    setExplanation(null);
    // setIsExplainDialogOpen(true); // Open dialog immediately, show loading inside
    try {
      const result = await genExplain({
        deviceId: alert.deviceId,
        timestamp: alert.timestamp,
        metrics: { [alert.metricName || 'unknown']: alert.metricValue || 0 },
        expectedValues: { [alert.metricName || 'unknown']: alert.expectedValue || 0 },
        anomalyScore: alert.severity === 'critical' ? 0.9 : alert.severity === 'warning' ? 0.7 : 0.5,
        // language: locale // Assuming generateAnomalyExplanation can take language
      });
      setExplanation(result);
    } catch (error) {
      console.error("Failed to generate explanation:", error);
      toast({
        title: t('Error.genericTitle'),
        description: t('AlertItem.error.generateExplanation'),
        variant: "destructive",
      });
      // setIsExplainDialogOpen(false); // Close dialog on error if it was opened
    } finally {
      setIsLoadingExplanation(false);
    }
  };
  
  const formattedTimestamp = () => {
    try {
      return formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true, locale: locale === 'pt-BR' ? require('date-fns/locale/pt-BR') : require('date-fns/locale/en-US') });
    } catch (e) {
      return alert.timestamp; // Fallback
    }
  };
  
  const fullTimestamp = () => {
     try {
      return format(new Date(alert.timestamp), "PPPppp", { locale: locale === 'pt-BR' ? require('date-fns/locale/pt-BR') : require('date-fns/locale/en-US') });
    } catch (e) {
      return alert.timestamp; // Fallback
    }
  }


  return (
    <Card className={`shadow-md border-l-4 ${
      alert.severity === 'critical' ? 'border-red-500' :
      alert.severity === 'warning' ? 'border-yellow-400' :
      'border-blue-500'
    }`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Icon className={`h-6 w-6 ${
              alert.severity === 'critical' ? 'text-red-500' :
              alert.severity === 'warning' ? 'text-yellow-500' :
              'text-blue-500'
            }`} />
            {alert.deviceName}
          </CardTitle>
          <Badge variant="outline" className={severityColors[alert.severity]}>
            {t(severityTextKeys[alert.severity])}
          </Badge>
        </div>
        <CardDescription className="text-xs text-muted-foreground" title={fullTimestamp()}>
          {formattedTimestamp()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm">{alert.message}</p>
        {alert.metricName && alert.metricValue !== undefined && (
          <p className="text-sm text-muted-foreground mt-1">
            {t('AlertItem.metricLabel')}: {alert.metricName} - {t('AlertItem.valueLabel')}: {alert.metricValue}
            {alert.expectedValue !== undefined && ` (${t('AlertItem.expectedLabel')}: ${alert.expectedValue})`}
          </p>
        )}
        {explanation && !isLoadingExplanation && isExplainDialogOpen && (
          <div className="mt-3 p-3 bg-muted rounded-md">
            <h4 className="font-semibold text-sm mb-1">{t('AlertItem.aiExplanationTitle')}</h4>
            <p className="text-xs text-muted-foreground whitespace-pre-wrap">{explanation.explanation}</p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-2">
        <Button variant="ghost" size="sm" asChild className="w-full sm:w-auto">
          <Link href={`/devices/${alert.deviceId}`}>
            {t('AlertItem.viewDevice')}
          </Link>
        </Button>
        <div className="flex gap-2 w-full sm:w-auto justify-end">
          <AlertDialog open={isExplainDialogOpen} onOpenChange={setIsExplainDialogOpen}>
             <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  setIsExplainDialogOpen(true);
                  if (!explanation) { // Fetch only if not already fetched or if forced
                    handleExplainAnomaly();
                  }
                }}
                disabled={isLoadingExplanation && isExplainDialogOpen}
                className="flex-1 sm:flex-initial"
              >
              {isLoadingExplanation && isExplainDialogOpen ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Cpu className="mr-2 h-4 w-4" />
              )}
              {t('AlertItem.explainAnomaly')}
            </Button>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('AlertItem.aiAnomalyExplanationDialogTitle')}</AlertDialogTitle>
                <AlertDialogDescription className="min-h-[60px] py-2">
                  {isLoadingExplanation && 
                    <div className="flex items-center justify-center">
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> <span>{t('AlertItem.aiAnomalyExplanationDialogDescriptionLoading')}</span>
                    </div>
                  }
                  {explanation && !isLoadingExplanation && explanation.explanation}
                  {!isLoadingExplanation && !explanation && t('AlertItem.aiAnomalyExplanationDialogDescriptionDefault')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('AlertItem.dialogClose')}</AlertDialogCancel>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {!isResolved && onResolve && (
             <Button 
                variant="default" 
                size="sm" 
                onClick={() => onResolve(alert.id)} 
                className="bg-green-600 hover:bg-green-700 text-white flex-1 sm:flex-initial"
              >
              <CheckCircle className="mr-2 h-4 w-4" />
              {t('AlertItem.markResolved')}
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
