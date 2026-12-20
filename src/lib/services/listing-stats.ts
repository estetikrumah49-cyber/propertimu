import "server-only";
import { getDb } from "@/lib/db";
import { consumeRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { hideTestFixtures } from "@/lib/test-fixtures";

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
      ...hideTestFixtures(),
    },
    data: { [field]: { increment: 1 } },
  });
  if (count === 0) return false;

  // Per-day totals for the dashboard (PRD FR-22); the day is the calendar day in WIB.
  const views = event === "view" ? 1 : 0;
  const waClicks = event === "wa-click" ? 1 : 0;
  await getDb().$executeRaw`
    INSERT INTO listing_daily_stats (property_id, day, views, wa_clicks)
    VALUES (${propertyId}::uuid, (now() AT TIME ZONE 'Asia/Jakarta')::date, ${views}, ${waClicks})
    ON CONFLICT (property_id, day) DO UPDATE SET
      views = listing_daily_stats.views + EXCLUDED.views,
      wa_clicks = listing_daily_stats.wa_clicks + EXCLUDED.wa_clicks`;
  return true;
}
