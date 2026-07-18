import { Injectable, inject, signal } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { AuthStore } from '@core/auth/auth.store';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected';

/**
 * RealtimeService — canal en tiempo real con el backend vía STOMP/WebSocket.
 *
 * El backend publica en topics por usuario:
 *   /topic/user/{userId}/location → ubicaciones en vivo (mapa)
 *   /topic/user/{userId}/alerts   → alertas entrantes
 *   /topic/user/{userId}          → cambios de estado de comandos
 *
 * Este servicio abre UNA conexión STOMP compartida y expone métodos para
 * suscribirse a cada topic como Observable. La conexión se autentica
 * pasando el access token en los headers del CONNECT.
 *
 * Usa SockJS como transporte (fallback para redes que bloquean WebSocket
 * puro), coherente con el endpoint /ws del backend.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly auth = inject(AuthStore);

  private client: Client | null = null;
  readonly connectionState = signal<ConnectionState>('disconnected');

  /** Abre la conexión STOMP si no está ya activa. */
  connect(): void {
    if (this.client?.active) return;

    const token = this.auth.accessToken();
    if (!token) return;

    this.connectionState.set('connecting');

    this.client = new Client({
      // SockJS como factory de WebSocket (fallback incluido)
      webSocketFactory: () => new SockJS(environment.wsUrl) as WebSocket,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => this.connectionState.set('connected'),
      onDisconnect: () => this.connectionState.set('disconnected'),
      onWebSocketClose: () => this.connectionState.set('disconnected'),
      onStompError: (frame) =>
        console.error('STOMP error:', frame.headers['message']),
    });

    this.client.activate();
  }

  disconnect(): void {
    this.client?.deactivate();
    this.client = null;
    this.connectionState.set('disconnected');
  }

  /**
   * Se suscribe a un topic y emite cada mensaje parseado como JSON.
   * Limpia la suscripción STOMP cuando el Observable se cancela.
   */
  private subscribe<T>(destination: string): Observable<T> {
    return new Observable<T>((observer) => {
      let sub: StompSubscription | undefined;

      const doSubscribe = () => {
        sub = this.client?.subscribe(destination, (msg: IMessage) => {
          try {
            observer.next(JSON.parse(msg.body) as T);
          } catch {
            /* mensaje no-JSON: ignorar */
          }
        });
      };

      if (this.client?.connected) {
        doSubscribe();
      } else {
        // Esperar a que conecte antes de suscribir
        const original = this.client?.onConnect;
        if (this.client) {
          this.client.onConnect = (frame) => {
            original?.call(this.client, frame);
            doSubscribe();
          };
        }
      }

      return () => sub?.unsubscribe();
    });
  }

  /** Stream de ubicaciones en vivo del usuario actual. */
  locations<T>(): Observable<T> {
    const userId = this.auth.userId();
    return this.subscribe<T>(`/topic/user/${userId}/location`);
  }

  /** Stream de alertas entrantes. */
  alerts<T>(): Observable<T> {
    const userId = this.auth.userId();
    return this.subscribe<T>(`/topic/user/${userId}/alerts`);
  }

  /** Stream de cambios de estado de comandos. */
  commandUpdates<T>(): Observable<T> {
    const userId = this.auth.userId();
    return this.subscribe<T>(`/topic/user/${userId}`);
  }
}
