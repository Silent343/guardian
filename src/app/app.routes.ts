import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '@core/auth/auth.guard';

/**
 * Rutas de Guardian.
 *
 * Las rutas autenticadas cuelgan del ShellComponent (layout con sidebar +
 * topbar). Cada feature se carga lazy para mantener el bundle inicial chico.
 */
export const routes: Routes = [
  // ── Públicas (auth) ─────────────────────────────────────────────────
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('@features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('@features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('@features/auth/verify-email.component').then((m) => m.VerifyEmailComponent),
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('@features/auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('@features/auth/reset-password.component').then((m) => m.ResetPasswordComponent),
  },

  // ── Autenticadas (shell) ────────────────────────────────────────────
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@shared/layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', redirectTo: 'devices', pathMatch: 'full' },
      {
        path: 'devices',
        loadComponent: () =>
          import('@features/devices/device-list.component').then(
            (m) => m.DeviceListComponent
          ),
      },
      {
        path: 'devices/:deviceId',
        loadComponent: () =>
          import('@features/devices/device-detail.component').then(
            (m) => m.DeviceDetailComponent
          ),
      },
      {
        path: 'alerts',
        loadComponent: () =>
          import('@features/alerts/alert-list.component').then(
            (m) => m.AlertListComponent
          ),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
