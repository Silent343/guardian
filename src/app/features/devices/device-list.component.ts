import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DeviceStore } from './device.store';
import { PresenceRingComponent, PresenceState } from '@shared/ui/presence-ring.component';
import { DeviceSummary } from '@core/models/device.model';

/**
 * DeviceListComponent — la vista principal: todos tus dispositivos de un
 * vistazo, con su estado de presencia (el anillo firma), batería y última
 * conexión. Los online se muestran primero (orden que ya trae el backend).
 */
@Component({
  selector: 'g-device-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, PresenceRingComponent],
  template: `
    <div class="max-w-5xl mx-auto">
      <!-- Encabezado con resumen -->
      <div class="flex items-end justify-between mb-6">
        <div>
          <div class="g-eyebrow mb-1.5">Tus dispositivos</div>
          <h1 class="font-display font-600 text-2xl">Panel de control</h1>
        </div>
        @if (store.hasDevices()) {
          <div class="telemetry text-sm text-text-dim">
            <span class="text-signal">{{ store.onlineCount() }}</span>
            / {{ store.total() }} en línea
          </div>
        }
      </div>

      @if (store.isLoading()) {
        <div class="grid gap-3">
          @for (i of [1, 2, 3]; track i) {
            <div class="g-panel h-24 animate-pulse opacity-40"></div>
          }
        </div>
      } @else if (store.error()) {
        <div class="g-panel p-6 text-center">
          <p class="text-alert mb-3">{{ store.error() }}</p>
          <button class="btn-ghost" (click)="store.load()">Reintentar</button>
        </div>
      } @else if (!store.hasDevices()) {
        <!-- Empty state: invitación a actuar, no decoración -->
        <div class="g-panel p-10 text-center">
          <g-presence-ring [size]="56" state="offline" />
          <h2 class="font-display font-600 text-xl mt-5 mb-2">
            Aún no tienes dispositivos
          </h2>
          <p class="text-text-dim text-sm max-w-md mx-auto">
            Instala la app Guardian en tu teléfono Android y vincúlalo con tu
            cuenta. Aparecerá aquí y podrás localizarlo, bloquearlo y protegerlo.
          </p>
        </div>
      } @else {
        <div class="grid gap-3">
          @for (device of store.devices(); track device.deviceId) {
            <a
              [routerLink]="['/devices', device.deviceId]"
              class="device-card"
            >
              <g-presence-ring [state]="presenceOf(device)" [size]="44" />

              <div class="flex-1 min-w-0">
                <div class="font-500 truncate">{{ device.displayName }}</div>
                <div class="telemetry text-xs text-text-dim mt-0.5">
                  {{ device.osVersion }}
                  @if (device.lastSeenAt) {
                    · visto {{ device.lastSeenAt | date: 'short' }}
                  }
                </div>
              </div>

              <div class="text-right shrink-0">
                @if (device.online) {
                  <span class="badge badge--online">En línea</span>
                } @else {
                  <span class="badge badge--offline">Desconectado</span>
                }
                @if (device.batteryLevel !== null) {
                  <div class="telemetry text-xs text-text-dim mt-1.5">
                    {{ device.batteryLevel }}% · {{ device.networkType }}
                  </div>
                }
              </div>
            </a>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .device-card {
        display: flex; align-items: center; gap: 16px;
        padding: 16px 18px; border-radius: 14px;
        background: var(--g-surface); border: 1px solid var(--g-line);
        transition: border-color 0.15s, transform 0.05s;
      }
      .device-card:hover { border-color: var(--g-signal-dim); }
      .device-card:active { transform: translateY(1px); }
      .badge {
        font-size: 11px; font-weight: 600; padding: 3px 9px;
        border-radius: 999px; letter-spacing: 0.02em;
      }
      .badge--online { background: rgba(52,225,196,0.12); color: var(--g-signal); }
      .badge--offline { background: var(--g-surface-2); color: var(--g-text-dim); }
      .btn-ghost {
        padding: 8px 16px; border-radius: 10px; background: transparent;
        border: 1px solid var(--g-line); color: var(--g-text-dim);
        font-family: inherit; font-size: 14px; cursor: pointer;
      }
      .btn-ghost:hover { color: var(--g-text-hi); }
    `,
  ],
})
export class DeviceListComponent implements OnInit {
  readonly store = inject(DeviceStore);

  ngOnInit(): void {
    this.store.load();
  }

  presenceOf(device: DeviceSummary): PresenceState {
    return device.online ? 'online' : 'offline';
  }
}
