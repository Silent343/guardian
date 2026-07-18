import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth.store';

/**
 * authGuard — protege rutas que requieren sesión activa.
 * Redirige a /login si no hay sesión.
 */
export const authGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (store.isAuthenticated()) return true;
  return router.createUrlTree(['/login']);
};

/**
 * guestGuard — para rutas de login/registro. Si ya hay sesión, redirige
 * al dashboard (no tiene sentido ver el login estando logueado).
 */
export const guestGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (!store.isAuthenticated()) return true;
  return router.createUrlTree(['/devices']);
};
