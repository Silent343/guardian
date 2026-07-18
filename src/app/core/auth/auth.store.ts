import { Injectable, computed, signal } from '@angular/core';
import { AuthSession } from '@core/models/auth.model';

const STORAGE_KEY = 'guardian.auth';

/**
 * AuthStore — estado de autenticación con signals.
 *
 * Solo guarda el ACCESS TOKEN (+ metadatos de sesión). El refresh token
 * NUNCA pasa por aquí: el backend lo maneja en una cookie HttpOnly +
 * Secure + SameSite=Strict que JavaScript no puede leer ni escribir — así
 * está diseñado a propósito, para que un XSS no pueda robarlo. El
 * navegador la envía solo automáticamente en POST /auth/refresh.
 *
 * Persistir el access token en localStorage es seguro: expira en 15 min,
 * y si expiró, el interceptor lo renueva solo con la cookie.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly _session = signal<AuthSession | null>(this.load());

  readonly accessToken = computed(() => this._session()?.accessToken ?? null);
  readonly userId = computed(() => this._session()?.userId ?? null);
  readonly email = computed(() => this._session()?.email ?? null);
  readonly isAuthenticated = computed(() => this._session() !== null);

  /** Guarda la sesión tras un login/refresh exitoso. */
  setSession(session: AuthSession): void {
    this._session.set(session);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }

  /** Actualiza solo el access token (tras un refresh silencioso). */
  updateAccessToken(accessToken: string, expiresIn: number): void {
    const current = this._session();
    if (!current) return;
    const updated: AuthSession = { ...current, accessToken, expiresIn };
    this._session.set(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  /** Cierra la sesión localmente. La cookie la limpia el backend en /logout. */
  clear(): void {
    this._session.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  private load(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  }
}
