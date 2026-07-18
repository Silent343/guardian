import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { MediaService } from './media.service';
import { MediaFile } from '@core/models/media.model';

/**
 * MediaGalleryComponent — la galería de medios capturados de un dispositivo.
 *
 * Las fotos (CAPTURE_PHOTO) se muestran en grilla con lightbox; los audios
 * (RECORD_AUDIO) con un reproductor inline. Cada archivo indica cuánto le
 * queda antes de expirar (retención de 30 días en el backend), para que el
 * usuario descargue lo importante a tiempo.
 *
 * Las URLs de descarga son firmadas y de vida corta: se recargan al abrir
 * la galería. Si una expira, se puede refrescar el archivo puntual.
 */
@Component({
  selector: 'g-media-gallery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  template: `
    @if (loading()) {
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        @for (i of [1, 2, 3]; track i) {
          <div class="g-panel aspect-square animate-pulse opacity-40"></div>
        }
      </div>
    } @else if (media().length === 0) {
      <div class="g-panel p-10 text-center">
        <div class="text-3xl mb-3 opacity-60">⊡</div>
        <h3 class="font-display font-600 text-lg mb-2">Sin capturas todavía</h3>
        <p class="text-text-dim text-sm max-w-sm mx-auto">
          Cuando envíes un comando de foto o grabación, los archivos
          capturados aparecerán aquí. Se conservan 30 días.
        </p>
      </div>
    } @else {
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        @for (item of photos(); track item.mediaId) {
          <button class="photo-tile" (click)="openLightbox(item)">
            <img [src]="item.downloadUrl" [alt]="'Captura ' + item.capturedAt"
                 loading="lazy" />
            <span class="photo-meta">
              {{ item.capturedAt | date: 'short' }}
            </span>
          </button>
        }
      </div>

      @if (audios().length > 0) {
        <div class="g-eyebrow mt-6 mb-3">Grabaciones</div>
        <div class="space-y-2">
          @for (item of audios(); track item.mediaId) {
            <div class="audio-row">
              <span class="audio-icon">♪</span>
              <div class="flex-1 min-w-0">
                <div class="telemetry text-xs text-text-dim mb-1.5">
                  {{ item.capturedAt | date: 'short' }} ·
                  {{ formatSize(item.sizeBytes) }} ·
                  expira {{ item.expiresAt | date: 'shortDate' }}
                </div>
                <audio controls preload="none" class="w-full h-9">
                  <source [src]="item.downloadUrl" type="audio/mp4" />
                </audio>
              </div>
            </div>
          }
        </div>
      }
    }

    <!-- Lightbox -->
    @if (selected(); as photo) {
      <div class="lightbox" (click)="closeLightbox()">
        <div class="lightbox-inner" (click)="$event.stopPropagation()">
          <img [src]="photo.downloadUrl" alt="Captura ampliada" />
          <div class="lightbox-bar">
            <span class="telemetry text-xs text-text-dim">
              {{ photo.capturedAt | date: 'medium' }} · expira
              {{ photo.expiresAt | date: 'shortDate' }}
            </span>
            <div class="flex gap-2">
              <a [href]="photo.downloadUrl" download class="btn-mini">Descargar</a>
              <button class="btn-mini" (click)="closeLightbox()">Cerrar</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .photo-tile {
        position: relative; aspect-ratio: 1; border-radius: 12px;
        overflow: hidden; border: 1px solid var(--g-line); cursor: pointer;
        background: var(--g-surface-2); padding: 0;
      }
      .photo-tile img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .photo-tile:hover { border-color: var(--g-signal-dim); }
      .photo-meta {
        position: absolute; bottom: 0; left: 0; right: 0;
        padding: 14px 8px 6px; font-size: 11px; color: #fff;
        font-family: 'IBM Plex Mono', monospace; text-align: left;
        background: linear-gradient(transparent, rgba(0,0,0,0.7));
      }
      .audio-row {
        display: flex; gap: 12px; align-items: center; padding: 12px 14px;
        background: var(--g-surface); border: 1px solid var(--g-line);
        border-radius: 12px;
      }
      .audio-icon {
        width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0;
        display: grid; place-items: center; font-size: 16px;
        background: rgba(52,225,196,0.12); color: var(--g-signal);
      }
      .lightbox {
        position: fixed; inset: 0; z-index: 50;
        background: rgba(0,0,0,0.85); backdrop-filter: blur(4px);
        display: grid; place-items: center; padding: 20px;
      }
      .lightbox-inner {
        max-width: 900px; width: 100%; background: var(--g-surface);
        border: 1px solid var(--g-line); border-radius: 16px; overflow: hidden;
      }
      .lightbox-inner img { width: 100%; max-height: 70vh; object-fit: contain; display: block; }
      .lightbox-bar {
        display: flex; align-items: center; justify-content: space-between;
        gap: 12px; padding: 12px 16px; border-top: 1px solid var(--g-line);
      }
      .btn-mini {
        padding: 6px 14px; border-radius: 8px; font-size: 13px;
        background: var(--g-surface-2); border: 1px solid var(--g-line);
        color: var(--g-text-hi); cursor: pointer; text-decoration: none;
        font-family: inherit;
      }
      .btn-mini:hover { border-color: var(--g-signal-dim); }
    `,
  ],
})
export class MediaGalleryComponent implements OnInit {
  private readonly service = inject(MediaService);

  readonly deviceId = input.required<string>();

  readonly media = signal<MediaFile[]>([]);
  readonly loading = signal(true);
  readonly selected = signal<MediaFile | null>(null);

  readonly photos = computed(() => this.media().filter((m) => m.mediaType === 'PHOTO'));
  readonly audios = computed(() => this.media().filter((m) => m.mediaType === 'AUDIO'));

  ngOnInit(): void {
    this.service.gallery(this.deviceId()).subscribe({
      next: (files) => {
        this.media.set(files);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openLightbox(photo: MediaFile): void {
    this.selected.set(photo);
  }

  closeLightbox(): void {
    this.selected.set(null);
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
