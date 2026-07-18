# Guardian Web — Dashboard Angular 21

Consola de control del sistema anti-robo Guardian. Localiza, bloquea y
protege tus dispositivos Android en tiempo real desde el navegador.

## Stack

- **Angular 21** — standalone components, signals, zoneless change detection
- **Angular Material (M3)** + **TailwindCSS** — tema oscuro custom
- **Leaflet** — mapa de ubicación en tiempo real
- **STOMP + SockJS** — stream en vivo por WebSocket
- **RxJS** — HTTP y streams
- Estructura **DDD / Clean Architecture**: core (auth, models, realtime),
  shared (ui, layout), features (auth, devices, commands, tracking, alerts)

## Diseño

Dirección "consola de telemetría": oscura, con el **anillo de presencia**
(radar) como elemento firma. Space Grotesk (display) + IBM Plex Sans (cuerpo)
+ IBM Plex Mono (telemetría). Teal-señal sobre tinta, ámbar/rojo para alertas.

## Correr

```bash
npm install
npm start          # http://localhost:4200
```

Requiere el backend Guardian en http://localhost:8080
(configurable en src/environments/environment.ts).

## Implementado

- Auth completo (login con MFA de 2 pasos, registro)
- Shell con navegación (sidebar desktop + bottom nav móvil)
- Lista de dispositivos con anillo de presencia
- Detalle de dispositivo con pestañas Acciones / Ubicación
  - Acciones rápidas: localizar, bloquear, alarma, foto, estado
  - **Mapa Leaflet en tiempo real** con marcador reactivo
  - **Última ubicación conocida** (escenario teléfono apagado): muestra
    dónde se vio por última vez y "visto hace X" cuando está offline
  - Seguimiento en vivo vía WebSocket: el marcador se mueve en el mapa
- Bandeja de alertas con severidades
- **Galería de medios** por dispositivo (pestaña Capturas): fotos en
  grilla con lightbox + descarga, audios con reproductor inline, indicador
  de expiración (retención 30 días)
- **Badge de alertas sin leer** en el shell, con conteo en vivo por
  WebSocket (AlertStore singleton: carga inicial por HTTP, incrementa con
  alertas entrantes, decrementa al marcar leída)

## Tiempo real

RealtimeService abre una conexión STOMP/SockJS al backend y expone los
topics como Observables:
- /topic/user/{userId}/location → ubicaciones en vivo
- /topic/user/{userId}/alerts   → alertas entrantes
- /topic/user/{userId}          → estados de comandos

El userId se deriva del claim 'sub' del JWT. La conexión se autentica con
el access token en los headers del CONNECT.

## El escenario "teléfono apagado"

El panel de ubicación arranca cargando la última ubicación conocida (via
GET /tracking/last-known), que está disponible aunque el dispositivo esté
apagado. Se muestra en ámbar con "visto hace X". Si el usuario activa el
seguimiento y el dispositivo reconecta, el marcador pasa a teal y se mueve
en vivo.

## Pendiente

- Flujo MFA para WIPE + pantalla de configuración de MFA
- Historial de comandos y de ubicaciones (con traza en el mapa; el
  LiveMapComponent ya soporta el input `trail`, falta cablearlo)

## Deploy

Vercel (frontend) + backend en Railway. Ajusta environment.production.ts.

## Fix importante (16 jul): flujo de auth reescrito

Se encontró y corrigió un desajuste real entre frontend y backend en TODO
el flujo de autenticación (no solo registro):

- **Registro**: faltaba el campo `passwordConfirmation` (el backend lo
  exige con @NotBlank) — el registro fallaba siempre con 400.
- **MFA**: el frontend llamaba a `/auth/mfa-verify` con `{mfaToken, code}`;
  la ruta real es `/auth/mfa/verify` con `{mfaChallengeToken, totpCode}`.
- **Refresh token**: el backend NUNCA lo manda en el JSON — vive en una
  cookie HttpOnly + Secure + SameSite=Strict (más seguro que localStorage,
  mitiga robo por XSS). El frontend intentaba leerlo del body y
  gestionarlo en localStorage; ahora AuthStore solo guarda el access
  token, y AuthService/interceptor usan `withCredentials: true` en
  login/mfa/refresh/logout para que la cookie viaje sola.
- **Discriminación login vs MFA**: el backend no manda un campo `type`;
  se infiere por la forma de la respuesta (`accessToken` presente vs
  `mfaChallengeToken` presente), resuelto en AuthService.

Validado con un barrido sistemático de TODAS las rutas y DTOs reales del
backend contra cada llamada HTTP del frontend (devices, commands,
tracking, alerts, media) — el resto de los contratos coincide.
