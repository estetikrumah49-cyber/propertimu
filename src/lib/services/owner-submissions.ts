import "server-only";
import { getDb } from "@/lib/db";
import { getEnabledTypeCodes } from "@/lib/services/site-settings";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  SUBMISSION_LIMIT_PER_HOUR,
  type OwnerSubmissionInput,
} from "@/lib/validators/owner-submission";

// Saves a "Titip Properti" submission (PRD FR-06) with consent time and hashed IP
// (PRD 9.3). Shown to the team in the admin on M4.4.

export type CreateSubmissionResult =
  | { ok: true }
  | { ok: false; reason: "rate-limited"; retryAfterSeconds: number }
  | { ok: false; reason: "inactive-type" };

const limitKey = (ipHash: string) => `titip:${ipHash}`;

export async function createOwnerSubmission(
  input: OwnerSubmissionInput,
  ipHash: string,
): Promise<CreateSubmissionResult> {
  if (!(await getEnabledTypeCodes()).includes(input.type))
    return { ok: false, reason: "inactive-type" };
  const limit = await consumeRateLimit(limitKey(ipHash), SUBMISSION_LIMIT_PER_HOUR, 3600);
  if (!limit.ok) {
    return { ok: false, reason: "rate-limited", retryAfterSeconds: limit.retryAfterSeconds };
  }
  await getDb().ownerSubmission.create({
    data: {
      name: input.name,
      phone: input.phone,
      email: input.email,
      type: input.type,
      listingMode: input.listingMode,
      city: input.city,
      addressText: input.addressText,
      expectedPrice: input.expectedPrice,
      description: input.description,
      consentGivenAt: new Date(),
      ipHash,
    },
  });
  return { ok: true };
}

/** Honeypot hits still use up the quota. */
export async function countSubmissionSpam(ipHash: string): Promise<void> {
  await consumeRateLimit(limitKey(ipHash), SUBMISSION_LIMIT_PER_HOUR, 3600);
}
