import { z } from "zod";
import { logServerError } from "@/lib/log";
import { recordListingEvent, type ListingEvent } from "@/lib/services/listing-stats";

// Shared handler for the tracking endpoints. Always answers 204 (even on bad input or
// a DB error) so the endpoint reveals nothing and never disturbs the visitor.

const bodySchema = z.object({ id: z.uuid() });

function parseBody(raw: string): string | null {
  if (raw.length > 200) return null;
  try {
    const parsed = bodySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.id : null;
  } catch {
    return null;
  }
}

export function trackHandler(event: ListingEvent) {
  return async function POST(request: Request): Promise<Response> {
    try {
      const id = parseBody(await request.text());
      if (id) await recordListingEvent(event, id, request.headers);
    } catch (error) {
      logServerError(`track ${event} failed`, error);
    }
    return new Response(null, { status: 204 });
  };
}
