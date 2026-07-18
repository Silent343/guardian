import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  BehaviorSubject,
  Observable,
  catchError,
  filter,
  switchMap,
  take,
  throwError,
} from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { AuthStore } from './auth.store';
import { AuthSession } from '@core/models/auth.model';

// Estado compartido para coordinar refresh concurrentes: si varias
// requests fallan con 401 a la vez, solo una dispara el refresh y las
// demás esperan al nuevo token.
let isRefreshing = false;
const refreshedToken$ = new BehaviorSubject<string | null>(null);

/**
 * authInterceptor — adjunta el Bearer token a cada request al API y,
 * ante un 401, renueva la sesión vía POST /auth/refresh (que usa la
 * cookie HttpOnly del refresh token, no algo que este interceptor maneje)
 * y reintenta la request original.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  const http = inject(HttpClient);

  // No tocar requests que no van a nuestro API (ej: tiles del mapa, fuentes)
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  // No adjuntar Bearer a los endpoints públicos de auth. /refresh y
  // /logout sí necesitan withCredentials para mandar la cookie, aunque
  // no lleven Bearer.
  const isAuthEndpoint = req.url.includes('/auth/login')
    || req.url.includes('/auth/register')
    || req.url.includes('/auth/refresh')
    || req.url.includes('/auth/mfa/verify');

  const token = store.accessToken();
  const authReq = token && !isAuthEndpoint ? withToken(req, token) : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isAuthEndpoint && token) {
        return handle401(req, next, store, router, http);
      }
      return throwError(() => error);
    })
  );
};

function withToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function handle401(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  store: AuthStore,
  router: Router,
  http: HttpClient
): Observable<HttpEvent<unknown>> {
  if (isRefreshing) {
    // Ya hay un refresh en curso: esperar al nuevo token y reintentar.
    return refreshedToken$.pipe(
      filter((t): t is string => t !== null),
      take(1),
      switchMap((newToken) => next(withToken(req, newToken)))
    );
  }

  isRefreshing = true;
  refreshedToken$.next(null);

  // Sin body: el backend lee el refresh token de la cookie HttpOnly.
  // withCredentials es lo que hace que esa cookie viaje en la request.
  return http
    .post<AuthSession>(`${environment.apiUrl}/auth/refresh`, {}, { withCredentials: true })
    .pipe(
      switchMap((session) => {
        store.setSession(session);
        isRefreshing = false;
        refreshedToken$.next(session.accessToken);
        return next(withToken(req, session.accessToken));
      }),
      catchError((err) => {
        isRefreshing = false;
        return forceLogout(store, router, err);
      })
    );
}

function forceLogout(
  store: AuthStore,
  router: Router,
  err?: unknown
): Observable<never> {
  store.clear();
  void router.navigate(['/login']);
  return throwError(() => err ?? new Error('Session expired'));
}
