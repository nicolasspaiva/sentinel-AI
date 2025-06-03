
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import type { DeviceType, DefaultMetricDefinition } from '@/lib/types';

const deviceTypesFilePath = path.join(process.cwd(), 'src', 'data', 'deviceTypes.json');

async function getDeviceTypesFromFile(): Promise<DeviceType[]> {
  console.log('[API device-types] Attempting to read deviceTypes.json from path:', deviceTypesFilePath);
  try {
    const jsonData = await fs.promises.readFile(deviceTypesFilePath, 'utf-8');
    if (!jsonData || jsonData.trim() === '') {
      console.warn('[API device-types] deviceTypes.json is empty or whitespace. Returning empty array.');
      return [];
    }
    const parsedData = JSON.parse(jsonData);
    if (!Array.isArray(parsedData)) {
      console.warn('[API device-types] Parsed data is not an array. Returning empty array. Content:', parsedData);
      return [];
    }
    console.log(`[API device-types] Successfully parsed ${parsedData.length} device types from file.`);
    return parsedData as DeviceType[];
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.log('[API device-types] deviceTypes.json not found. Returning empty array.');
      try {
        await fs.promises.writeFile(deviceTypesFilePath, '[]', 'utf-8');
        console.log('[API device-types] Created empty deviceTypes.json file.');
      } catch (writeError) {
        console.error('[API device-types] Error creating deviceTypes.json file:', writeError);
      }
      return [];
    }
    console.error('[API device-types] Error reading or parsing deviceTypes.json:', error);
    return [];
  }
}

async function saveDeviceTypesToFile(deviceTypes: DeviceType[]): Promise<void> {
  console.log(`[API device-types] Attempting to save ${deviceTypes.length} types to:`, deviceTypesFilePath);
  try {
    const jsonData = JSON.stringify(deviceTypes, null, 2);
    await fs.promises.writeFile(deviceTypesFilePath, jsonData, 'utf-8');
    console.log('[API device-types] Successfully wrote device types to deviceTypes.json');
  } catch (error) {
    console.error('[API device-types] Error writing deviceTypes.json:', error);
    throw error;
  }
}

export async function GET() {
  console.log('[API GET /api/device-types] Received GET request.');
  try {
    const deviceTypes = await getDeviceTypesFromFile();
    deviceTypes.sort((a, b) => a.name.localeCompare(b.name));
    console.log(`[API GET /api/device-types] Returning ${deviceTypes.length} device types.`);
    return NextResponse.json(deviceTypes);
  } catch (error) {
    console.error('[API GET /api/device-types] Unexpected error in GET handler:', error);
    return NextResponse.json({ message: 'Error fetching device types' }, { status: 500 });
  }
}

const defaultMetricDefinitionSchema = z.object({
  name: z.string().min(1, "Metric name is required"),
  unit: z.string().min(1, "Metric unit is required"),
  valueRange: z.tuple([z.number(), z.number()]).refine(data => data[0] <= data[1], { // Changed to <= to allow same min/max for status
    message: "Min value in range must be less than or equal to max value",
  }),
  precision: z.number().int().min(0),
  isStatusMetric: z.boolean().optional(),
});

const createDeviceTypeSchema = z.object({
  name: z.string().min(3, "Device type name must be at least 3 characters long"),
  defaultMetrics: z.array(defaultMetricDefinitionSchema),
});


export async function POST(request: Request) {
  console.log('[API POST /api/device-types] Received POST request.');
  try {
    const body = await request.json();
    const validation = createDeviceTypeSchema.safeParse(body);

    if (!validation.success) {
      console.log('[API POST /api/device-types] Validation failed:', validation.error.format());
      return NextResponse.json({ message: "Invalid request data", errors: validation.error.format() }, { status: 400 });
    }

    const { name, defaultMetrics } = validation.data;
    const newDeviceType: DeviceType = { name, defaultMetrics };

    const deviceTypes = await getDeviceTypesFromFile();

    if (deviceTypes.some(dt => dt.name.toLowerCase() === newDeviceType.name.toLowerCase())) {
      console.log(`[API POST /api/device-types] Duplicate device type name: ${newDeviceType.name}`);
      return NextResponse.json({ message: `Device type "${newDeviceType.name}" already exists.` }, { status: 409 });
    }

    deviceTypes.push(newDeviceType);
    await saveDeviceTypesToFile(deviceTypes);

    console.log(`[API POST /api/device-types] Successfully added new device type: ${newDeviceType.name}`);
    return NextResponse.json(newDeviceType, { status: 201 });

  } catch (error: any) {
    console.error('[API POST /api/device-types] Failed to create device type:', error);
    if (error instanceof SyntaxError) { // JSON parsing error from request.json()
        return NextResponse.json({ message: 'Invalid JSON in request body' }, { status: 400 });
    }
    return NextResponse.json({ message: 'Error creating device type on server' }, { status: 500 });
  }
}
