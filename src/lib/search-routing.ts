import { typesForMode, type ListingMode, type PropertyTypeDefinition } from "@/lib/property-types";
import { listingPath } from "@/lib/public-urls";
import { cityFromSlug } from "@/lib/regions/city-slugs";
import { parsePublicSearchQuery, publicSearchHref } from "@/lib/validators/public-search";

// Routing rules of the public listing pages (PRD 10.1, FR-02), shared by the Proxy
// (which answers with a real 404/redirect before rendering starts: with Cache
// Components a page can no longer change the status once it streams) and the page
// itself (second check).

export type Params = Record<string, string | string[] | undefined>;

export type RouteDecision =
  | {
      kind: "ok";
      mode: ListingMode;
      def?: PropertyTypeDefinition;
      city?: { name: string; slug: string };
    }
  | { kind: "not-found" }
  | { kind: "redirect"; location: string };

const MODE_BY_SEGMENT: Record<string, ListingMode> = { dijual: "jual", disewa: "sewa" };

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

export function searchParamsToRecord(sp: URLSearchParams): Params {
  const out: Params = {};
  for (const key of new Set(sp.keys())) {
    const all = sp.getAll(key);
    out[key] = all.length > 1 ? all : all[0];
  }
  return out;
}

/**
 * Decides what /{mode}[/{jenis}[/{kota}[/{slug}]]] should do. The slug of a detail page
 * is checked by that page; here only its type and city segments are validated.
 */
export function decideSearchRoute(
  segments: string[],
  params: Params,
  activeTypes: readonly PropertyTypeDefinition[],
): RouteDecision {
  const [modeSeg, jenis, kota, slug, ...rest] = segments;
  const mode = modeSeg ? MODE_BY_SEGMENT[modeSeg] : undefined;
  if (!mode || rest.length > 0) return { kind: "not-found" };
  const types = typesForMode(activeTypes, mode);
  const findType = (code: string | undefined) =>
    code ? types.find((t) => t.code === code) : undefined;

  const def = findType(jenis);
  if (jenis && !def) return { kind: "not-found" };
  const cityName = kota ? cityFromSlug(kota) : null;
  if (kota && !cityName) return { kind: "not-found" };
  if (slug !== undefined) {
    return {
      kind: "ok",
      mode,
      def,
      city: cityName && kota ? { name: cityName, slug: kota } : undefined,
    };
  }

  // The filter form and the home quick search submit ?jenis=&kota=; move them into the
  // path. "asal" is the city the form was showing: a different city drops the district.
  const formType = first(params.jenis);
  if (typeof formType === "string") {
    const nextDef = findType(formType || undefined);
    const formCity = first(params.kota);
    const citySlug = typeof formCity === "string" && cityFromSlug(formCity) ? formCity : undefined;
    const query = parsePublicSearchQuery(params, nextDef);
    const keepDistrict = citySlug !== undefined && citySlug === first(params.asal);
    const base = nextDef ? listingPath(mode, nextDef.code, citySlug) : listingPath(mode);
    return {
      kind: "redirect",
      location: publicSearchHref(base, query, {
        kota: nextDef ? undefined : citySlug,
        kec: keepDistrict ? query.kec : undefined,
        hal: 1,
      }),
    };
  }

  // A type-less page may filter by city with ?kota= (kept in the query, PRD 10.1 has no
  // /dijual/{kota} path).
  let city = cityName && kota ? { name: cityName, slug: kota } : undefined;
  const queryCity = first(params.kota);
  if (!def && !city && typeof queryCity === "string") {
    const name = cityFromSlug(queryCity);
    if (name) city = { name, slug: queryCity };
  }
  return { kind: "ok", mode, def, city };
}
