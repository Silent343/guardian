import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { DeviceService } from './device.service';
import { CommandService } from '@features/commands/command.service';
import { TrackingPanelComponent } from '@features/tracking/tracking-panel.component';
import { MediaGalleryComponent } from '@features/media/media-gallery.component';
import { PresenceRingComponent, PresenceState } from '@shared/ui/presence-ring.component';
import { DeviceDetail } from '@core/models/device.model';
import { CommandType } from '@core/models/command.model';
import { ApiError } from '@core/models/api-error.model';

interface ActionButton {
  type: CommandType;
  label: string;
  icon: string;
  danger?: boolean;
}

/**
 * DeviceDetailComponent — el centro de comando de un dispositivo.
 *
 * Muestra el estado (presencia, batería, red) y las acciones remotas.
 * Las acciones críticas (bloquear, alarma, borrar) son botones grandes y
 * claros: en una emergencia, tienes que actuar rápido y sin dudar.
 *
 * El deviceId llega por component input binding desde la ruta.
 */
@Component({
  selector: 'g-device-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, PresenceRingComponent, TrackingPanelComponent, MediaGalleryComponent],
  template: `
    <div class="max-w-4xl mx-auto">
      <button class="back-link mb-5" (click)="goBack()">← Dispositivos</button>

      @if (loading()) {
        <div class="g-panel h-40 animate-pulse opacity-40"></div>
      } @else if (device(); as d) {
        <!-- Cabecera del dispositivo -->
        <div class="g-panel p-6 mb-5 flex items-center gap-5">
          <g-presence-ring [state]="presence()" [size]="60" />
          <div class="flex-1 min-w-0">
            <h1 class="font-display font-600 text-2xl truncate">
              {{ d.displayName }}
            </h1>
            <div class="telemetry text-sm text-text-dim mt-1">
              {{ d.manufacturer }} · {{ d.osVersion }} · agente {{ d.agentVersion }}
            </div>
          </div>
          <div class="text-right shrink-0">
            @if (d.online) {
              <span class="badge badge--online">En línea</span>
            } @else {
              <span class="badge badge--offline">Desconectado</span>
            }
            @if (d.batteryLevel !== null) {
              <div class="telemetry text-sm text-text-dim mt-2">
                {{ d.batteryLevel }}% · {{ d.networkType }}
              </div>
            }
            @if (d.lastSeenAt) {
              <div class="telemetry text-xs text-text-dim mt-1">
                visto {{ d.lastSeenAt | date: 'short' }}
              </div>
            }
          </div>
        </div>

        <!-- Feedback de acción -->
        @if (feedback()) {
          <div class="feedback" [class.feedback--error]="feedbackError()">
            {{ feedback() }}
          </div>
        }

        <!-- Pestañas -->
        <div class="tabs mb-5">
          <button
            class="tab-btn"
            [class.tab-btn--active]="tab() === 'actions'"
            (click)="tab.set('actions')"
          >
            Acciones
          </button>
          <button
            class="tab-btn"
            [class.tab-btn--active]="tab() === 'location'"
            (click)="tab.set('location')"
          >
            Ubicación
          </button>
          <button
            class="tab-btn"
            [class.tab-btn--active]="tab() === 'media'"
            (click)="tab.set('media')"
          >
            Capturas
          </button>
        </div>

        @if (tab() === 'actions') {
          <!-- Acciones rápidas -->
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
            @for (action of actions; track action.type) {
              <button
                class="action-btn"
                [class.action-btn--danger]="action.danger"
                [disabled]="sending()"
                (click)="send(action.type)"
              >
                <span class="action-icon">{{ action.icon }}</span>
                {{ action.label }}
              </button>
            }
          </div>

          <p class="text-text-dim text-xs">
            Las acciones se entregan al instante si el dispositivo está en línea,
            o quedan en cola y se ejecutan cuando reconecte.
          </p>
        } @else if (tab() === 'location') {
          <g-tracking-panel [deviceId]="deviceId()" />
        } @else {
          <g-media-gallery [deviceId]="deviceId()" />
        }
      } @else {
        <div class="g-panel p-6 text-center">
          <p class="text-alert">No se encontró el dispositivo.</p>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .back-link {
        background: transparent; border: none; color: var(--g-text-dim);
        font-family: inherit; font-size: 14px; cursor: pointer; padding: 0;
      }
      .back-link:hover { color: var(--g-text-hi); }
      .badge {
        font-size: 11px; font-weight: 600; padding: 3px 9px;
        border-radius: 999px;
      }
      .badge--online { background: rgba(52,225,196,0.12); color: var(--g-signal); }
      .badge--offline { background: var(--g-surface-2); color: var(--g-text-dim); }
      .action-btn {
        display: flex; flex-direction: column; align-items: center; gap: 8px;
        padding: 18px 12px; border-radius: 12px;
        background: var(--g-surface); border: 1px solid var(--g-line);
        color: var(--g-text-hi); font-family: inherit; font-size: 13px;
        font-weight: 500; cursor: pointer; transition: border-color 0.15s;
      }
      .action-btn:hover:not(:disabled) { border-color: var(--g-signal-dim); }
      .action-btn:disabled { opacity: 0.5; cursor: default; }
      .action-btn--danger:hover:not(:disabled) { border-color: var(--g-alert); }
      .action-icon { font-size: 22px; }
      .tabs {
        display: inline-flex; gap: 4px; padding: 4px;
        background: var(--g-surface); border: 1px solid var(--g-line);
        border-radius: 10px;
      }
      .tab-btn {
        padding: 7px 16px; border-radius: 7px; border: none;
        background: transparent; color: var(--g-text-dim);
        font-family: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
      }
      .tab-btn--active { background: var(--g-surface-2); color: var(--g-signal); }
      .feedback {
        border-radius: 10px; padding: 11px 14px; margin-bottom: 20px;
        font-size: 14px; background: rgba(52,225,196,0.1);
        border: 1px solid rgba(52,225,196,0.25); color: var(--g-signal);
      }
      .feedback--error {
        background: rgba(255,84,112,0.08);
        border-color: rgba(255,84,112,0.25); color: var(--g-alert);
      }
    `,
  ],
})
export class DeviceDetailComponent implements OnInit {
  private readonly deviceService = inject(DeviceService);
  private readonly commandService = inject(CommandService);
  private readonly router = inject(Router);

  /** Llega por component input binding desde la ruta /devices/:deviceId */
  readonly deviceId = input.required<string>();

  readonly device = signal<DeviceDetail | null>(null);
  readonly loading = signal(true);
  readonly sending = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly feedbackError = signal(false);
  readonly tab = signal<'actions' | 'location' | 'media'>('actions');

  readonly actions: ActionButton[] = [
    { type: 'LOCATE', label: 'Localizar', icon: '⊹' },
    { type: 'LOCK', label: 'Bloquear', icon: '🔒' },
    { type: 'ALARM', label: 'Alarma', icon: '♪' },
    { type: 'CAPTURE_PHOTO', label: 'Tomar foto', icon: '⊡' },
    { type: 'GET_DEVICE_INFO', label: 'Estado', icon: 'ⓘ' },
    { type: 'WIPE', label: 'Borrar todo', icon: '⌫', danger: true },
  ];

  presence(): PresenceState {
    return this.device()?.online ? 'online' : 'offline';
  }

  ngOnInit(): void {
    this.deviceService.detail(this.deviceId()).subscribe({
      next: (d) => {
        this.device.set(d);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  send(type: CommandType): void {
    // WIPE requiere MFA — se maneja en un flujo aparte (siguiente iteración).
    if (type === 'WIPE') {
      this.showFeedback(
        'Borrar el dispositivo requiere verificación MFA (próximamente).',
        true
      );
      return;
    }

    this.sending.set(true);
    this.feedback.set(null);
    this.commandService.send(this.deviceId(), { commandType: type }).subscribe({
      next: () => {
        this.sending.set(false);
        this.showFeedback('Comando enviado. Esperando confirmación del dispositivo.');
      },
      error: (err: HttpErrorResponse) => {
        this.sending.set(false);
        const apiError = err.error as ApiError | undefined;
        this.showFeedback(apiError?.message ?? 'No se pudo enviar el comando.', true);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/devices']);
  }

  private showFeedback(message: string, isError = false): void {
    this.feedback.set(message);
    this.feedbackError.set(isError);
  }
}
