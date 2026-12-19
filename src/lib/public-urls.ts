import type { ListingMode } from "@/lib/property-types";

// Public URL patterns (PRD 10.1). Pure; city slugs come from citySlug() in lib/regions.

export const MODE_SEGMENTS = { jual: "dijual", sewa: "disewa" } as const satisfies Record<
  ListingMode,
  string
>;

export type ModeSegment = (typeof MODE_SEGMENTS)[ListingMode];

/** "/dijual", "/dijual/rumah" or "/dijual/rumah/depok". */
export function listingPath(mode: ListingMode, type?: string, citySlug?: string): string {
  const parts = [MODE_SEGMENTS[mode], type, type ? citySlug : undefined].filter(Boolean);
  return `/${parts.join("/")}`;
}

/** Detail page: /dijual/rumah/depok/rumah-2-lantai-a1b2c3d4 */
export function propertyPath(p: {
  listingMode: ListingMode;
  type: string;
  citySlug: string;
  slug: string;
}): string {
  return `${listingPath(p.listingMode, p.type, p.citySlug)}/${p.slug}`;
}
