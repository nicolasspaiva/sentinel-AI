
export type DeviceStatus = 'active' | 'inactive' | 'anomalous';

export interface Metric {
  name: string;
  value: number;
  unit: string;
  isStatusMetric?: boolean;
}

export interface MetricParameterConfig {
  expectedValue?: number; 
  expectedMin?: number;
  expectedMax?: number;
  alertValue?: number; 
  alertThreshold?: number;
}

export interface Device {
  id: string;
  name: string;
  status: DeviceStatus;
  lastSeen: string; 
  location: string;
  type: string; 
  metrics: Metric[];
  ipAddress: string;
  firmwareVersion: string;
  createdAt: string; 
  parameterConfig?: Record<string, MetricParameterConfig>;
}

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  timestamp: string; 
  severity: AlertSeverity;
  message: string;
  metricName?: string;
  metricValue?: number;
  expectedValue?: number; // Numeric value for AI explanation or detailed display
  resolved: boolean;
}

export interface MetricDataPoint {
  timestamp: string; 
  value: number;
}

export interface DeviceMetricHistory {
  metricName: string;
  unit: string;
  data: MetricDataPoint[];
}

export interface AnomalyExplanation {
  explanation: string;
}

export interface ConfigurationSuggestion {
  suggestedChanges: string;
  reasoning: string;
  confidenceScore: number;
}

export interface DeviceDataSummary {
  summary: string;
}

export interface DefaultMetricDefinition {
  name: string;
  unit: string;
  valueRange: [number, number]; 
  precision: number; 
  isStatusMetric?: boolean; 
}

export interface DeviceType {
  name: string; 
  defaultMetrics: DefaultMetricDefinition[];
}

// For alert generation utility
export interface RawAlertData {
  deviceId: string;
  deviceName: string;
  timestamp: string;
  metricName: string;
  metricValue: number;
  severity: AlertSeverity;
  expectedValueText?: string; 
  expectedValueNumeric?: number; // Added for numeric processing
  currentValueText?: string;  
  translationKey: string; // Simple key, e.g., "statusCritical"
  translationParams: Record<string, string | number>;
}
