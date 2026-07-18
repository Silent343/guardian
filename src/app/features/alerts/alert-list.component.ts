import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { AlertService } from './alert.service';
import { AlertStore } from './alert.store';
import { Alert, Severity } from '@core/models/alert.model';

/**
 * AlertListComponent — bandeja de alertas de seguridad.
 *
 * Las alertas críticas (cambio de SIM, intento de desinstalación) van
 * primero y se distinguen visualmente. Marcar como leída es inmediato
 * (optimista): la UI reacciona al toque, la petición va en paralelo.
 */
@Component({
  selector: 'g-alert-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  template: `
    <div class="max-w-3xl mx-auto">
      <div class="flex items-end justify-between mb-6">
        <div>
          <div class="g-eyebrow mb-1.5">Seguridad</div>
          <h1 class="font-display font-600 text-2xl">Alertas</h1>
        </div>
        @if (unreadCount() > 0) {
          <span class="badge-count">{{ unreadCount() }} sin leer</span>
        }
      </div>

      @if (loading()) {
        <div class="grid gap-3">
          @for (i of [1, 2, 3]; track i) {
            <div class="g-panel h-20 animate-pulse opacity-40"></div>
          }
        </div>
      } @else if (alerts().length === 0) {
        <div class="g-panel p-10 text-center">
          <div class="calm-badge">✓</div>
          <h2 class="font-display font-600 text-xl mt-4 mb-2">Todo tranquilo</h2>
          <p class="text-text-dim text-sm">
            No hay alertas de seguridad. Te avisaremos si algo pasa con tus
            dispositivos.
          </p>
        </div>
      } @else {
        <div class="grid gap-3">
          @for (alert of alerts(); track alert.alertId) {
            <div
              class="alert-card"
              [class.alert-card--unread]="!alert.read"
              [class]="severityClass(alert.severity)"
              (click)="markRead(alert)"
            >
              <span class="sev-dot"></span>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-500">{{ alert.title }}</span>
                  @if (!alert.read) { <span class="unread-dot"></span> }
                </div>
                <p class="text-text-dim text-sm mt-1">{{ alert.message }}</p>
                <div class="telemetry text-xs text-text-dim mt-1.5">
                  {{ alert.createdAt | date: 'short' }}
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .badge-count {
        font-size: 12px; font-weight: 600; padding: 4px 10px;
        border-radius: 999px; background: rgba(255,84,112,0.12);
        color: var(--g-alert);
      }
      .alert-card {
        display: flex; gap: 14px; padding: 16px 18px; border-radius: 14px;
        background: var(--g-surface); border: 1px solid var(--g-line);
        cursor: pointer; transition: border-color 0.15s;
      }
      .alert-card:hover { border-color: var(--g-text-dim); }
      .alert-card--unread { background: var(--g-surface-2); }
      .sev-dot {
        width: 8px; height: 8px; border-radius: 50%; margin-top: 6px;
        flex-shrink: 0;
      }
      .sev--critical .sev-dot { background: var(--g-alert); box-shadow: 0 0 8px var(--g-alert); }
      .sev--warning .sev-dot { background: var(--g-warn); }
      .sev--info .sev-dot { background: var(--g-text-dim); }
      .sev--critical.alert-card--unread { border-color: rgba(255,84,112,0.3); }
      .unread-dot {
        width: 6px; height: 6px; border-radius: 50%;
        background: var(--g-signal);
      }
      .calm-badge, .unread-dot { flex-shrink: 0; }
      .calm-badge {
        width: 48px; height: 48px; border-radius: 50%;
        background: rgba(52,225,196,0.12); color: var(--g-signal);
        display: grid; place-items: center; font-size: 24px; margin: 0 auto;
      }
    `,
  ],
})
export class AlertListComponent implements OnInit {
  private readonly service = inject(AlertService);
  private readonly store = inject(AlertStore);

  readonly alerts = signal<Alert[]>([]);
  readonly loading = signal(true);
  readonly unreadCount = computed(
    () => this.alerts().filter((a) => !a.read).length
  );

  ngOnInit(): void {
    this.service.list().subscribe({
      next: (alerts) => {
        this.alerts.set(alerts);
        this.loading.set(false);
        // Sincronizar el badge con el conteo real del servidor.
        this.store.refresh();
      },
      error: () => this.loading.set(false),
    });
  }

  markRead(alert: Alert): void {
    if (alert.read) return;
    // Optimista: actualizar la UI ya, la petición va en paralelo.
    this.alerts.update((list) =>
      list.map((a) => (a.alertId === alert.alertId ? { ...a, read: true } : a))
    );
    this.store.decrement(); // baja el badge del shell al instante
    this.service.markRead(alert.alertId).subscribe({ error: () => {} });
  }

  severityClass(severity: Severity): string {
    return `sev--${severity.toLowerCase()}`;
  }
}
