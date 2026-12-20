import "server-only";
import { getDb } from "@/lib/db";
import { hideTestFixtures } from "@/lib/test-fixtures";

// Minimal lookup for the Proxy (PRD 10.1): find a public listing by short_id so the
// detail URL can answer 404 or 301 to the canonical path before the page renders.
// Selects only routing fields.

export type ListingRouteInfo = {
  slug: string;
  listingMode: "jual" | "sewa";
  type: string;
  city: string;
};

export async function findPublicListingRoute(shortId: string): Promise<ListingRouteInfo | null> {
  return getDb().property.findFirst({
    where: {
      shortId,
      deletedAt: null,
      status: { in: ["published", "negotiating", "sold", "rented"] },
      ...hideTestFixtures(),
    },
    select: { slug: true, listingMode: true, type: true, city: true },
  });
}
