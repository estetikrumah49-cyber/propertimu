import "server-only";
import { getDb } from "@/lib/db";
import { consumeRateLimit, getClientIpHash } from "@/lib/rate-limit";

// Public counters (PRD FR-04, 6): view_count and wa_click_count. One count per visitor
// (hashed IP) per listing per window, so reloads and repeated clicks do not inflate them.
// The counters are internal stats: bumping them does not revalidate any public page.

export type ListingEvent = "view" | "wa-click";

const WINDOW_SECONDS: Record<ListingEvent, number> = { view: 6 * 3600, "wa-click": 3600 };

/** Crawlers and link previews are not visitors. */
const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse/i;

export async function recordListingEvent(
  event: ListingEvent,
  propertyId: string,
  headers: Headers,
): Promise<boolean> {
  if (BOT_UA.test(headers.get("user-agent") ?? "")) return false;
  const key = `track:${event}:${propertyId}:${await getClientIpHash()}`;
  if (!(await consumeRateLimit(key, 1, WINDOW_SECONDS[event])).ok) return false;

  const field = event === "view" ? "viewCount" : "waClickCount";
  const { count } = await getDb().property.updateMany({
    where: {
      id: propertyId,
      deletedAt: null,
      status: { in: ["published", "negotiating", "sold", "rented"] },
    },
    data: { [field]: { increment: 1 } },
  });
  return count > 0;
}
