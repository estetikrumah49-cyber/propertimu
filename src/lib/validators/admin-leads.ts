import { z } from "zod";
import { LEAD_STATUSES } from "@/lib/lead-status";

// Admin leads (PRD FR-17): list query string, plus the inputs of the lead actions.
// Invalid query values fall back to "no filter", like the listing table.

export const ADMIN_LEAD_PAGE_SIZE = 20;
/** `staff` filter / assignment value meaning "nobody". */
export const UNASSIGNED = "kosong";

const firstValue = (v: unknown) => (Array.isArray(v) ? v[0] : v);

export const adminLeadListSchema = z.object({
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
  status: z.preprocess(firstValue, z.enum(LEAD_STATUSES).optional().catch(undefined)),
  properti: z.preprocess(firstValue, z.uuid().optional().catch(undefined)),
  staff: z.preprocess(
    firstValue,
    z
      .union([z.uuid(), z.literal(UNASSIGNED)])
      .optional()
      .catch(undefined),
  ),
  hal: z.preprocess(firstValue, z.coerce.number().int().min(1).max(10_000).catch(1)),
});

export type AdminLeadListQuery = z.infer<typeof adminLeadListSchema>;

export function parseAdminLeadListQuery(
  params: Record<string, string | string[] | undefined>,
): AdminLeadListQuery {
  return adminLeadListSchema.parse(params);
}

export function adminLeadListHref(
  query: AdminLeadListQuery,
  overrides: Partial<AdminLeadListQuery> = {},
): string {
  const merged = { ...query, ...overrides };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.status) params.set("status", merged.status);
  if (merged.properti) params.set("properti", merged.properti);
  if (merged.staff) params.set("staff", merged.staff);
  if (merged.hal > 1) params.set("hal", String(merged.hal));
  const qs = params.toString();
  return qs ? `/admin/leads?${qs}` : "/admin/leads";
}

export const leadStatusInputSchema = z.object({
  leadId: z.uuid(),
  status: z.enum(LEAD_STATUSES),
});

export const leadNoteInputSchema = z.object({
  leadId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Catatan tidak boleh kosong.")
    .max(2000, "Catatan maksimal 2000 karakter."),
});

export const leadAssignInputSchema = z.object({
  leadId: z.uuid(),
  /** Profile id, or UNASSIGNED to release the lead. */
  assignee: z.union([z.uuid(), z.literal(UNASSIGNED)]),
});
