import { z } from "zod";
import { PROPERTY_TYPE_CODES } from "@/lib/property-types/codes";
import { SUBMISSION_STATUSES } from "@/lib/submission-status";

// Admin "Titipan" (PRD FR-18): list query string and action inputs. Invalid query
// values fall back to "no filter".

export const ADMIN_SUBMISSION_PAGE_SIZE = 20;

const firstValue = (v: unknown) => (Array.isArray(v) ? v[0] : v);

export const adminSubmissionListSchema = z.object({
  q: z.preprocess(
    firstValue,
    z
      .string()
      .trim()
      .max(100)
      .optional()
      .catch(undefined)
      .transform((v) => v || undefined),
  ),
  status: z.preprocess(firstValue, z.enum(SUBMISSION_STATUSES).optional().catch(undefined)),
  jenis: z.preprocess(firstValue, z.enum(PROPERTY_TYPE_CODES).optional().catch(undefined)),
  hal: z.preprocess(firstValue, z.coerce.number().int().min(1).max(10_000).catch(1)),
});

export type AdminSubmissionListQuery = z.infer<typeof adminSubmissionListSchema>;

export function parseAdminSubmissionListQuery(
  params: Record<string, string | string[] | undefined>,
): AdminSubmissionListQuery {
  return adminSubmissionListSchema.parse(params);
}

export function adminSubmissionListHref(
  query: AdminSubmissionListQuery,
  overrides: Partial<AdminSubmissionListQuery> = {},
): string {
  const merged = { ...query, ...overrides };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.status) params.set("status", merged.status);
  if (merged.jenis) params.set("jenis", merged.jenis);
  if (merged.hal > 1) params.set("hal", String(merged.hal));
  const qs = params.toString();
  return qs ? `/admin/titipan?${qs}` : "/admin/titipan";
}

export const submissionStatusInputSchema = z.object({
  submissionId: z.uuid(),
  status: z.enum(SUBMISSION_STATUSES),
});

export const submissionRefSchema = z.object({ submissionId: z.uuid() });
