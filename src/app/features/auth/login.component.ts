import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '@core/auth/auth.service';
import { ApiError } from '@core/models/api-error.model';

/**
 * LoginComponent — acceso a Guardian.
 *
 * Maneja el flujo de dos pasos: credenciales → (si hay MFA) código TOTP.
 * El panel de la izquierda es el "hero": comunica de qué se trata Guardian
 * con el anillo de presencia como ancla visual.
 */
@Component({
  selector: 'g-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-screen grid lg:grid-cols-2 bg-ink">
      <!-- Hero -->
      <div
        class="hidden lg:flex flex-col justify-between p-12 border-r border-line relative overflow-hidden"
      >
        <div class="flex items-center gap-2.5">
          <span class="brand-mark"></span>
          <span class="font-display font-600 text-lg">Guardian</span>
        </div>

        <div class="relative z-10">
          <div class="g-eyebrow mb-4">Protección de dispositivos</div>
          <h1 class="font-display font-700 text-4xl leading-tight mb-4">
            Tu teléfono,<br />bajo tu control.
          </h1>
          <p class="text-text-dim max-w-sm leading-relaxed">
            Localiza, bloquea y protege tus dispositivos Android en tiempo real.
            Si te lo roban, sabes dónde está y qué hacer — incluso si lo apagan.
          </p>
        </div>

        <!-- Radar de fondo (ancla visual del hero) -->
        <div class="radar" aria-hidden="true">
          <span class="radar__sweep"></span>
        </div>

        <div class="telemetry text-xs text-text-dim relative z-10">
          lat -12.0464 · lng -77.0428 · Lima, PE
        </div>
      </div>

      <!-- Form -->
      <div class="flex items-center justify-center p-6">
        <div class="w-full max-w-sm">
          <div class="lg:hidden flex items-center gap-2.5 mb-8">
            <span class="brand-mark"></span>
            <span class="font-display font-600 text-lg">Guardian</span>
          </div>

          @if (step() === 'credentials') {
            <h2 class="font-display font-600 text-2xl mb-1">Ingresar</h2>
            <p class="text-text-dim text-sm mb-7">Accede a tu consola de control.</p>

            @if (justRegistered()) {
              <p class="success-msg mb-4">Cuenta creada. Ya puedes iniciar sesión.</p>
            }

            <form (ngSubmit)="submitCredentials()" class="space-y-4">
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
                  [(ngModel)]="password" required autocomplete="current-password"
                  class="field" placeholder="••••••••"
                />
              </div>

              @if (error()) {
                <p class="error-msg">{{ error() }}</p>
              }

              <button type="submit" class="btn-primary w-full" [disabled]="loading()">
                {{ loading() ? 'Verificando…' : 'Ingresar' }}
              </button>
              <a routerLink="/forgot-password" class="block text-center text-sm text-signal hover:underline">
                ¿Olvidaste tu contraseña?
              </a>
            </form>
          } @else {
            <h2 class="font-display font-600 text-2xl mb-1">Verificación</h2>
            <p class="text-text-dim text-sm mb-7">
              Ingresa el código de 6 dígitos de tu app de autenticación.
            </p>

            <form (ngSubmit)="submitMfa()" class="space-y-4">
              <div>
                <label class="field-label" for="code">Código</label>
                <input
                  id="code" name="code" type="text" inputmode="numeric"
                  [(ngModel)]="mfaCode" required maxlength="6"
                  class="field telemetry text-center text-xl tracking-[0.3em]"
                  placeholder="000000" autocomplete="one-time-code"
                />
              </div>

              @if (error()) {
                <p class="error-msg">{{ error() }}</p>
              }

              <button type="submit" class="btn-primary w-full" [disabled]="loading()">
                {{ loading() ? 'Verificando…' : 'Verificar' }}
              </button>
              <button type="button" class="btn-ghost w-full" (click)="backToCredentials()">
                Volver
              </button>
            </form>
          }

          <p class="text-text-dim text-sm mt-7 text-center">
            ¿No tienes cuenta?
            <a routerLink="/register" class="text-signal hover:underline">Crear una</a>
          </p>
        </div>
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
        transition: border-color 0.15s;
      }
      .field:focus { outline: none; border-color: var(--g-signal); }
      .field::placeholder { color: #566072; }
      .btn-primary {
        padding: 11px; border-radius: 10px; border: none;
        background: var(--g-signal); color: #04231f; font-weight: 600;
        font-family: inherit; font-size: 14px; cursor: pointer;
        transition: filter 0.15s, transform 0.05s;
      }
      .btn-primary:hover:not(:disabled) { filter: brightness(1.08); }
      .btn-primary:active:not(:disabled) { transform: translateY(1px); }
      .btn-primary:disabled { opacity: 0.6; cursor: default; }
      .btn-ghost {
        padding: 10px; border-radius: 10px; background: transparent;
        border: 1px solid var(--g-line); color: var(--g-text-dim);
        font-family: inherit; font-size: 14px; cursor: pointer;
      }
      .btn-ghost:hover { color: var(--g-text-hi); border-color: var(--g-text-dim); }
      .error-msg {
        color: var(--g-alert); font-size: 13px;
        background: rgba(255, 84, 112, 0.08);
        border: 1px solid rgba(255, 84, 112, 0.2);
        border-radius: 8px; padding: 9px 11px;
      }
      .success-msg {
        color: var(--g-signal); font-size: 13px;
        background: rgba(52, 225, 196, 0.08);
        border: 1px solid rgba(52, 225, 196, 0.2);
        border-radius: 8px; padding: 9px 11px;
      }
      /* Radar decorativo del hero */
      .radar {
        position: absolute; bottom: -120px; right: -120px;
        width: 420px; height: 420px; border-radius: 50%;
        border: 1px solid var(--g-line); opacity: 0.6;
      }
      .radar::before {
        content: ''; position: absolute; inset: 90px;
        border-radius: 50%; border: 1px solid var(--g-line);
      }
      .radar__sweep {
        position: absolute; inset: 0; border-radius: 50%;
        background: conic-gradient(
          from 0deg, rgba(52,225,196,0) 0deg,
          rgba(52,225,196,0) 310deg, rgba(52,225,196,0.25) 360deg
        );
        animation: radar-sweep 4s linear infinite;
      }
      @keyframes radar-sweep {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
    `,
  ],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly justRegistered = signal(
    this.route.snapshot.queryParamMap.get('registered') === '1',
  );

  readonly step = signal<'credentials' | 'mfa'>('credentials');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  email = '';
  password = '';
  mfaCode = '';
  private mfaChallengeToken = '';

  submitCredentials(): void {
    this.error.set(null);
    this.loading.set(true);
    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.kind === 'MFA_REQUIRED') {
          this.mfaChallengeToken = res.mfaChallengeToken;
          this.step.set('mfa');
        } else {
          this.router.navigate(['/devices']);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(this.messageFor(err, 'Correo o contraseña incorrectos.'));
      },
    });
  }

  submitMfa(): void {
    this.error.set(null);
    this.loading.set(true);
    this.auth
      .verifyMfa({ mfaChallengeToken: this.mfaChallengeToken, totpCode: this.mfaCode })
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res.kind === 'FULL_AUTH') {
            this.router.navigate(['/devices']);
          }
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(this.messageFor(err, 'Código inválido. Intenta de nuevo.'));
        },
      });
  }

  backToCredentials(): void {
    this.step.set('credentials');
    this.mfaCode = '';
    this.error.set(null);
  }

  private messageFor(err: HttpErrorResponse, fallback: string): string {
    const apiError = err.error as ApiError | undefined;
    return apiError?.message ?? fallback;
  }
}
