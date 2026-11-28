import { useEffect, useRef } from "react";

import "mapbox-gl/dist/mapbox-gl.css";

import type { MapViewProps } from "./types";

const WORLD_CENTER: [number, number] = [0, 20];

/** Mapbox implementation behind `MapView`'s provider abstraction. Loads
 * `mapbox-gl` dynamically inside an effect (never at module scope) since
 * it touches `window`/`document` on import and this app renders with
 * SSR. Rebuilds the whole map whenever `markers` changes — simple and
 * correct for the list sizes this app has (dozens, not thousands); swap
 * for incremental marker diffing if that stops being true. */
export function MapboxMapView({
  markers,
  className,
  onMarkerSelect,
  accessToken,
}: MapViewProps & { accessToken: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let map: import("mapbox-gl").Map | undefined;
    const markerInstances: import("mapbox-gl").Marker[] = [];

    void import("mapbox-gl").then((mod) => {
      if (cancelled || !containerRef.current) return;
      const mapboxgl = mod.default;
      mapboxgl.accessToken = accessToken;

      map = new mapboxgl.Map({
        container: containerRef.current,
        style: "mapbox://styles/mapbox/streets-v12",
        center: markers[0] ? [markers[0].longitude, markers[0].latitude] : WORLD_CENTER,
        zoom: markers.length > 0 ? 11 : 1.5,
      });
      map.addControl(new mapboxgl.NavigationControl(), "top-right");

      for (const marker of markers) {
        const content = document.createElement("div");
        content.className = "text-sm";
        const title = document.createElement("p");
        title.className = "font-medium";
        title.textContent = marker.label;
        content.appendChild(title);
        if (marker.href) {
          const link = document.createElement("a");
          link.href = marker.href;
          link.textContent = "View";
          link.className = "text-primary underline";
          link.addEventListener("click", () => onMarkerSelect?.(marker.id));
          content.appendChild(link);
        }

        const popup = new mapboxgl.Popup({ offset: 24 }).setDOMContent(content);
        const instance = new mapboxgl.Marker()
          .setLngLat([marker.longitude, marker.latitude])
          .setPopup(popup)
          .addTo(map);
        markerInstances.push(instance);
      }

      if (markers.length > 1) {
        const bounds = new mapboxgl.LngLatBounds();
        for (const marker of markers) bounds.extend([marker.longitude, marker.latitude]);
        map.fitBounds(bounds, { padding: 48, maxZoom: 14 });
      }
    });

    return () => {
      cancelled = true;
      markerInstances.forEach((m) => m.remove());
      map?.remove();
    };
  }, [markers, accessToken, onMarkerSelect]);

  return (
    <div
      ref={containerRef}
      className={className}
      role="application"
      aria-label="Map of saved places"
    />
  );
}
