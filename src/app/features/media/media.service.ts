import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { MediaFile } from '@core/models/media.model';

@Injectable({ providedIn: 'root' })
export class MediaService {
  private readonly http = inject(HttpClient);

  /** Galería de un dispositivo (fotos/audios capturados). */
  gallery(deviceId: string, page = 0, size = 20): Observable<MediaFile[]> {
    return this.http.get<MediaFile[]>(
      `${environment.apiUrl}/devices/${deviceId}/media`,
      { params: { page, size } }
    );
  }

  /** Un archivo puntual, con URL de descarga firmada fresca. */
  getById(mediaId: string): Observable<MediaFile> {
    return this.http.get<MediaFile>(`${environment.apiUrl}/media/${mediaId}`);
  }
}
