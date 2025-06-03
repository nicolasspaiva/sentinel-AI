
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import type { DeviceType, Device } from '@/lib/types';

const deviceTypesFilePath = path.join(process.cwd(), 'src', 'data', 'deviceTypes.json');
const devicesFilePath = path.join(process.cwd(), 'src', 'data', 'devices.json');

async function getDeviceTypesFromFile(): Promise<DeviceType[]> {
  console.log('[API delete device-type] Attempting to read deviceTypes.json from path:', deviceTypesFilePath);
  try {
    const jsonData = await fs.promises.readFile(deviceTypesFilePath, 'utf-8');
    if (!jsonData || jsonData.trim() === '') {
      console.warn('[API delete device-type] deviceTypes.json is empty or whitespace. Returning empty array.');
      return [];
    }
    const parsedData = JSON.parse(jsonData);
    if (!Array.isArray(parsedData)) {
      console.warn('[API delete device-type] Parsed data is not an array. Returning empty array. Content:', parsedData);
      return [];
    }
    console.log(`[API delete device-type] Successfully parsed ${parsedData.length} device types from file.`);
    return parsedData as DeviceType[];
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.log('[API delete device-type] deviceTypes.json not found. Returning empty array.');
      return [];
    }
    console.error('[API delete device-type] Error reading or parsing deviceTypes.json:', error);
    return [];
  }
}

async function saveDeviceTypesToFile(deviceTypes: DeviceType[]): Promise<void> {
  console.log(`[API delete device-type] Attempting to save ${deviceTypes.length} types to:`, deviceTypesFilePath);
  try {
    const jsonData = JSON.stringify(deviceTypes, null, 2);
    await fs.promises.writeFile(deviceTypesFilePath, jsonData, 'utf-8');
    console.log('[API delete device-type] Successfully wrote device types to deviceTypes.json');
  } catch (error) {
    console.error('[API delete device-type] Error writing deviceTypes.json:', error);
    throw error;
  }
}

async function getDevicesFromFile(): Promise<Device[]> {
  console.log('[API delete device-type] Attempting to read devices.json for usage check from path:', devicesFilePath);
  try {
    const jsonData = await fs.promises.readFile(devicesFilePath, 'utf-8');
    if (!jsonData || jsonData.trim() === '') {
      return [];
    }
    const parsedData = JSON.parse(jsonData);
    return Array.isArray(parsedData) ? (parsedData as Device[]) : [];
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return [];
    }
    console.error('[API delete device-type] Error reading or parsing devices.json for usage check:', error);
    return [];
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { typeName: string } }
) {
  const typeNameToDelete = decodeURIComponent(params.typeName);
  console.log(`[API DELETE /api/device-types/${typeNameToDelete}] Received DELETE request.`);

  try {
    let deviceTypes = await getDeviceTypesFromFile();
    const devices = await getDevicesFromFile();

    const isTypeInUse = devices.some(device => device.type === typeNameToDelete);
    if (isTypeInUse) {
      console.log(`[API DELETE /api/device-types/${typeNameToDelete}] Type is in use and cannot be deleted.`);
      return NextResponse.json({ message: `Device type "${typeNameToDelete}" is currently in use by one or more devices and cannot be deleted.` }, { status: 409 });
    }

    const typeIndex = deviceTypes.findIndex(dt => dt.name === typeNameToDelete);
    if (typeIndex === -1) {
      console.log(`[API DELETE /api/device-types/${typeNameToDelete}] Device type not found.`);
      return NextResponse.json({ message: `Device type "${typeNameToDelete}" not found.` }, { status: 404 });
    }

    deviceTypes.splice(typeIndex, 1);
    await saveDeviceTypesToFile(deviceTypes);

    console.log(`[API DELETE /api/device-types/${typeNameToDelete}] Successfully deleted device type.`);
    return NextResponse.json({ message: `Device type "${typeNameToDelete}" deleted successfully.` }, { status: 200 });

  } catch (error: any) {
    console.error(`[API DELETE /api/device-types/${typeNameToDelete}] Failed to delete device type:`, error);
    return NextResponse.json({ message: 'Error deleting device type on server' }, { status: 500 });
  }
}
