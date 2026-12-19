import { slugify } from "@/lib/slug";
import data from "./data.json";

// No "server-only" guard: the Proxy uses these to validate public URLs (it is not a React
// Server Component). Only import from server code; data.json must not reach the browser.

type RegionData = { provinces: { cities: { name: string }[] }[] };
const provinces = (data as RegionData).provinces;

// City slugs for public URLs (PRD 10.1: /dijual/{jenis}/{kota}).
// "Kota Depok" -> "depok"; "Kabupaten Sleman" -> "sleman"; but "Kabupaten Bogor" ->
// "kabupaten-bogor" because "Kota Bogor" already owns "bogor"; "Jakarta Selatan" ->
// "jakarta-selatan". Unique across the official list (checked in tests), so no extra
// database column is needed: the slug is derived from the stored city name.

let slugMaps: { bySlug: Map<string, string>; byName: Map<string, string> } | undefined;

function buildSlugMaps() {
  const names = provinces.flatMap((p) => p.cities.map((c) => c.name));
  const kotaBases = new Set(
    names.filter((n) => n.startsWith("Kota ")).map((n) => n.slice("Kota ".length)),
  );
  const bySlug = new Map<string, string>();
  const byName = new Map<string, string>();
  for (const name of names) {
    let base = name;
    if (name.startsWith("Kota ")) base = name.slice("Kota ".length);
    else if (name.startsWith("Kabupaten ") && !kotaBases.has(name.slice("Kabupaten ".length))) {
      base = name.slice("Kabupaten ".length);
    }
    const slug = slugify(base);
    if (bySlug.has(slug)) throw new Error(`Duplicate city slug "${slug}"`);
    bySlug.set(slug, name);
    byName.set(name, slug);
  }
  return { bySlug, byName };
}

/** URL slug of a stored city name; unknown (legacy) names fall back to a plain slug. */
export function citySlug(cityName: string): string {
  slugMaps ??= buildSlugMaps();
  return slugMaps.byName.get(cityName) ?? slugify(cityName);
}

/** Stored city name for a URL slug, or null when no official city has that slug. */
export function cityFromSlug(slug: string): string | null {
  slugMaps ??= buildSlugMaps();
  return slugMaps.bySlug.get(slug) ?? null;
}

/** Short display name: "Kota Depok" -> "Depok", "Kabupaten Bogor" stays as is. */
export function cityDisplayName(cityName: string): string {
  return cityName.startsWith("Kota ") ? cityName.slice("Kota ".length) : cityName;
}
