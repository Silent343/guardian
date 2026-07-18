import { Injectable, inject, signal } from '@angular/core';
import { AlertService } from './alert.service';
import { RealtimeService } from '@core/realtime/realtime.service';

/**
 * Payload de una alerta que llega por WebSocket (topic /alerts).
 * Coincide con lo que emite WebSocketPushSender del backend.
 */
interface IncomingAlert {
  title: string;
  message: string;
  deviceId: string | null;
  timestamp: string;
}

/**
 * AlertStore — fuente única del conteo de alertas sin leer.
 *
 * Alimenta el badge del shell. El flujo:
 * - Al iniciar sesión: carga el conteo por HTTP (refresh).
 * - Mientras la app está abierta: escucha /topic/user/{id}/alerts y
 *   incrementa el conteo por cada alerta entrante en vivo.
 * - Al marcar una alerta como leída: decrementa.
 *
 * Es un singleton para que el shell (badge) y la lista de alertas
 * compartan el mismo número, sin desincronizarse.
 */
@Injectable({ providedIn: 'root' })
export class AlertStore {
  private readonly service = inject(AlertService);
  private readonly realtime = inject(RealtimeService);

  private readonly _unread = signal(0);
  readonly unread = this._unread.asReadonly();

  private subscribed = false;

  /** Carga el conteo inicial y arranca la escucha en vivo. Idempotente. */
  init(): void {
    this.refresh();
    if (this.subscribed) return;
    this.subscribed = true;

    this.realtime.connect();
    this.realtime.alerts<IncomingAlert>().subscribe(() => {
      // Cada alerta entrante en vivo es, por definición, no leída.
      this._unread.update((n) => n + 1);
    });
  }

  /** Reconsulta el conteo real al backend (fuente de verdad). */
  refresh(): void {
    this.service.unreadCount().subscribe({
      next: ({ count }) => this._unread.set(count),
      error: () => {},
    });
  }

  /** Decrementa al marcar una alerta como leída (no baja de 0). */
  decrement(): void {
    this._unread.update((n) => Math.max(0, n - 1));
  }

  /** Pone el contador a 0 (p. ej. al abrir la bandeja y marcar todo). */
  clear(): void {
    this._unread.set(0);
  }
}
