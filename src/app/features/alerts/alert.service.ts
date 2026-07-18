import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Alert } from '@core/models/alert.model';

@Injectable({ providedIn: 'root' })
export class AlertService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/alerts`;

  list(unreadOnly = false): Observable<Alert[]> {
    return this.http.get<Alert[]>(this.base, { params: { unreadOnly } });
  }

  unreadCount(): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.base}/unread-count`);
  }

  markRead(alertId: string): Observable<void> {
    return this.http.patch<void>(`${this.base}/${alertId}/read`, {});
  }
}
