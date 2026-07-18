import { Injectable, computed, inject, signal } from '@angular/core';
import { DeviceSummary } from '@core/models/device.model';
import { DeviceService } from './device.service';

type LoadState = 'idle' | 'loading' | 'loaded' | 'error';

/**
 * DeviceStore — estado de la lista de dispositivos con signals.
 *
 * Expone computeds derivados (online, offline, conteos) que las vistas
 * consumen directamente. El patrón: la vista llama load(), el store maneja
 * el estado, la vista reacciona a los signals.
 */
@Injectable({ providedIn: 'root' })
export class DeviceStore {
  private readonly service = inject(DeviceService);

  private readonly _devices = signal<DeviceSummary[]>([]);
  private readonly _state = signal<LoadState>('idle');
  private readonly _error = signal<string | null>(null);

  readonly devices = this._devices.asReadonly();
  readonly state = this._state.asReadonly();
  readonly error = this._error.asReadonly();

  readonly isLoading = computed(() => this._state() === 'loading');
  readonly onlineCount = computed(
    () => this._devices().filter((d) => d.online).length
  );
  readonly total = computed(() => this._devices().length);
  readonly hasDevices = computed(() => this._devices().length > 0);

  load(): void {
    this._state.set('loading');
    this._error.set(null);
    this.service.list().subscribe({
      next: (devices) => {
        this._devices.set(devices);
        this._state.set('loaded');
      },
      error: () => {
        this._error.set('No se pudieron cargar tus dispositivos.');
        this._state.set('error');
      },
    });
  }

  removeLocally(deviceId: string): void {
    this._devices.update((list) => list.filter((d) => d.deviceId !== deviceId));
  }
}
