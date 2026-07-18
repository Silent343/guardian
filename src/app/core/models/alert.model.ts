export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface Alert {
  alertId: string;
  deviceId: string | null;
  severity: Severity;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SecurityEvent {
  eventId: string;
  deviceId: string | null;
  type: string;
  severity: Severity;
  source: string;
  details: Record<string, string>;
  occurredAt: string;
}
