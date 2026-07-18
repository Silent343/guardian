import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import {
  CommandResponse,
  SendCommandRequest,
} from '@core/models/command.model';

@Injectable({ providedIn: 'root' })
export class CommandService {
  private readonly http = inject(HttpClient);

  private base(deviceId: string): string {
    return `${environment.apiUrl}/devices/${deviceId}/commands`;
  }

  send(deviceId: string, req: SendCommandRequest): Observable<CommandResponse> {
    return this.http.post<CommandResponse>(this.base(deviceId), req);
  }

  history(deviceId: string): Observable<CommandResponse[]> {
    return this.http.get<CommandResponse[]>(this.base(deviceId));
  }

  cancel(deviceId: string, commandId: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.base(deviceId)}/${commandId}`
    );
  }
}
