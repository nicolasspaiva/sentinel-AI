
import type { Device, AlertSeverity, MetricParameterConfig, RawAlertData } from '@/lib/types';

function getMetricConfig(device: Device, metricName: string): MetricParameterConfig | undefined {
    return device.parameterConfig?.[metricName];
}

export function generateRawAlertDataForDevice(device: Device): RawAlertData[] {
  const rawAlerts: RawAlertData[] = [];
  const now = new Date().toISOString();

  if (!device.metrics) {
    // console.log(`[Alert Utils] Device "${device.name}" has no metrics. Returning empty alerts.`);
    return rawAlerts;
  }

  // console.log(`[Alert Utils] Processing device: ${device.name} (ID: ${device.id}) with parameterConfig: ${JSON.stringify(device.parameterConfig)}`);

  device.metrics.forEach(metric => {
    const config = getMetricConfig(device, metric.name);
    
    // console.log(`[Alert Utils] Metric: ${metric.name}, Value: ${metric.value}, Unit: ${metric.unit}, IsStatus: ${metric.isStatusMetric}`);
    if (!config) {
      // console.log(`[Alert Utils] No config found for metric "${metric.name}" on device "${device.name}". Skipping alert generation for this metric.`);
      return; 
    }
    // console.log(`[Alert Utils] Config for ${metric.name}: ${JSON.stringify(config)}`);

    const baseAlertInfo = {
      deviceId: device.id,
      deviceName: device.name,
      timestamp: now,
      metricName: metric.name,
      metricValue: metric.value,
      currentValueText: String(metric.value),
    };

    let severityToSet: AlertSeverity | null = null;
    let translationKeyToUse = '';
    let translationParamsToUse: Record<string, string | number> = { metricName: metric.name, value: metric.value };
    let expectedValueNumericForAlert: number | undefined = undefined;

    if (metric.isStatusMetric) {
      const { expectedValue, alertValue } = config;
      // console.log(`[Alert Utils] Status Metric "${metric.name}": value=${metric.value}, expectedValue=${expectedValue}, alertValue=${alertValue}`);
      if (alertValue !== undefined && alertValue !== null && metric.value === alertValue) {
        severityToSet = 'critical';
        translationKeyToUse = 'statusCritical';
        translationParamsToUse.alertValue = String(alertValue);
        if (expectedValue !== undefined && expectedValue !== null) translationParamsToUse.expectedValue = String(expectedValue);
        expectedValueNumericForAlert = expectedValue; 
        // console.log(`[Alert Utils] Status Metric "${metric.name}" -> CRITICAL (value ${metric.value} matches alertValue ${alertValue})`);
      } else if (expectedValue !== undefined && expectedValue !== null && metric.value !== expectedValue) {
        severityToSet = 'warning';
        translationKeyToUse = 'statusWarning';
        translationParamsToUse.expectedValue = String(expectedValue);
        expectedValueNumericForAlert = expectedValue;
        // console.log(`[Alert Utils] Status Metric "${metric.name}" -> WARNING (value ${metric.value} differs from expectedValue ${expectedValue})`);
      }
    } else { // Range Metric
      const { expectedMin, expectedMax, alertThreshold } = config;
      // console.log(`[Alert Utils] Range Metric "${metric.name}": value=${metric.value}, min=${expectedMin}, max=${expectedMax}, thresholdDelta=${alertThreshold}`);
      
      // CRITICAL CHECKS (inclusive)
      if (expectedMax !== undefined && expectedMax !== null && metric.value >= expectedMax) {
        severityToSet = 'critical';
        translationKeyToUse = 'rangeCriticalAboveMax';
        translationParamsToUse.expectedMax = String(expectedMax);
        expectedValueNumericForAlert = expectedMax;
        // console.log(`[Alert Utils] Range Metric "${metric.name}" -> CRITICAL (value ${metric.value} >= expectedMax ${expectedMax})`);
      } else if (expectedMin !== undefined && expectedMin !== null && metric.value <= expectedMin) {
        severityToSet = 'critical';
        translationKeyToUse = 'rangeCriticalBelowMin';
        translationParamsToUse.expectedMin = String(expectedMin);
        expectedValueNumericForAlert = expectedMin;
        // console.log(`[Alert Utils] Range Metric "${metric.name}" -> CRITICAL (value ${metric.value} <= expectedMin ${expectedMin})`);
      }
      
      // WARNING CHECKS (only if not critical and threshold is positive and defined)
      if (!severityToSet && alertThreshold !== undefined && alertThreshold !== null && alertThreshold > 0) {
        const lowerWarningZoneEnd = (expectedMin !== undefined && expectedMin !== null) ? expectedMin + alertThreshold : -Infinity;
        const upperWarningZoneStart = (expectedMax !== undefined && expectedMax !== null) ? expectedMax - alertThreshold : Infinity;

        if (expectedMin !== undefined && expectedMin !== null &&
            metric.value > expectedMin && metric.value <= lowerWarningZoneEnd) {
            severityToSet = 'warning';
            translationKeyToUse = 'rangeWarningNearMinZone';
            translationParamsToUse.expectedMin = String(expectedMin);
            translationParamsToUse.thresholdDelta = String(alertThreshold);
            translationParamsToUse.warningBoundary = String(lowerWarningZoneEnd);
            expectedValueNumericForAlert = expectedMin; 
            // console.log(`[Alert Utils] Range Metric "${metric.name}" -> WARNING (value ${metric.value} in low warning zone (${expectedMin} - ${lowerWarningZoneEnd}])`);
        } else if (expectedMax !== undefined && expectedMax !== null &&
                   metric.value < expectedMax && metric.value >= upperWarningZoneStart) {
            severityToSet = 'warning';
            translationKeyToUse = 'rangeWarningNearMaxZone';
            translationParamsToUse.expectedMax = String(expectedMax);
            translationParamsToUse.thresholdDelta = String(alertThreshold);
            translationParamsToUse.warningBoundary = String(upperWarningZoneStart);
            expectedValueNumericForAlert = expectedMax; 
            // console.log(`[Alert Utils] Range Metric "${metric.name}" -> WARNING (value ${metric.value} in high warning zone [${upperWarningZoneStart} - ${expectedMax}))`);
        }
      }
    }

    // console.log(`[Alert Utils] Pre-push check for metric "${metric.name}": severityToSet=${severityToSet}, translationKeyToUse=${translationKeyToUse}`);

    if (translationKeyToUse && severityToSet) {
      rawAlerts.push({
        ...baseAlertInfo,
        severity: severityToSet,
        expectedValueNumeric: expectedValueNumericForAlert,
        translationKey: translationKeyToUse, 
        translationParams: translationParamsToUse,
      });
      // console.log(`[Alert Utils] Alert PUSHED for metric "${metric.name}" with severity "${severityToSet}" and key "${translationKeyToUse}"`);
    } else {
      // console.log(`[Alert Utils] Alert NOT PUSHED for metric "${metric.name}". severityToSet=${severityToSet}, translationKeyToUse=${translationKeyToUse}`);
    }
  });
  // console.log(`[Alert Utils] Finished processing device: ${device.name}. Generated ${rawAlerts.length} raw alerts.`);
  return rawAlerts;
}

export function generateRawAlertDataForAllDevices(devices: Device[]): RawAlertData[] {
  if (!devices || devices.length === 0) {
    return [];
  }
  return devices.flatMap(device => generateRawAlertDataForDevice(device))
                .sort((a, b) => {
                  const severityOrder = { critical: 0, warning: 1, info: 2 };
                  if (severityOrder[a.severity] !== severityOrder[b.severity]) {
                    return severityOrder[a.severity] - severityOrder[b.severity];
                  }
                  return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
                });
}
