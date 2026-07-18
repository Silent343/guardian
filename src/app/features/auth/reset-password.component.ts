import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '@core/auth/auth.service';
import { ApiError } from '@core/models/api-error.model';

@Component({
  selector: 'g-reset-password',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="min-h-screen flex items-center justify-center p-6 bg-ink">
      <section class="g-panel w-full max-w-sm p-6">
        <h1 class="font-display font-600 text-2xl">Nueva contraseña</h1>
        @if (!done()) {
          <form class="mt-6 space-y-4" (ngSubmit)="submit()">
            <input class="field" name="password" type="password" [(ngModel)]="password" required autocomplete="new-password" placeholder="Nueva contraseña" />
            <input class="field" name="confirmation" type="password" [(ngModel)]="confirmation" required autocomplete="new-password" placeholder="Confirma la contraseña" />
            @if (error()) { <p class="error-msg">{{ error() }}</p> }
            <button class="btn-primary w-full" [disabled]="loading()">{{ loading() ? 'Guardando…' : 'Actualizar contraseña' }}</button>
          </form>
        } @else { <p class="text-text-dim mt-3">{{ message() }}</p> }
        <a routerLink="/login" class="block text-center text-sm text-signal mt-6 hover:underline">Ir a ingresar</a>
      </section>
    </main>
  `,
  styles: [`.field { width:100%; padding:11px 13px; border-radius:10px; background:var(--g-surface); border:1px solid var(--g-line); color:var(--g-text-hi); } .btn-primary { padding:11px; border:0; border-radius:10px; background:var(--g-signal); color:#04231f; font:inherit; font-weight:600; } .btn-primary:disabled { opacity:.6; } .error-msg { color:var(--g-alert); font-size:13px; }`],
})
export class ResetPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  readonly loading = signal(false);
  readonly done = signal(false);
  readonly message = signal('');
  readonly error = signal<string | null>(null);
  password = '';
  confirmation = '';

  submit(): void {
    if (this.password !== this.confirmation) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.error.set('El enlace de recuperación no es válido.');
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    this.auth.confirmPasswordReset(token, this.password, this.confirmation).subscribe({
      next: (response) => { this.loading.set(false); this.done.set(true); this.message.set(response.message); },
      error: (err: HttpErrorResponse) => { this.loading.set(false); this.error.set((err.error as ApiError | undefined)?.message ?? 'No pudimos actualizar la contraseña.'); },
    });
  }
}
