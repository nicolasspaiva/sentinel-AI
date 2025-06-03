
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import type { Device, Metric, DeviceType } from '@/lib/types';
import { generateRawAlertDataForDevice } from '@/lib/alert-utils'; // Import alert utility

const devicesFilePath = path.join(process.cwd(), 'src', 'data', 'devices.json');
const deviceTypesFilePath = path.join(process.cwd(), 'src', 'data', 'deviceTypes.json');

// Helper function to get device type definitions
async function getDeviceTypeDefinitions(): Promise<DeviceType[]> {
  try {
    const jsonData = await fs.promises.readFile(deviceTypesFilePath, 'utf-8');
    return JSON.parse(jsonData || '[]') as DeviceType[];
  } catch (error) {
    console.error('[API getDeviceTypeDefinitions] Error reading deviceTypes.json:', error);
    return [];
  }
}

// Helper function to generate default metrics based on device type definition
const generateMetricsForType = (deviceTypeName: string, deviceTypes: DeviceType[]): Metric[] => {
  const typeDefinition = deviceTypes.find(dt => dt.name === deviceTypeName);
  if (!typeDefinition || !typeDefinition.defaultMetrics) {
    return [];
  }

  return typeDefinition.defaultMetrics.map(metricDef => {
    const { min, max } = {min: metricDef.valueRange[0], max: metricDef.valueRange[1]};
    // Ensure min is not greater than max before generating random value
    const actualMin = Math.min(min, max);
    const actualMax = Math.max(min, max);
    const randomValue = parseFloat((Math.random() * (actualMax - actualMin) + actualMin).toFixed(metricDef.precision));
    
    return {
      name: metricDef.name,
      value: randomValue,
      unit: metricDef.unit,
      isStatusMetric: metricDef.isStatusMetric || false, // Ensure isStatusMetric is always boolean
    };
  });
};


async function getDevices(): Promise<Device[]> {
  console.log('[API getDevices] Attempting to read devices.json from path:', devicesFilePath);
  try {
    const jsonData = await fs.promises.readFile(devicesFilePath, 'utf-8');
    console.log('[API getDevices] Raw jsonData from file (first 100 chars):', jsonData ? jsonData.substring(0, 100) + (jsonData.length > 100 ? '...' : '') : 'EMPTY_OR_NULL');
    
    if (!jsonData || jsonData.trim() === '') {
        console.warn('[API getDevices] devices.json is empty or whitespace. Returning empty array.');
        return [];
    }

    const parsedData = JSON.parse(jsonData);
    console.log('[API getDevices] Parsed data type:', typeof parsedData, 'Is Array:', Array.isArray(parsedData));

    if (!Array.isArray(parsedData)) {
        console.warn('[API getDevices] Parsed data is not an array. Returning empty array. Content:', parsedData);
        return [];
    }
    console.log(`[API getDevices] Successfully parsed ${parsedData.length} devices from file.`);
    return parsedData as Device[];
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.log('[API getDevices] devices.json not found. Creating and returning empty array.');
      const dirPath = path.dirname(devicesFilePath);
      try {
        if (!fs.existsSync(dirPath)) {
          fs.mkdirSync(dirPath, { recursive: true });
          console.log(`[API getDevices] Created directory: ${dirPath}`);
        }
        await fs.promises.writeFile(devicesFilePath, '[]', 'utf-8');
        console.log('[API getDevices] Created empty devices.json file.');
      } catch (writeError) {
        console.error('[API getDevices] Error creating devices.json file:', writeError);
      }
      return [];
    }
    console.error('[API getDevices] Error reading or parsing devices.json:', error);
    return [];
  }
}

async function saveDevices(devices: Device[]): Promise<void> {
  console.log(`[API saveDevices] Attempting to save ${devices.length} devices to:`, devicesFilePath);
  try {
    const jsonData = JSON.stringify(devices, null, 2);
    await fs.promises.writeFile(devicesFilePath, jsonData, 'utf-8');
    console.log('[API saveDevices] Successfully wrote devices to devices.json');
  } catch (error) {
    console.error('[API saveDevices] Error writing devices.json:', error);
    throw error; 
  }
}

export async function GET() {
  console.log('[API GET /api/devices] Received GET request.');
  try {
    let devices = await getDevices();
    
    // Dynamically set status to 'anomalous' if critical alerts exist
    devices = devices.map(device => {
      const rawAlerts = generateRawAlertDataForDevice(device);
      const hasCriticalAlert = rawAlerts.some(alert => alert.severity === 'critical');
      if (hasCriticalAlert && device.status !== 'inactive') { // Only override if not 'inactive'
        return { ...device, status: 'anomalous' as const };
      }
      return device;
    });

    devices.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    console.log(`[API GET /api/devices] Returning ${devices.length} devices with potentially updated statuses.`);
    return NextResponse.json(devices);
  } catch (error) {
    console.error('[API GET /api/devices] Unexpected error in GET handler:', error);
    return NextResponse.json({ message: 'Error fetching devices from server' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  console.log('[API POST /api/devices] Received POST request.');
  try {
    const newDeviceData = await request.json() as Omit<Device, 'id' | 'status' | 'lastSeen' | 'metrics' | 'createdAt'>;
    console.log('[API POST /api/devices] Received new device data for POST:', newDeviceData);
    
    const devices = await getDevices();
    const deviceTypeDefinitions = await getDeviceTypeDefinitions();
    console.log(`[API POST /api/devices] Currently ${devices.length} devices before adding new one.`);

    const defaultMetrics = generateMetricsForType(newDeviceData.type, deviceTypeDefinitions);

    const newDevice: Device = {
      id: `dev-json-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: newDeviceData.name,
      type: newDeviceData.type,
      location: newDeviceData.location,
      ipAddress: newDeviceData.ipAddress || '',
      firmwareVersion: newDeviceData.firmwareVersion || '',
      status: 'active', // Initial status is 'active'
      lastSeen: new Date().toISOString(),
      metrics: defaultMetrics,
      createdAt: new Date().toISOString(),
      parameterConfig: {}, // Initialize with empty parameterConfig
    };

    devices.push(newDevice);
    console.log(`[API POST /api/devices] Total ${devices.length} devices after adding new one. Attempting to save.`);
    await saveDevices(devices);
    
    console.log('[API POST /api/devices] Successfully added new device:', newDevice.id);
    return NextResponse.json(newDevice, { status: 201 });
  } catch (error) {
    console.error('[API POST /api/devices] Failed to create device:', error);
    return NextResponse.json({ message: 'Error creating device on server' }, { status: 500 });
  }
}
