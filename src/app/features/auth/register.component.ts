import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '@core/auth/auth.service';
import { ApiError } from '@core/models/api-error.model';

/**
 * RegisterComponent — creación de cuenta.
 *
 * Tras registrarse, el backend envía un correo de verificación; el usuario
 * queda en PENDING_VERIFICATION hasta confirmarlo. Aquí solo se crea la
 * cuenta y se dirige al login.
 */
@Component({
  selector: 'g-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center p-6 bg-ink">
      <div class="w-full max-w-sm">
        <div class="flex items-center gap-2.5 mb-8">
          <span class="brand-mark"></span>
          <span class="font-display font-600 text-lg">Guardian</span>
        </div>

        @if (!done()) {
          <h2 class="font-display font-600 text-2xl mb-1">Crear cuenta</h2>
          <p class="text-text-dim text-sm mb-7">
            Empieza a proteger tus dispositivos en minutos.
          </p>

          <form (ngSubmit)="submit()" class="space-y-4">
            <div>
              <label class="field-label" for="email">Correo</label>
              <input
                id="email" name="email" type="email"
                [(ngModel)]="email" required autocomplete="email"
                class="field" placeholder="tu@correo.com"
              />
            </div>
            <div>
              <label class="field-label" for="password">Contraseña</label>
              <input
                id="password" name="password" type="password"
                [(ngModel)]="password" required autocomplete="new-password"
                class="field" placeholder="Mínimo 8 caracteres"
              />
              <p class="text-text-dim text-xs mt-1.5">
                Usa 8+ caracteres con mayúsculas, minúsculas, números y símbolos.
              </p>
            </div>
            <div>
              <label class="field-label" for="passwordConfirmation">Confirmar contraseña</label>
              <input
                id="passwordConfirmation" name="passwordConfirmation" type="password"
                [(ngModel)]="passwordConfirmation" required autocomplete="new-password"
                class="field" placeholder="Repite tu contraseña"
              />
            </div>

            @if (error()) {
              <p class="error-msg">{{ error() }}</p>
            }

            <button type="submit" class="btn-primary w-full" [disabled]="loading()">
              {{ loading() ? 'Creando…' : 'Crear cuenta' }}
            </button>
          </form>
        } @else {
          <div class="g-panel p-6 text-center">
            <div class="check-badge">✓</div>
            <h2 class="font-display font-600 text-xl mt-4 mb-2">Revisa tu correo</h2>
            <p class="text-text-dim text-sm">
              Tu cuenta está pendiente de verificación para
              <span class="text-text-hi">{{ email }}</span>.
              Revisa tu bandeja y spam; confirma el enlace para activarla.
            </p>
            <button type="button" class="btn-secondary mt-5" [disabled]="resending()" (click)="resendVerification()">
              {{ resending() ? 'Reenviando…' : 'Reenviar enlace' }}
            </button>
            @if (resendMessage()) {
              <p class="text-text-dim text-xs mt-3">{{ resendMessage() }}</p>
            }
          </div>
        }

        <p class="text-text-dim text-sm mt-7 text-center">
          ¿Ya tienes cuenta?
          <a routerLink="/login" class="text-signal hover:underline">Ingresar</a>
        </p>
      </div>
    </div>
  `,
  styles: [
    `
      .brand-mark {
        width: 20px; height: 20px; border-radius: 50%;
        border: 2px solid var(--g-signal);
        box-shadow: 0 0 10px -1px var(--g-signal); position: relative;
      }
      .brand-mark::after {
        content: ''; position: absolute; inset: 4px; border-radius: 50%;
        background: var(--g-signal);
      }
      .field-label {
        display: block; font-size: 12px; font-weight: 500;
        color: var(--g-text-dim); margin-bottom: 6px;
      }
      .field {
        width: 100%; padding: 11px 13px; border-radius: 10px;
        background: var(--g-surface); border: 1px solid var(--g-line);
        color: var(--g-text-hi); font-family: inherit; font-size: 14px;
      }
      .field:focus { outline: none; border-color: var(--g-signal); }
      .field::placeholder { color: #566072; }
      .btn-primary {
        padding: 11px; border-radius: 10px; border: none;
        background: var(--g-signal); color: #04231f; font-weight: 600;
        font-family: inherit; font-size: 14px; cursor: pointer;
      }
      .btn-primary:hover:not(:disabled) { filter: brightness(1.08); }
      .btn-primary:disabled { opacity: 0.6; cursor: default; }
      .btn-secondary {
        padding: 9px 12px; border-radius: 8px; background: transparent;
        border: 1px solid var(--g-line); color: var(--g-text-hi);
        font: inherit; font-size: 13px; cursor: pointer;
      }
      .btn-secondary:disabled { opacity: 0.6; cursor: default; }
      .error-msg {
        color: var(--g-alert); font-size: 13px;
        background: rgba(255, 84, 112, 0.08);
        border: 1px solid rgba(255, 84, 112, 0.2);
        border-radius: 8px; padding: 9px 11px;
      }
      .check-badge {
        width: 48px; height: 48px; border-radius: 50%;
        background: rgba(52, 225, 196, 0.12);
        color: var(--g-signal); display: grid; place-items: center;
        font-size: 24px; margin: 0 auto;
      }
    `,
  ],
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly done = signal(false);
  readonly resending = signal(false);
  readonly resendMessage = signal<string | null>(null);

  email = '';
  password = '';
  passwordConfirmation = '';

  submit(): void {
    this.error.set(null);

    // Validación en el cliente antes del round-trip: evita golpear al
    // backend con un desajuste que sabemos de antemano que va a fallar.
    if (this.password !== this.passwordConfirmation) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.loading.set(true);
    this.auth.register({
      email: this.email,
      password: this.password,
      passwordConfirmation: this.passwordConfirmation,
    }).subscribe({
      next: () => {
        this.loading.set(false);
        // Verificación de email desactivada: la cuenta queda activa al
        // instante, así que enviamos al usuario directo al login.
        this.router.navigate(['/login'], { queryParams: { registered: '1' } });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const apiError = err.error as ApiError | undefined;
        this.error.set(apiError?.message ?? 'No se pudo crear la cuenta.');
      },
    });
  }

  resendVerification(): void {
    this.resending.set(true);
    this.resendMessage.set(null);
    this.auth.resendVerificationEmail(this.email).subscribe({
      next: (response) => {
        this.resending.set(false);
        this.resendMessage.set(response.message);
      },
      error: (err: HttpErrorResponse) => {
        this.resending.set(false);
        const apiError = err.error as ApiError | undefined;
        this.resendMessage.set(apiError?.message ?? 'No pudimos solicitar el reenvío. Inténtalo nuevamente.');
      },
    });
  }
}
