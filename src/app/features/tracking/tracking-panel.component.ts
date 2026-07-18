import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { TrackingService, LiveLocation } from './tracking.service';
import { RealtimeService } from '@core/realtime/realtime.service';
import { LiveMapComponent, MapPoint } from './live-map.component';
import { LastKnownLocation } from '@core/models/tracking.model';
import { ApiError } from '@core/models/api-error.model';

/**
 * TrackingPanelComponent — la vista de ubicación de un dispositivo.
 *
 * Dos modos según el estado del dispositivo:
 *
 * 1. ONLINE + tracking activo: recibe ubicaciones en vivo por WebSocket y
 *    el marcador se mueve en el mapa en tiempo real (teal).
 *
 * 2. OFFLINE / apagado: muestra la ÚLTIMA UBICACIÓN CONOCIDA (ámbar) con
 *    "visto hace X" — la respuesta al escenario del teléfono apagado.
 *    El usuario ve dónde estaba antes de perder señal.
 *
 * El panel arranca cargando la última conocida (siempre disponible) y, si
 * el usuario activa el tracking, cambia al stream en vivo.
 */
@Component({
  selector: 'g-tracking-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LiveMapComponent],
  template: `
    <div class="grid lg:grid-cols-[1fr_300px] gap-4">
      <!-- Mapa -->
      <div class="h-[420px]">
        @if (mapPoint()) {
          <g-live-map [point]="mapPoint()" />
        } @else {
          <div class="g-panel h-full grid place-items-center">
            <div class="text-center">
              <div class="telemetry text-text-dim text-sm">
                {{ loading() ? 'Cargando ubicación…' : 'Sin datos de ubicación' }}
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Panel lateral -->
      <div class="space-y-4">
        <!-- Estado de la ubicación -->
        <div class="g-panel p-4">
          <div class="g-eyebrow mb-3">Ubicación</div>

          @if (live()) {
            <div class="flex items-center gap-2 mb-2">
              <span class="live-dot"></span>
              <span class="text-signal text-sm font-500">En vivo</span>
            </div>
          } @else if (lastKnown(); as lk) {
            <div class="flex items-center gap-2 mb-2">
              <span class="stale-dot"></span>
              <span class="text-warn text-sm font-500">Última conocida</span>
            </div>
            <div class="telemetry text-xs text-text-dim">
              visto hace {{ humanAge(lk.ageSeconds) }}
            </div>
          }

          @if (currentAddress()) {
            <p class="text-sm mt-2 leading-relaxed">{{ currentAddress() }}</p>
          }
          @if (currentCoords(); as c) {
            <div class="telemetry text-xs text-text-dim mt-2">
              {{ c.lat.toFixed(5) }}, {{ c.lng.toFixed(5) }}
            </div>
          }
        </div>

        <!-- Controles de tracking -->
        <div class="g-panel p-4">
          <div class="g-eyebrow mb-3">Seguimiento en vivo</div>

          @if (!tracking()) {
            <p class="text-text-dim text-xs mb-3">
              Activa el seguimiento para ver el dispositivo moverse en el mapa
              en tiempo real.
            </p>
            <button class="btn-primary w-full" [disabled]="busy()" (click)="startTracking()">
              {{ busy() ? 'Activando…' : 'Activar seguimiento' }}
            </button>
          } @else {
            <div class="flex items-center gap-2 mb-3">
              <span class="live-dot"></span>
              <span class="text-sm text-signal">Seguimiento activo</span>
            </div>
            <button class="btn-ghost w-full" [disabled]="busy()" (click)="stopTracking()">
              {{ busy() ? 'Deteniendo…' : 'Detener' }}
            </button>
          }

          @if (feedback()) {
            <p class="text-xs mt-3" [class.text-alert]="feedbackError()"
               [class.text-text-dim]="!feedbackError()">
              {{ feedback() }}
            </p>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .live-dot {
        width: 8px; height: 8px; border-radius: 50%;
        background: var(--g-signal); box-shadow: 0 0 8px var(--g-signal);
      }
      .stale-dot {
        width: 8px; height: 8px; border-radius: 50%; background: var(--g-warn);
      }
      .btn-primary {
        padding: 10px; border-radius: 10px; border: none;
        background: var(--g-signal); color: #04231f; font-weight: 600;
        font-family: inherit; font-size: 14px; cursor: pointer;
      }
      .btn-primary:hover:not(:disabled) { filter: brightness(1.08); }
      .btn-primary:disabled { opacity: 0.6; cursor: default; }
      .btn-ghost {
        padding: 10px; border-radius: 10px; background: transparent;
        border: 1px solid var(--g-line); color: var(--g-text-dim);
        font-family: inherit; font-size: 14px; cursor: pointer;
      }
      .btn-ghost:hover:not(:disabled) { color: var(--g-text-hi); }
    `,
  ],
})
export class TrackingPanelComponent implements OnInit, OnDestroy {
  private readonly trackingService = inject(TrackingService);
  private readonly realtime = inject(RealtimeService);

  readonly deviceId = input.required<string>();

  readonly lastKnown = signal<LastKnownLocation | null>(null);
  readonly live = signal<LiveLocation | null>(null);
  readonly tracking = signal(false);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly feedbackError = signal(false);

  private liveSub?: Subscription;

  /** El punto que se dibuja: la ubicación viva tiene prioridad. */
  readonly mapPoint = computed<MapPoint | null>(() => {
    const l = this.live();
    if (l) {
      return {
        latitude: l.latitude,
        longitude: l.longitude,
        accuracyMeters: l.accuracy,
        fresh: true,
        label: 'Ubicación actual',
      };
    }
    const lk = this.lastKnown();
    if (lk) {
      return {
        latitude: lk.latitude,
        longitude: lk.longitude,
        accuracyMeters: lk.accuracyMeters,
        fresh: false,
        label: 'Última ubicación conocida',
      };
    }
    return null;
  });

  readonly currentAddress = computed(() => this.lastKnown()?.address ?? null);

  readonly currentCoords = computed(() => {
    const p = this.mapPoint();
    return p ? { lat: p.latitude, lng: p.longitude } : null;
  });

  ngOnInit(): void {
    // Siempre cargamos la última conocida: está disponible aunque el
    // dispositivo esté apagado (escenario teléfono apagado).
    this.trackingService.lastKnown(this.deviceId()).subscribe({
      next: (lk) => {
        this.lastKnown.set(lk);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  startTracking(): void {
    this.busy.set(true);
    this.feedback.set(null);
    this.trackingService.start(this.deviceId(), 30).subscribe({
      next: () => {
        this.busy.set(false);
        this.tracking.set(true);
        this.subscribeLive();
        this.showFeedback('Seguimiento activado. Esperando ubicaciones…');
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        const apiError = err.error as ApiError | undefined;
        this.showFeedback(apiError?.message ?? 'No se pudo activar.', true);
      },
    });
  }

  stopTracking(): void {
    this.busy.set(true);
    this.trackingService.stop(this.deviceId()).subscribe({
      next: () => {
        this.busy.set(false);
        this.tracking.set(false);
        this.liveSub?.unsubscribe();
        this.showFeedback('Seguimiento detenido.');
      },
      error: () => {
        this.busy.set(false);
        this.showFeedback('No se pudo detener.', true);
      },
    });
  }

  /** Suscribe al stream de ubicaciones y filtra por este dispositivo. */
  private subscribeLive(): void {
    this.realtime.connect();
    this.liveSub = this.realtime.locations<LiveLocation>().subscribe((loc) => {
      if (loc.deviceId === this.deviceId()) {
        this.live.set(loc);
      }
    });
  }

  /** Convierte segundos en algo legible: "3 min", "2 h", "5 d". */
  humanAge(seconds: number): string {
    if (seconds < 60) return `${seconds} s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} h`;
    return `${Math.floor(seconds / 86400)} d`;
  }

  private showFeedback(message: string, isError = false): void {
    this.feedback.set(message);
    this.feedbackError.set(isError);
  }

  ngOnDestroy(): void {
    this.liveSub?.unsubscribe();
  }
}
