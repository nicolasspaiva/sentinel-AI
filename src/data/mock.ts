
import type { Device, Alert, DeviceMetricHistory, Metric } from '@/lib/types';

const generateInitialMetricsByType = (type: string): Metric[] => {
  // This function is now primarily for the initial mockDevices array
  // The API route for creating devices has its own logic for default metrics
  switch (type.toLowerCase()) {
    case 'pump':
      return [
        { name: 'Pressure', value: parseFloat((Math.random() * 5 + 10).toFixed(1)), unit: 'bar' },
        { name: 'Flow Rate', value: parseFloat((Math.random() * 20 + 50).toFixed(1)), unit: 'L/min' },
        { name: 'Temperature', value: parseFloat((Math.random() * 10 + 20).toFixed(1)), unit: '°C' },
      ];
    case 'sensor':
      return [
        { name: 'Temperature', value: parseFloat((Math.random() * 15 + 15).toFixed(1)), unit: '°C' },
        { name: 'Humidity', value: parseFloat((Math.random() * 30 + 40).toFixed(1)), unit: '%' },
        { name: 'CO2 Level', value: parseFloat((Math.random() * 200 + 400).toFixed(0)), unit: 'ppm' },
      ];
    case 'motor':
      return [
        { name: 'Speed', value: parseFloat((Math.random() * 500 + 1000).toFixed(0)), unit: 'RPM' },
        { name: 'Vibration', value: parseFloat((Math.random() * 2 + 0.5).toFixed(2)), unit: 'g' },
        { name: 'Current', value: parseFloat((Math.random() * 3 + 1).toFixed(1)), unit: 'A' },
      ];
    default:
      return [{ name: 'Signal Strength', value: parseFloat((Math.random() * 30 - 90).toFixed(0)), unit: 'dBm' }];
  }
};

export let mockDevices: Device[] = [
  {
    id: 'dev-001',
    name: 'Alpha Pump Station 1 (Mock)',
    status: 'active',
    lastSeen: new Date(Date.now() - Math.random() * 1000 * 60 * 60).toISOString(),
    location: 'Factory A, Sector 2',
    type: 'Pump',
    metrics: generateInitialMetricsByType('Pump'),
    ipAddress: '192.168.1.101',
    firmwareVersion: '1.2.3',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
  },
  {
    id: 'dev-002',
    name: 'Gamma Sensor Array (Mock)',
    status: 'anomalous',
    lastSeen: new Date(Date.now() - Math.random() * 1000 * 60 * 10).toISOString(),
    location: 'Refinery B, Zone 5',
    type: 'Sensor',
    metrics: generateInitialMetricsByType('Sensor'),
    ipAddress: '192.168.1.102',
    firmwareVersion: '2.0.1',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
  },
  {
    id: 'dev-003',
    name: 'Delta Motor Unit 7 (Mock)',
    status: 'inactive',
    lastSeen: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 24 * 3).toISOString(),
    location: 'Warehouse C, Bay 12',
    type: 'Motor',
    metrics: generateInitialMetricsByType('Motor'),
    ipAddress: '192.168.1.103',
    firmwareVersion: '1.5.0',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
];

export const mockAlerts: Alert[] = [
  {
    id: 'alert-001',
    deviceId: 'dev-002', // Corresponds to Gamma Sensor Array (Mock)
    deviceName: 'Gamma Sensor Array (Mock)',
    timestamp: new Date(Date.now() - Math.random() * 1000 * 60 * 5).toISOString(),
    severity: 'critical',
    message: 'Temperature exceeds critical threshold: 45.2°C (Expected < 35°C).',
    metricName: 'Temperature',
    metricValue: 45.2,
    expectedValue: 35,
    resolved: false,
  },
  {
    id: 'alert-002',
    deviceId: 'dev-006', // This ID might not exist in current JSON, points to mock data behavior
    deviceName: 'Theta Conveyor Drive (Mock)',
    timestamp: new Date(Date.now() - Math.random() * 1000 * 60 * 12).toISOString(),
    severity: 'warning',
    message: 'Vibration levels elevated: 2.8g (Expected < 2.0g). Potential bearing wear.',
    metricName: 'Vibration',
    metricValue: 2.8,
    expectedValue: 2.0,
    resolved: false,
  },
  {
    id: 'alert-003',
    deviceId: 'dev-001', // Corresponds to Alpha Pump Station 1 (Mock)
    deviceName: 'Alpha Pump Station 1 (Mock)',
    timestamp: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 2).toISOString(),
    severity: 'info',
    message: 'Flow rate dropped by 15% in the last hour. Monitoring advised.',
    metricName: 'Flow Rate',
    metricValue: 68, 
    expectedValue: 80,
    resolved: true,
  },
];

export const getMockDeviceById = (id: string): Device | undefined => {
  return mockDevices.find(device => device.id === id);
};

export const getMockAlertsByDeviceId = (deviceId: string): Alert[] => {
  return mockAlerts.filter(alert => alert.deviceId === deviceId);
};

/**
 * Generates a single mock metric history.
 * @param metricName The name of the metric (e.g., "Temperature").
 * @param unit The unit of the metric (e.g., "°C").
 * @param baseValue The base value to generate history around.
 * @param points The number of data points to generate.
 * @returns A DeviceMetricHistory object.
 */
export const generateSingleMetricHistory = (metricName: string, unit: string, baseValue: number, points: number = 50): DeviceMetricHistory => {
  const data: { timestamp: string; value: number }[] = [];
  const now = Date.now();
  for (let i = 0; i < points; i++) {
    const randomFactor = (Math.random() - 0.5) * (baseValue * 0.1); // Fluctuation up to 10% of baseValue
    let currentValue = baseValue + randomFactor;

    // Determine precision based on unit or typical values
    let precision = 0;
    if (unit === '°C' || unit === '%' || unit === 'g' || unit === 'A' || unit === 'bar' || unit === 'L/min') {
      precision = 1;
    }
    if (unit === 'g') { // Vibration often has 2 decimal places
        precision = 2;
    }
    
    currentValue = parseFloat(currentValue.toFixed(precision));
    if (currentValue < 0 && metricName !== 'Temperature' && metricName !== 'Signal Strength') { // Allow negative temps
        currentValue = 0; // Prevent negative values for most metrics
    }

    data.push({
      timestamp: new Date(now - (points - i) * 60000 * 5).toISOString(), // 5 minute intervals
      value: currentValue,
    });
  }
  return { metricName, unit, data };
};

export const getMockMetricHistoryForDevice = (deviceId: string): DeviceMetricHistory[] => {
  const device = getMockDeviceById(deviceId); // This still looks up in mockDevices
  if (!device || !device.metrics) return [];
  return device.metrics.map(metric => generateSingleMetricHistory(metric.name, metric.unit, metric.value));
};

// Simulate data update for metrics in the mockDevices array (if needed for other tests/features)
export const updateMockDeviceMetrics = () => {
  mockDevices.forEach(device => {
    if (device.status !== 'inactive') {
      device.metrics.forEach(metric => {
        let change = (Math.random() - 0.5) * (metric.value * 0.05); 
        if (device.status === 'anomalous' && (metric.name === 'Temperature' || metric.name === 'Vibration' || metric.name === "CO2 Level")) {
          change = Math.random() * (metric.value * 0.1); 
        }
        let precision = 0;
        if (metric.unit === '°C' || metric.unit === '%' || metric.unit === 'g' || metric.unit === 'A' || metric.unit === 'bar' || metric.unit === 'L/min') {
            precision = 1;
        }
        if (metric.unit === 'g') {
            precision = 2;
        }
        metric.value = parseFloat((metric.value + change).toFixed(precision));
        if (metric.value < 0 && (metric.name !== 'Temperature' && metric.name !== 'Signal Strength')) metric.value = 0;
      });
      device.lastSeen = new Date().toISOString();
    }
  });
};
