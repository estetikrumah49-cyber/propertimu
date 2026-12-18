"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

// Leaflet map for the listing form's location tab (PRD FR-13). Browser-only: load it with
// next/dynamic and ssr: false. Click the map to drop the pin, then drag it to adjust.

export type MapView = { lat: number; lng: number; zoom: number };

type Props = {
  /** The pin; null when no coordinates have been set yet. */
  pin: { lat: number; lng: number } | null;
  /** Where to look when there is no pin (the chosen city, else all of Indonesia). */
  fallback: MapView;
  /** When false the public page shows a ±500 m circle instead of the pin (FR-03). */
  showExact: boolean;
  onPick: (lat: number, lng: number) => void;
};

/** Radius of the "approximate area" circle on public pages (FR-03). */
export const APPROX_RADIUS_M = 500;
const PIN_ZOOM = 16;

// A plain SVG pin: Leaflet's default icon images do not resolve through the bundler.
const pinIcon = L.divIcon({
  className: "",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 41 16 41s15-14 15-25.2C31 7.6 24.3 1 16 1z" style="fill:var(--primary)" stroke="white" stroke-width="2"/><circle cx="16" cy="15.5" r="5.5" fill="white"/></svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 41],
});

export default function LocationMap({ pin, fallback, showExact, onPick }: Props) {
  const initial = pin ? { ...pin, zoom: PIN_ZOOM } : fallback;
  return (
    <MapContainer
      center={[initial.lat, initial.lng]}
      zoom={initial.zoom}
      scrollWheelZoom={false}
      className="z-0 h-72 w-full rounded-lg border sm:h-96"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <ClickToPick onPick={onPick} />
      <TrackSize />
      <FollowView pin={pin} fallback={fallback} />
      {pin && (
        <>
          {!showExact && (
            <Circle
              center={[pin.lat, pin.lng]}
              radius={APPROX_RADIUS_M}
              // CSS classes beat the SVG attributes Leaflet sets, so theme colours apply.
              pathOptions={{
                className: "fill-primary stroke-primary",
                weight: 1,
                fillOpacity: 0.12,
              }}
            />
          )}
          <DraggablePin pin={pin} onPick={onPick} />
        </>
      )}
    </MapContainer>
  );
}

function ClickToPick({ onPick }: { onPick: Props["onPick"] }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function DraggablePin({
  pin,
  onPick,
}: {
  pin: { lat: number; lng: number };
  onPick: Props["onPick"];
}) {
  const handlers = useMemo(
    () => ({
      dragend: (e: L.LeafletEvent) => {
        const { lat, lng } = (e.target as L.Marker).getLatLng();
        onPick(lat, lng);
      },
    }),
    [onPick],
  );
  return (
    <Marker
      position={[pin.lat, pin.lng]}
      icon={pinIcon}
      draggable
      autoPan
      keyboard
      title="Geser untuk memindahkan lokasi"
      eventHandlers={handlers}
    />
  );
}

/** The form keeps hidden tabs mounted; redraw once the map becomes visible or resizes. */
function TrackSize() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

/** Keeps the view on the pin when it moves (e.g. typed coordinates) or on the new city. */
function FollowView({ pin, fallback }: Pick<Props, "pin" | "fallback">) {
  const map = useMap();
  const pinKey = pin ? `${pin.lat},${pin.lng}` : null;
  const fallbackKey = `${fallback.lat},${fallback.lng},${fallback.zoom}`;

  useEffect(() => {
    if (!pin) return;
    if (!map.getBounds().pad(-0.1).contains([pin.lat, pin.lng])) {
      map.setView([pin.lat, pin.lng], Math.max(map.getZoom(), PIN_ZOOM - 2));
    }
    // Only re-run when the pin actually moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pinKey]);

  useEffect(() => {
    if (pin) return;
    map.setView([fallback.lat, fallback.lng], fallback.zoom);
    // Only re-run when the chosen region changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fallbackKey]);

  return null;
}
