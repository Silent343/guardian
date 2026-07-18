import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Router } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { AlertStore } from '@features/alerts/alert.store';

/**
 * ShellComponent — el marco de la app autenticada.
 *
 * Sidebar de navegación (dispositivos, alertas) + topbar con el estado de
 * la cuenta. El contenido de cada feature se renderiza en el router-outlet.
 * La navegación colapsa a una barra inferior en móvil.
 */
@Component({
  selector: 'g-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="flex h-screen bg-ink text-text-hi">
      <!-- Sidebar (desktop) -->
      <aside
        class="hidden md:flex w-60 flex-col border-r border-line bg-surface shrink-0"
      >
        <div class="h-16 flex items-center gap-2.5 px-5 border-b border-line">
          <span class="brand-mark"></span>
          <span class="font-display font-600 text-lg tracking-tight">Guardian</span>
        </div>

        <nav class="flex-1 p-3 space-y-1">
          <a
            routerLink="/devices"
            routerLinkActive="nav--active"
            class="nav-item"
          >
            <span class="nav-icon">▣</span>
            Dispositivos
          </a>
          <a
            routerLink="/alerts"
            routerLinkActive="nav--active"
            class="nav-item"
          >
            <span class="nav-icon">◆</span>
            Alertas
            @if (alertStore.unread() > 0) {
              <span class="badge">{{ alertStore.unread() }}</span>
            }
          </a>
        </nav>

        <div class="p-3 border-t border-line">
          <button (click)="logout()" class="nav-item w-full text-left">
            <span class="nav-icon">⏻</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <!-- Main -->
      <div class="flex-1 flex flex-col min-w-0">
        <header
          class="h-16 flex items-center justify-between px-5 border-b border-line bg-surface/60 backdrop-blur"
        >
          <div class="md:hidden flex items-center gap-2">
            <span class="brand-mark"></span>
            <span class="font-display font-600">Guardian</span>
          </div>
          <div class="hidden md:block g-eyebrow">Consola de control</div>
          <div class="flex items-center gap-3">
            <span class="status-dot"></span>
            <span class="telemetry text-xs text-text-dim">conectado</span>
          </div>
        </header>

        <main class="flex-1 overflow-auto p-5 md:p-7">
          <router-outlet />
        </main>

        <!-- Bottom nav (móvil) -->
        <nav
          class="md:hidden flex border-t border-line bg-surface"
        >
          <a routerLink="/devices" routerLinkActive="tab--active" class="tab">Dispositivos</a>
          <a routerLink="/alerts" routerLinkActive="tab--active" class="tab tab-alerts">
            Alertas
            @if (alertStore.unread() > 0) {
              <span class="badge badge--dot">{{ alertStore.unread() }}</span>
            }
          </a>
          <button (click)="logout()" class="tab">Salir</button>
        </nav>
      </div>
    </div>
  `,
  styles: [
    `
      .brand-mark {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 2px solid var(--g-signal);
        box-shadow: 0 0 10px -1px var(--g-signal);
        position: relative;
      }
      .brand-mark::after {
        content: '';
        position: absolute;
        inset: 4px;
        border-radius: 50%;
        background: var(--g-signal);
      }
      .nav-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        color: var(--g-text-dim);
        font-size: 14px;
        font-weight: 500;
        transition: background 0.15s, color 0.15s;
        cursor: pointer;
        background: transparent;
        border: none;
        font-family: inherit;
      }
      .nav-item:hover { background: var(--g-surface-2); color: var(--g-text-hi); }
      .nav--active {
        background: var(--g-surface-2);
        color: var(--g-signal);
      }
      .nav-icon { font-size: 15px; width: 18px; text-align: center; }
      .badge {
        margin-left: auto; min-width: 20px; height: 20px; padding: 0 6px;
        border-radius: 999px; background: var(--g-alert); color: #fff;
        font-size: 11px; font-weight: 600; display: inline-grid;
        place-items: center; font-family: 'IBM Plex Mono', monospace;
      }
      .tab-alerts { position: relative; }
      .badge--dot {
        position: absolute; top: 6px; left: 50%; margin-left: 12px;
        min-width: 16px; height: 16px; font-size: 10px; padding: 0 4px;
      }
      .status-dot {
        width: 8px; height: 8px; border-radius: 50%;
        background: var(--g-signal);
        box-shadow: 0 0 8px var(--g-signal);
      }
      .tab {
        flex: 1; padding: 12px; text-align: center; font-size: 12px;
        color: var(--g-text-dim); background: transparent; border: none;
        font-family: inherit; cursor: pointer;
      }
      .tab--active { color: var(--g-signal); }
    `,
  ],
})
export class ShellComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly alertStore = inject(AlertStore);

  ngOnInit(): void {
    // Carga el conteo y arranca la escucha en vivo de alertas por WebSocket.
    this.alertStore.init();
  }

  logout(): void {
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => this.router.navigate(['/login']),
    });
  }
}
