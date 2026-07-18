import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { ApiError } from '@core/models/api-error.model';

@Component({
  selector: 'g-verify-email',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <main class="min-h-screen flex items-center justify-center p-6 bg-ink">
      <section class="g-panel w-full max-w-sm p-6 text-center">
        <h1 class="font-display font-600 text-2xl">Verificación de correo</h1>
        @if (loading()) {
          <p class="text-text-dim mt-3">Verificando tu enlace…</p>
        } @else {
          <p class="text-text-dim mt-3">{{ message() }}</p>
          <a routerLink="/login" class="block text-signal mt-6 hover:underline">Ir a ingresar</a>
        }
      </section>
    </main>
  `,
})
export class VerifyEmailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  readonly loading = signal(true);
  readonly message = signal('');

  constructor() {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.loading.set(false);
      this.message.set('El enlace de verificación no es válido. Solicita uno nuevo desde el ingreso.');
      return;
    }
    this.auth.verifyEmail(token).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.message.set(response.message);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.message.set((err.error as ApiError | undefined)?.message
          ?? 'No pudimos verificar el enlace. Solicita uno nuevo.');
      },
    });
  }
}
