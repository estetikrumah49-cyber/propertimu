"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Circle, MapContainer, Marker, TileLayer } from "react-leaflet";
import { APPROX_RADIUS_M } from "@/lib/location-privacy";

// Read-only map on the detail page (PRD FR-03): Leaflet + OpenStreetMap. A pin when the
// exact location may be shown, otherwise a ±500 m circle around a shifted centre.
// Browser-only: load with next/dynamic and ssr: false.

const pinIcon = L.divIcon({
  className: "",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 41 16 41s15-14 15-25.2C31 7.6 24.3 1 16 1z" style="fill:var(--primary)" stroke="white" stroke-width="2"/><circle cx="16" cy="15.5" r="5.5" fill="white"/></svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 41],
});

export default function PublicMap({
  lat,
  lng,
  exact,
}: {
  lat: number;
  lng: number;
  exact: boolean;
}) {
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={exact ? 16 : 15}
      scrollWheelZoom={false}
      className="z-0 h-72 w-full rounded-xl border sm:h-80"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {exact ? (
        <Marker position={[lat, lng]} icon={pinIcon} keyboard={false} />
      ) : (
        <Circle
          center={[lat, lng]}
          radius={APPROX_RADIUS_M}
          pathOptions={{ className: "fill-primary stroke-primary", weight: 1, fillOpacity: 0.15 }}
        />
      )}
    </MapContainer>
  );
}
