import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type PresenceState = 'online' | 'offline' | 'alert';

/**
 * PresenceRing — el elemento firma de Guardian.
 *
 * Un anillo de presencia estilo radar que comunica el estado de un
 * dispositivo de un vistazo:
 * - online: respiración lenta en teal (señal viva)
 * - offline: anillo estático atenuado (sin señal)
 * - alert:  pulso rojo urgente (algo pasó)
 *
 * El barrido de radar (la línea que gira) solo aparece cuando el
 * dispositivo está online: refuerza la metáfora de "buscando/rastreando".
 * Respeta prefers-reduced-motion (las animaciones se desactivan en CSS global).
 */
@Component({
  selector: 'g-presence-ring',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="presence"
      [class.presence--online]="state() === 'online'"
      [class.presence--offline]="state() === 'offline'"
      [class.presence--alert]="state() === 'alert'"
      [style.width.px]="size()"
      [style.height.px]="size()"
      role="img"
      [attr.aria-label]="label()"
    >
      <span class="presence__pulse"></span>
      <span class="presence__ring"></span>
      @if (state() === 'online') {
        <span class="presence__sweep"></span>
      }
      <span class="presence__core"></span>
    </div>
  `,
  styles: [
    `
      .presence {
        position: relative;
        display: inline-grid;
        place-items: center;
      }
      .presence__ring,
      .presence__pulse,
      .presence__sweep,
      .presence__core {
        position: absolute;
        border-radius: 50%;
      }
      .presence__ring {
        inset: 0;
        border: 1.5px solid var(--g-line);
      }
      .presence__core {
        width: 30%;
        height: 30%;
      }
      .presence__pulse {
        inset: 0;
      }

      /* Online: barrido de radar + respiración + núcleo teal */
      .presence--online .presence__ring { border-color: var(--g-signal-dim); }
      .presence--online .presence__core {
        background: var(--g-signal);
        box-shadow: 0 0 10px 1px var(--g-signal);
      }
      .presence--online .presence__pulse {
        border: 1.5px solid var(--g-signal);
        animation: breathe 2.6s ease-in-out infinite;
      }
      .presence--online .presence__sweep {
        inset: 0;
        background: conic-gradient(
          from 0deg,
          rgba(52, 225, 196, 0) 0deg,
          rgba(52, 225, 196, 0) 300deg,
          rgba(52, 225, 196, 0.5) 360deg
        );
        animation: sweep 3s linear infinite;
      }

      /* Offline: todo atenuado, sin animación */
      .presence--offline .presence__core { background: var(--g-text-dim); opacity: 0.5; }
      .presence--offline .presence__ring { border-style: dashed; }

      /* Alert: pulso rojo urgente */
      .presence--alert .presence__ring { border-color: var(--g-alert); }
      .presence--alert .presence__core {
        background: var(--g-alert);
        box-shadow: 0 0 12px 2px var(--g-alert);
      }
      .presence--alert .presence__pulse {
        border: 1.5px solid var(--g-alert);
        animation: breathe 1.1s ease-in-out infinite;
      }

      @keyframes breathe {
        0%   { transform: scale(1);    opacity: 0.9; }
        70%  { transform: scale(1.35); opacity: 0; }
        100% { transform: scale(1.35); opacity: 0; }
      }
      @keyframes sweep {
        from { transform: rotate(0deg); }
        to   { transform: rotate(360deg); }
      }
    `,
  ],
})
export class PresenceRingComponent {
  readonly state = input<PresenceState>('offline');
  readonly size = input<number>(44);

  readonly label = computed(() => {
    switch (this.state()) {
      case 'online': return 'Dispositivo en línea';
      case 'alert': return 'Dispositivo con alerta';
      default: return 'Dispositivo desconectado';
    }
  });
}
