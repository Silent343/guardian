import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '@env/environment';
import {
  AuthSession,
  LoginRequest,
  LoginResponse,
  MfaChallengeResponse,
  MfaVerifyRequest,
  RegisterRequest,
} from '@core/models/auth.model';
import { AuthStore } from './auth.store';

/**
 * AuthService — orquesta las llamadas de autenticación.
 *
 * El backend distingue login-completo de login-con-MFA por la FORMA de la
 * respuesta, no por un campo 'type': AuthResponse trae 'accessToken',
 * MfaChallengeResponse trae 'mfaChallengeToken'. Este servicio hace esa
 * distinción una sola vez (map) para que el resto de la app trabaje con
 * un discriminated union limpio.
 *
 * withCredentials: true es obligatorio en login/mfa/refresh/logout: es lo
 * que hace que el navegador mande y reciba la cookie HttpOnly del refresh
 * token. Sin esto, el backend nunca ve la cookie y /refresh falla siempre.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly store = inject(AuthStore);
  private readonly base = `${environment.apiUrl}/auth`;

  register(req: RegisterRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/register`, req);
  }

  verifyEmail(token: string): Observable<{ message: string }> {
    return this.http.get<{ message: string }>(`${this.base}/verify-email`, { params: { token } });
  }

  resendVerificationEmail(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base}/resend-verification-email`, { email });
  }

  requestPasswordReset(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base}/password-reset`, { email });
  }

  confirmPasswordReset(token: string, newPassword: string, newPasswordConfirmation: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base}/password-reset/confirm`, {
      token,
      newPassword,
      newPasswordConfirmation,
    });
  }

  login(req: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<AuthSession | MfaChallengeResponse>(`${this.base}/login`, req, {
        withCredentials: true,
      })
      .pipe(
        map((res) => this.toLoginResponse(res)),
        tap((res) => {
          if (res.kind === 'FULL_AUTH') this.store.setSession(res.session);
        })
      );
  }

  /** Segundo paso del login cuando hay MFA. */
  verifyMfa(req: MfaVerifyRequest): Observable<LoginResponse> {
    return this.http
      .post<AuthSession>(`${this.base}/mfa/verify`, req, { withCredentials: true })
      .pipe(
        map((session) => ({ kind: 'FULL_AUTH' as const, session })),
        tap((res) => this.store.setSession(res.session))
      );
  }

  /**
   * Renueva el access token usando la cookie HttpOnly (sin body: el
   * backend lee el refresh token de la cookie, no de lo que mandemos acá).
   */
  refresh(): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${this.base}/refresh`, {}, { withCredentials: true })
      .pipe(tap((session) => this.store.setSession(session)));
  }

  logout(): Observable<void> {
    this.store.clear();
    return this.http.post<void>(`${this.base}/logout`, {}, { withCredentials: true });
  }

  /** Distingue AuthResponse de MfaChallengeResponse por sus campos propios. */
  private toLoginResponse(res: AuthSession | MfaChallengeResponse): LoginResponse {
    if ('accessToken' in res) {
      return { kind: 'FULL_AUTH', session: res };
    }
    return {
      kind: 'MFA_REQUIRED',
      mfaChallengeToken: res.mfaChallengeToken,
      expiresIn: res.expiresIn,
    };
  }
}
