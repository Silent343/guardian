export type DeviceStatus = 'ACTIVE' | 'REVOKED';
export type NetworkType = 'WIFI' | 'MOBILE' | 'NONE' | 'UNKNOWN';

export interface DeviceSummary {
  deviceId: string;
  displayName: string;
  model: string;
  manufacturer: string;
  osVersion: string;
  online: boolean;
  batteryLevel: number | null;
  networkType: NetworkType;
  lastSeenAt: string | null;
  registeredAt: string;
}

export interface DeviceDetail extends DeviceSummary {
  agentVersion: string;
  status: DeviceStatus;
  lockScreenMessage: string | null;
  hasFcmToken: boolean;
  updatedAt: string;
}
