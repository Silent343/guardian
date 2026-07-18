export interface LocationPoint {
  locationId: string;
  deviceId: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  altitude: number | null;
  speed: number | null;
  bearing: number | null;
  provider: string;
  address: string | null;
  measuredAt: string;
}

export interface LastKnownLocation {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  provider: string;
  address: string | null;
  measuredAt: string;
  ageSeconds: number;
}

export interface TrackingSession {
  sessionId: string;
  deviceId: string;
  intervalSeconds: number;
  active: boolean;
  startedAt: string;
}
