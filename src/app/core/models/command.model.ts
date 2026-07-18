export type CommandType =
  | 'LOCK' | 'UNLOCK' | 'ALARM' | 'STOP_ALARM' | 'LOCATE'
  | 'CAPTURE_PHOTO' | 'RECORD_AUDIO' | 'SEND_MESSAGE'
  | 'GET_DEVICE_INFO' | 'WIPE' | 'CANCEL_WIPE' | 'BACKUP'
  | 'START_TRACKING' | 'STOP_TRACKING';

export type CommandStatus =
  | 'CREATED' | 'QUEUED' | 'DELIVERED' | 'EXECUTING'
  | 'COMPLETED' | 'FAILED' | 'TIMEOUT' | 'CANCELLED';

export interface CommandResponse {
  commandId: string;
  deviceId: string;
  type: CommandType;
  status: CommandStatus;
  deliveryChannel: string | null;
  result: Record<string, string> | null;
  failureReason: string | null;
  createdAt: string;
  deliveredAt: string | null;
  completedAt: string | null;
}

export interface SendCommandRequest {
  commandType: CommandType;
  payload?: Record<string, string>;
  mfaCode?: string;
}
