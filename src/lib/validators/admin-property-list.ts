import { z } from "zod";
import { PROPERTY_TYPE_CODES } from "@/lib/property-types/codes";

// Query string of the admin listing table (PRD FR-12). Invalid values fall back to
// "no filter" instead of erroring, so a hand-edited URL never breaks the page.

export const PROPERTY_STATUSES = [
  "draft",
  "published",
  "negotiating",
  "sold",
  "rented",
  "archived",
] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const ADMIN_PROPERTY_SORTS = [
  "diubah",
  "terbaru",
  "harga-tertinggi",
  "harga-terendah",
  "dilihat",
  "klik-wa",
] as const;
export type AdminPropertySort = (typeof ADMIN_PROPERTY_SORTS)[number];

/** `staff` filter value meaning "no staff assigned". */
export const UNASSIGNED = "kosong";

export const ADMIN_PROPERTY_PAGE_SIZE = 20;

const firstValue = (v: unknown) => (Array.isArray(v) ? v[0] : v);

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(firstValue, z.enum(values).optional().catch(undefined));

export const adminPropertyListSchema = z.object({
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
  status: optionalEnum(PROPERTY_STATUSES),
  jenis: optionalEnum(PROPERTY_TYPE_CODES),
  mode: optionalEnum(["jual", "sewa"] as const),
  staff: z.preprocess(
    firstValue,
    z
      .union([z.uuid(), z.literal(UNASSIGNED)])
      .optional()
      .catch(undefined),
  ),
  urut: z.preprocess(firstValue, z.enum(ADMIN_PROPERTY_SORTS).catch("diubah")),
  hal: z.preprocess(firstValue, z.coerce.number().int().min(1).max(10_000).catch(1)),
});

export type AdminPropertyListQuery = z.infer<typeof adminPropertyListSchema>;

export function parseAdminPropertyListQuery(
  params: Record<string, string | string[] | undefined>,
): AdminPropertyListQuery {
  return adminPropertyListSchema.parse(params);
}

/** Builds the query string for a link, dropping defaults so URLs stay short. */
export function adminPropertyListHref(
  query: AdminPropertyListQuery,
  overrides: Partial<AdminPropertyListQuery> = {},
): string {
  const merged = { ...query, ...overrides };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.status) params.set("status", merged.status);
  if (merged.jenis) params.set("jenis", merged.jenis);
  if (merged.mode) params.set("mode", merged.mode);
  if (merged.staff) params.set("staff", merged.staff);
  if (merged.urut !== "diubah") params.set("urut", merged.urut);
  if (merged.hal > 1) params.set("hal", String(merged.hal));
  const qs = params.toString();
  return qs ? `/admin/properti?${qs}` : "/admin/properti";
}
