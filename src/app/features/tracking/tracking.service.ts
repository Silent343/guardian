import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import {
  LastKnownLocation,
  LocationPoint,
  TrackingSession,
} from '@core/models/tracking.model';

/**
 * Mensaje del stream de ubicaciones en vivo (WebSocket).
 * Coincide con el payload que emite StompLocationStreamAdapter del backend.
 */
export interface LiveLocation {
  deviceId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  bearing: number | null;
  provider: string;
  measuredAt: string;
}

@Injectable({ providedIn: 'root' })
export class TrackingService {
  private readonly http = inject(HttpClient);

  private base(deviceId: string): string {
    return `${environment.apiUrl}/devices/${deviceId}/tracking`;
  }

  start(deviceId: string, intervalSeconds: number): Observable<TrackingSession> {
    return this.http.post<TrackingSession>(`${this.base(deviceId)}/start`, {
      intervalSeconds,
    });
  }

  stop(deviceId: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base(deviceId)}/stop`, {});
  }

  lastKnown(deviceId: string): Observable<LastKnownLocation> {
    return this.http.get<LastKnownLocation>(`${this.base(deviceId)}/last-known`);
  }

  history(
    deviceId: string,
    from: string,
    to: string
  ): Observable<LocationPoint[]> {
    return this.http.get<LocationPoint[]>(`${this.base(deviceId)}/history`, {
      params: { from, to },
    });
  }
}
