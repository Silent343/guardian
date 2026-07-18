import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// SockJS (usado por STOMP) referencia `global`, que no existe en el navegador.
// Lo mapeamos a globalThis antes de arrancar la app.
(globalThis as unknown as { global: typeof globalThis }).global ??= globalThis;

bootstrapApplication(AppComponent, appConfig).catch((err) =>
  console.error(err)
);
