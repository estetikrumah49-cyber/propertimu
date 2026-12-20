import "server-only";
import { getDb } from "@/lib/db";
import { propertyPath } from "@/lib/public-urls";
import { consumeRateLimit } from "@/lib/rate-limit";
import { citySlug } from "@/lib/regions/city-slugs";
import { INQUIRY_LIMIT_PER_HOUR, type InquiryInput } from "@/lib/validators/inquiry";
import { hideTestFixtures } from "@/lib/test-fixtures";

// Saves a public inquiry (PRD FR-05). The lead goes to the listing's assigned staff
// member; consent time and the hashed IP are recorded (PRD 9.3), never the raw IP.

export type CreateInquiryResult =
  | { ok: true }
  | { ok: false; reason: "rate-limited"; retryAfterSeconds: number }
  | { ok: false; reason: "unavailable" };

export async function createInquiry(
  input: InquiryInput,
  ipHash: string,
): Promise<CreateInquiryResult> {
  const limit = await consumeRateLimit(`inquiry:${ipHash}`, INQUIRY_LIMIT_PER_HOUR, 3600);
  if (!limit.ok) {
    return { ok: false, reason: "rate-limited", retryAfterSeconds: limit.retryAfterSeconds };
  }

  const db = getDb();
  // Only listings that still accept questions (the form is hidden on sold/rented).
  const property = await db.property.findFirst({
    where: {
      id: input.propertyId,
      deletedAt: null,
      status: { in: ["published", "negotiating"] },
      ...hideTestFixtures(),
    },
    select: { id: true, assignedToId: true, listingMode: true, type: true, city: true, slug: true },
  });
  if (!property) return { ok: false, reason: "unavailable" };

  await db.inquiry.create({
    data: {
      propertyId: property.id,
      name: input.name,
      phone: input.phone,
      email: input.email,
      message: input.message,
      assignedToId: property.assignedToId,
      consentGivenAt: new Date(),
      ipHash,
      // Built on the server from the listing, not taken from the browser.
      sourceUrl: propertyPath({
        listingMode: property.listingMode,
        type: property.type,
        citySlug: citySlug(property.city),
        slug: property.slug,
      }),
    },
  });
  return { ok: true };
}

/** Honeypot hits still use up the rate limit, so a bot cannot probe endlessly. */
export async function countSpamAttempt(ipHash: string): Promise<void> {
  await consumeRateLimit(`inquiry:${ipHash}`, INQUIRY_LIMIT_PER_HOUR, 3600);
}
