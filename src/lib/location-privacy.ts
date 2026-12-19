// Approximate public location (PRD FR-03): when show_exact_location is off, the public
// page draws a ±500 m circle. Sending the exact coordinates as the circle centre would
// still reveal the house, so the centre is moved by a fixed, listing-specific offset of
// up to MAX_OFFSET_M. The true point always stays inside the circle.

export const APPROX_RADIUS_M = 500;
export const MAX_OFFSET_M = 250;

const METERS_PER_DEG_LAT = 111_320;

/** Small deterministic hash (FNV-1a) so the same listing always gets the same offset. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function approximateLocation(
  seed: string,
  lat: number,
  lng: number,
): { lat: number; lng: number } {
  const h = hash(seed);
  const angle = ((h & 0xffff) / 0x10000) * 2 * Math.PI;
  // At least 40% of the max so the centre never sits right on the house.
  const distance = MAX_OFFSET_M * (0.4 + 0.6 * ((h >>> 16) / 0x10000));
  const dLat = (distance * Math.cos(angle)) / METERS_PER_DEG_LAT;
  const dLng =
    (distance * Math.sin(angle)) / (METERS_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180));
  const round = (n: number) => Math.round(n * 1e5) / 1e5;
  return { lat: round(lat + dLat), lng: round(lng + dLng) };
}

/** Distance in metres between two points (haversine), used by tests. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
