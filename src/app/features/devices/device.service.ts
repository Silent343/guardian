import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { DeviceDetail, DeviceSummary } from '@core/models/device.model';

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/devices`;

  list(): Observable<DeviceSummary[]> {
    return this.http.get<DeviceSummary[]>(this.base);
  }

  detail(deviceId: string): Observable<DeviceDetail> {
    return this.http.get<DeviceDetail>(`${this.base}/${deviceId}`);
  }

  deregister(deviceId: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.base}/${deviceId}`);
  }
}
