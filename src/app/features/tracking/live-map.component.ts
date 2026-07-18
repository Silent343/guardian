import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';

export interface MapPoint {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
  label?: string;
  fresh?: boolean; // true = ubicación en vivo (teal), false = última conocida (ámbar)
}

/**
 * LiveMapComponent — mapa Leaflet que muestra la posición de un dispositivo.
 *
 * Reactivo vía signals: cuando el input `point` cambia (nueva ubicación en
 * vivo o última conocida), el marcador se mueve suave y el mapa recentra.
 * El círculo de precisión refleja la exactitud del GPS.
 *
 * El marcador usa el lenguaje visual de Guardian: teal pulsante para
 * ubicación viva, ámbar para la última conocida (dispositivo offline).
 */
@Component({
  selector: 'g-live-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #map class="map-canvas"></div>`,
  styles: [
    `
      :host { display: block; height: 100%; }
      .map-canvas {
        height: 100%;
        width: 100%;
        border-radius: 14px;
        overflow: hidden;
        border: 1px solid var(--g-line);
      }
    `,
  ],
})
export class LiveMapComponent implements AfterViewInit, OnDestroy {
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');

  readonly point = input<MapPoint | null>(null);
  /** Traza opcional: historial de puntos para dibujar el recorrido. */
  readonly trail = input<MapPoint[]>([]);

  private map?: L.Map;
  private marker?: L.Marker;
  private accuracyCircle?: L.Circle;
  private trailLine?: L.Polyline;
  private ready = false;

  constructor() {
    // Reacciona a cambios del punto en vivo
    effect(() => {
      const p = this.point();
      if (this.ready && p) this.renderPoint(p);
    });
    effect(() => {
      const t = this.trail();
      if (this.ready && t.length > 0) this.renderTrail(t);
    });
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.mapEl().nativeElement, {
      zoomControl: true,
      attributionControl: false,
    }).setView([-12.0464, -77.0428], 13); // Lima por defecto

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(this.map);

    this.ready = true;
    const p = this.point();
    if (p) this.renderPoint(p);
  }

  private renderPoint(p: MapPoint): void {
    if (!this.map) return;
    const latlng: L.LatLngExpression = [p.latitude, p.longitude];
    const color = p.fresh === false ? '#F6B24B' : '#34E1C4';

    if (!this.marker) {
      this.marker = L.marker(latlng, { icon: this.buildIcon(color) }).addTo(this.map);
    } else {
      this.marker.setLatLng(latlng);
      this.marker.setIcon(this.buildIcon(color));
    }

    if (p.label) {
      this.marker.bindTooltip(p.label, { direction: 'top', offset: [0, -14] });
    }

    // Círculo de precisión
    if (p.accuracyMeters && p.accuracyMeters > 0) {
      if (!this.accuracyCircle) {
        this.accuracyCircle = L.circle(latlng, {
          radius: p.accuracyMeters,
          color,
          fillColor: color,
          fillOpacity: 0.08,
          weight: 1,
        }).addTo(this.map);
      } else {
        this.accuracyCircle.setLatLng(latlng);
        this.accuracyCircle.setRadius(p.accuracyMeters);
        this.accuracyCircle.setStyle({ color, fillColor: color });
      }
    }

    this.map.panTo(latlng, { animate: true, duration: 0.5 });
  }

  private renderTrail(points: MapPoint[]): void {
    if (!this.map) return;
    const latlngs = points.map(
      (p) => [p.latitude, p.longitude] as L.LatLngExpression
    );
    if (!this.trailLine) {
      this.trailLine = L.polyline(latlngs, {
        color: '#34E1C4',
        weight: 2,
        opacity: 0.6,
      }).addTo(this.map);
    } else {
      this.trailLine.setLatLngs(latlngs);
    }
    if (latlngs.length > 0) {
      this.map.fitBounds(this.trailLine.getBounds(), { padding: [40, 40] });
    }
  }

  /** Marcador custom con anillo pulsante (coherente con el design system). */
  private buildIcon(color: string): L.DivIcon {
    return L.divIcon({
      className: '',
      html: `
        <div style="position:relative;width:22px;height:22px;">
          <span style="position:absolute;inset:0;border-radius:50%;
            background:${color};opacity:0.25;
            animation:mkpulse 2s ease-in-out infinite;"></span>
          <span style="position:absolute;inset:6px;border-radius:50%;
            background:${color};box-shadow:0 0 10px ${color};"></span>
        </div>
        <style>@keyframes mkpulse{0%{transform:scale(1);opacity:.35}
          70%{transform:scale(2.4);opacity:0}100%{opacity:0}}</style>
      `,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}
