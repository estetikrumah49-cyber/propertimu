import "server-only";
import { revalidateTag } from "next/cache";
import { LISTINGS_TAG, listingTag } from "@/lib/cache-tags";

/**
 * Expires the public cache of a listing after an admin change. `expire: 0` so the next
 * visitor never sees stale data: a listing that was archived, deleted or sold must not
 * keep showing as available. Call from Server Actions and Route Handlers only.
 */
export function revalidatePublicListing(propertyId: string): void {
  revalidateTag(LISTINGS_TAG, { expire: 0 });
  revalidateTag(listingTag(propertyId), { expire: 0 });
}
