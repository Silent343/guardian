import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';

@Component({
  selector: 'g-forgot-password',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="min-h-screen flex items-center justify-center p-6 bg-ink">
      <section class="g-panel w-full max-w-sm p-6">
        <h1 class="font-display font-600 text-2xl">Restablecer contraseña</h1>
        @if (!done()) {
          <p class="text-text-dim text-sm mt-2">Te enviaremos un enlace si existe una cuenta asociada.</p>
          <form class="mt-6 space-y-4" (ngSubmit)="submit()">
            <input class="field" name="email" type="email" [(ngModel)]="email" required autocomplete="email" placeholder="tu@correo.com" />
            <button class="btn-primary w-full" [disabled]="loading()">{{ loading() ? 'Enviando…' : 'Enviar enlace' }}</button>
          </form>
        } @else {
          <p class="text-text-dim mt-3">{{ message() }}</p>
        }
        <a routerLink="/login" class="block text-center text-sm text-signal mt-6 hover:underline">Volver a ingresar</a>
      </section>
    </main>
  `,
  styles: [`.field { width:100%; padding:11px 13px; border-radius:10px; background:var(--g-surface); border:1px solid var(--g-line); color:var(--g-text-hi); } .btn-primary { padding:11px; border:0; border-radius:10px; background:var(--g-signal); color:#04231f; font:inherit; font-weight:600; } .btn-primary:disabled { opacity:.6; }`],
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthService);
  readonly loading = signal(false);
  readonly done = signal(false);
  readonly message = signal('');
  email = '';

  submit(): void {
    this.loading.set(true);
    this.auth.requestPasswordReset(this.email).subscribe({
      next: (response) => { this.loading.set(false); this.done.set(true); this.message.set(response.message); },
      error: () => { this.loading.set(false); this.done.set(true); this.message.set('Si existe una cuenta asociada, recibirás un enlace de recuperación.'); },
    });
  }
}
