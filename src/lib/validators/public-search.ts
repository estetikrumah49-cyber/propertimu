import { z } from "zod";
import type { PricePeriod } from "@/lib/format";
import { filterFields, type PropertyTypeDefinition } from "@/lib/property-types";
import { CERTIFICATES, type Certificate } from "@/lib/validators/property-form";

// Query string of the public listing pages (PRD FR-02). Path segments carry mode, type
// and city (PRD 10.1); everything else is here. Invalid values are dropped instead of
// erroring, so a hand-edited or outdated link still shows results.

export const PUBLIC_PAGE_SIZE = 12;

export const PUBLIC_SORTS = [
  "terbaru",
  "harga-terendah",
  "harga-tertinggi",
  "luas-terbesar",
] as const;
export type PublicSort = (typeof PUBLIC_SORTS)[number];
export const PUBLIC_SORT_LABELS: Record<PublicSort, string> = {
  terbaru: "Terbaru",
  "harga-terendah": "Harga terendah",
  "harga-tertinggi": "Harga tertinggi",
  "luas-terbesar": "Luas terbesar",
};

export const RENT_PERIODS = ["harian", "bulanan", "tahunan"] as const satisfies PricePeriod[];

/** Value of a boolean attribute filter in the URL ("ac=ya"). */
export const YES = "ya";

/** Query keys that are not attribute filters. Attribute keys must not reuse these. */
export const COMMON_KEYS = [
  "q",
  "kota",
  "kec",
  "hmin",
  "hmax",
  "lt",
  "lb",
  "kt",
  "km",
  "sertifikat",
  "periode",
  "urut",
  "hal",
] as const;

type Params = Record<string, string | string[] | undefined>;

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

const text = (max: number) =>
  z.preprocess(
    first,
    z
      .string()
      .trim()
      .max(max)
      .optional()
      .catch(undefined)
      .transform((v) => v || undefined),
  );

/** Whole number from "1.500.000" or "1500000"; anything else is dropped. */
const wholeNumber = (max: number) =>
  z.preprocess((v) => {
    const s = first(v);
    if (typeof s !== "string" || !s.trim()) return undefined;
    const digits = s.replace(/[.\s]/g, "");
    return /^\d+$/.test(digits) ? Number(digits) : undefined;
  }, z.number().int().min(1).max(max).optional().catch(undefined));

const commonSchema = z.object({
  q: text(80),
  kota: text(60).pipe(
    z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional()
      .catch(undefined),
  ),
  kec: text(80),
  hmin: wholeNumber(1_000_000_000_000_000),
  hmax: wholeNumber(1_000_000_000_000_000),
  lt: wholeNumber(10_000_000),
  lb: wholeNumber(1_000_000),
  kt: wholeNumber(50),
  km: wholeNumber(50),
  sertifikat: z.preprocess(first, z.enum(CERTIFICATES).optional().catch(undefined)),
  periode: z.preprocess(first, z.enum(RENT_PERIODS).optional().catch(undefined)),
  urut: z.preprocess(first, z.enum(PUBLIC_SORTS).catch("terbaru")),
  hal: z.preprocess(first, z.coerce.number().int().min(1).max(1000).catch(1)),
});

export type PublicSearchQuery = z.output<typeof commonSchema> & {
  /** Type-specific filters from the registry: select value or `true` for "ya". */
  attrs: Record<string, string | true>;
};

/** Parses the query string; attribute filters only exist when a type is chosen. */
export function parsePublicSearchQuery(
  params: Params,
  def?: PropertyTypeDefinition,
): PublicSearchQuery {
  const common = commonSchema.parse(params);
  // A reversed range is almost always a typo: swap instead of returning nothing.
  if (common.hmin && common.hmax && common.hmin > common.hmax) {
    [common.hmin, common.hmax] = [common.hmax, common.hmin];
  }
  const attrs: Record<string, string | true> = {};
  if (def) {
    for (const field of filterFields(def)) {
      const raw = first(params[field.key]);
      if (typeof raw !== "string" || !raw) continue;
      if (field.kind === "boolean" && raw === YES) attrs[field.key] = true;
      if (field.kind === "select" && field.options.some((o) => o.value === raw)) {
        attrs[field.key] = raw;
      }
    }
  }
  return { ...common, attrs };
}

/** Number of filters the visitor set (for the "Filter (3)" button). */
export function activeFilterCount(q: PublicSearchQuery): number {
  const keys = [
    "q",
    "kec",
    "hmin",
    "hmax",
    "lt",
    "lb",
    "kt",
    "km",
    "sertifikat",
    "periode",
  ] as const;
  return keys.filter((k) => q[k] !== undefined).length + Object.keys(q.attrs).length;
}

/** Query string for links (sort, pagination), dropping defaults so URLs stay short. */
export function publicSearchHref(
  basePath: string,
  query: PublicSearchQuery,
  overrides: Partial<PublicSearchQuery> = {},
): string {
  const m = { ...query, ...overrides };
  const params = new URLSearchParams();
  if (m.kota) params.set("kota", m.kota);
  if (m.kec) params.set("kec", m.kec);
  if (m.q) params.set("q", m.q);
  for (const key of ["hmin", "hmax", "lt", "lb", "kt", "km"] as const) {
    if (m[key]) params.set(key, String(m[key]));
  }
  if (m.sertifikat) params.set("sertifikat", m.sertifikat);
  if (m.periode) params.set("periode", m.periode);
  for (const [key, value] of Object.entries(m.attrs)) {
    params.set(key, value === true ? YES : value);
  }
  if (m.urut !== "terbaru") params.set("urut", m.urut);
  if (m.hal > 1) params.set("hal", String(m.hal));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export type { Certificate };
