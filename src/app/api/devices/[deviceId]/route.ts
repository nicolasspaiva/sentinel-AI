
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import type { Device, MetricParameterConfig } from '@/lib/types';
import { generateRawAlertDataForDevice } from '@/lib/alert-utils'; // Import alert utility

const devicesFilePath = path.join(process.cwd(), 'src', 'data', 'devices.json');

async function getDevicesFromFile(): Promise<Device[]> {
  console.log('[API device by ID] Attempting to read devices.json from path:', devicesFilePath);
  try {
    const jsonData = await fs.promises.readFile(devicesFilePath, 'utf-8');
    if (!jsonData || jsonData.trim() === '') {
      console.warn('[API device by ID] devices.json is empty or whitespace. Returning empty array.');
      return [];
    }
    const parsedData = JSON.parse(jsonData);
    if (!Array.isArray(parsedData)) {
      console.warn('[API device by ID] Parsed data is not an array. Returning empty array. Content:', parsedData);
      return [];
    }
    console.log(`[API device by ID] Successfully parsed ${parsedData.length} devices from file.`);
    return parsedData as Device[];
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.log('[API device by ID] devices.json not found. Returning empty array.');
      try {
        await fs.promises.writeFile(devicesFilePath, '[]', 'utf-8');
        console.log('[API device by ID] Created empty devices.json file.');
      } catch (writeError) {
        console.error('[API device by ID] Error creating devices.json file:', writeError);
      }
      return [];
    }
    console.error('[API device by ID] Error reading or parsing devices.json:', error);
    return [];
  }
}

async function saveDevicesToFile(devices: Device[]): Promise<void> {
  console.log(`[API device by ID] Attempting to save ${devices.length} devices to:`, devicesFilePath);
  try {
    const jsonData = JSON.stringify(devices, null, 2);
    await fs.promises.writeFile(devicesFilePath, jsonData, 'utf-8');
    console.log('[API device by ID] Successfully wrote devices to devices.json');
  } catch (error) {
    console.error('[API device by ID] Error writing devices.json:', error);
    throw error;
  }
}

export async function GET(
  request: Request,
  { params }: { params: { deviceId: string } }
) {
  const deviceId = params.deviceId;
  console.log(`[API GET /api/devices/${deviceId}] Received GET request for deviceId: ${deviceId}`);

  try {
    const devices = await getDevicesFromFile();
    let device = devices.find(d => d.id === deviceId);

    if (device) {
      // Dynamically set status to 'anomalous' if critical alerts exist
      const rawAlerts = generateRawAlertDataForDevice(device);
      const hasCriticalAlert = rawAlerts.some(alert => alert.severity === 'critical');
      if (hasCriticalAlert && device.status !== 'inactive') { // Only override if not 'inactive'
        device = { ...device, status: 'anomalous' as const };
      }
      console.log(`[API GET /api/devices/${deviceId}] Found device: ${device.name}, Status: ${device.status}`);
      return NextResponse.json(device);
    } else {
      console.log(`[API GET /api/devices/${deviceId}] Device not found.`);
      return NextResponse.json({ message: `Device with ID ${deviceId} not found` }, { status: 404 });
    }
  } catch (error) {
    console.error(`[API GET /api/devices/${deviceId}] Unexpected error:`, error);
    return NextResponse.json({ message: 'Error fetching device from server' }, { status: 500 });
  }
}

const metricParameterConfigSchema = z.object({
  expectedValue: z.number().optional().nullable(), // For status metrics
  expectedMin: z.number().optional().nullable(),   // For range metrics
  expectedMax: z.number().optional().nullable(),   // For range metrics
  alertValue: z.number().optional().nullable(),    // For status metrics
  alertThreshold: z.number().optional().nullable(),// For range metrics
}).refine(data => {
    if (data.expectedMin !== undefined && data.expectedMax !== undefined && data.expectedMin !== null && data.expectedMax !== null && (data.expectedValue === undefined || data.expectedValue === null)) {
        return data.expectedMax >= data.expectedMin;
    }
    return true;
}, {
    message: "Max value must be greater than or equal to Min value for range metrics",
    path: ["expectedMax"], 
});


const updateDeviceSchema = z.object({
  name: z.string().min(3, "Device name must be at least 3 characters long").optional(),
  location: z.string().min(5, "Location must be at least 5 characters long").optional(),
  // Allow status to be 'active' or 'inactive' for manual override by user, 'anomalous' is derived.
  status: z.enum(['active', 'inactive']).optional(), 
  parameterConfig: z.record(z.string(), metricParameterConfigSchema).optional(),
});

export async function PUT(
  request: Request,
  { params }: { params: { deviceId: string } }
) {
  const deviceId = params.deviceId;
  console.log(`[API PUT /api/devices/${deviceId}] Received PUT request.`);

  try {
    const body = await request.json();
    console.log(`[API PUT /api/devices/${deviceId}] Request body:`, body);
    const validation = updateDeviceSchema.safeParse(body);

    if (!validation.success) {
      console.log(`[API PUT /api/devices/${deviceId}] Validation failed:`, validation.error.format());
      return NextResponse.json({ message: "Invalid request data", errors: validation.error.format() }, { status: 400 });
    }

    const updates = validation.data;
    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ message: "No update data provided" }, { status: 400 });
    }

    const devices = await getDevicesFromFile();
    const deviceIndex = devices.findIndex(d => d.id === deviceId);

    if (deviceIndex === -1) {
      console.log(`[API PUT /api/devices/${deviceId}] Device not found.`);
      return NextResponse.json({ message: `Device with ID ${deviceId} not found` }, { status: 404 });
    }

    const updatedDevice = { ...devices[deviceIndex] };
    if (updates.name !== undefined) updatedDevice.name = updates.name;
    if (updates.location !== undefined) updatedDevice.location = updates.location;
    if (updates.status !== undefined) updatedDevice.status = updates.status; // Allow setting to active/inactive
    
    if (updates.parameterConfig !== undefined) {
      const newParamConfig = { ...(updatedDevice.parameterConfig || {}) };
      for (const metricName in updates.parameterConfig) {
        const config = updates.parameterConfig[metricName];
        const metricDefinition = updatedDevice.metrics.find(m => m.name === metricName);

        if (!newParamConfig[metricName]) newParamConfig[metricName] = {};
        
        if (metricDefinition?.isStatusMetric) {
            newParamConfig[metricName].expectedValue = config.expectedValue;
            newParamConfig[metricName].alertValue = config.alertValue;
            delete newParamConfig[metricName].expectedMin;
            delete newParamConfig[metricName].expectedMax;
            delete newParamConfig[metricName].alertThreshold;
        } else {
            newParamConfig[metricName].expectedMin = config.expectedMin;
            newParamConfig[metricName].expectedMax = config.expectedMax;
            newParamConfig[metricName].alertThreshold = config.alertThreshold;
            delete newParamConfig[metricName].expectedValue;
            delete newParamConfig[metricName].alertValue;
        }
        
        const currentMetricConfig = newParamConfig[metricName];
        if (Object.values(currentMetricConfig).every(val => val === undefined || val === null)) {
            delete newParamConfig[metricName];
        }
      }
      updatedDevice.parameterConfig = Object.keys(newParamConfig).length > 0 ? newParamConfig : undefined;
    }
    
    devices[deviceIndex] = updatedDevice;
    await saveDevicesToFile(devices);

    console.log(`[API PUT /api/devices/${deviceId}] Successfully updated device:`, updatedDevice.name);
    return NextResponse.json(updatedDevice);

  } catch (error: any) {
    console.error(`[API PUT /api/devices/${deviceId}] Failed to update device:`, error);
    if (error instanceof SyntaxError) {
        return NextResponse.json({ message: 'Invalid JSON in request body' }, { status: 400 });
    }
    return NextResponse.json({ message: 'Error updating device on server' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { deviceId: string } }
) {
  const deviceId = params.deviceId;
  console.log(`[API DELETE /api/devices/${deviceId}] Received DELETE request.`);

  try {
    let devices = await getDevicesFromFile();
    const deviceIndex = devices.findIndex(d => d.id === deviceId);

    if (deviceIndex === -1) {
      console.log(`[API DELETE /api/devices/${deviceId}] Device not found.`);
      return NextResponse.json({ message: `Device with ID ${deviceId} not found` }, { status: 404 });
    }

    devices.splice(deviceIndex, 1); 
    await saveDevicesToFile(devices);

    console.log(`[API DELETE /api/devices/${deviceId}] Successfully deleted device.`);
    return NextResponse.json({ message: `Device ${deviceId} deleted successfully` }, { status: 200 });
  } catch (error: any) {
    console.error(`[API DELETE /api/devices/${deviceId}] Failed to delete device:`, error);
    return NextResponse.json({ message: 'Error deleting device on server' }, { status: 500 });
  }
}
