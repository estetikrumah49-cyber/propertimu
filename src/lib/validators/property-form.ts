import { z } from "zod";
import type { PricePeriod } from "@/lib/format";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { PROPERTY_TYPE_CODES, type PropertyTypeCode } from "@/lib/property-types/codes";
import type { AttributeField, ListingMode, PropertyTypeDefinition } from "@/lib/property-types";

// Listing form, tabs "Info Dasar" + "Spesifikasi" (PRD FR-13). The same schema runs in the
// browser (react-hook-form) and again in the server action; the server never trusts the
// client's result. Form values are strings (what inputs produce); the schema turns them
// into typed, DB-ready values. Numbers follow Indonesian notation: "." groups thousands,
// "," is the decimal separator.

export const CERTIFICATES = [
  "shm",
  "hgb",
  "hpl",
  "ajb",
  "girik",
  "strata_title",
  "lainnya",
] as const;
export type Certificate = (typeof CERTIFICATES)[number];

export const CERTIFICATE_LABELS: Record<Certificate, string> = {
  shm: "SHM",
  hgb: "HGB",
  hpl: "HPL",
  ajb: "AJB",
  girik: "Girik",
  strata_title: "Strata title",
  lainnya: "Lainnya",
};

export const PRICE_PERIOD_LABELS: Record<PricePeriod, string> = {
  sekali: "Sekali bayar",
  harian: "Per hari",
  bulanan: "Per bulan",
  tahunan: "Per tahun",
};

export const MAX_PRICE = 1_000_000_000_000_000; // Rp 1 kuadriliun, far above any real listing
const MAX_AREA = 9_999_999_999; // NUMERIC(12,2)
const MAX_FACILITIES = 30;
const MAX_FACILITY_LENGTH = 60;

/** Raw form values (strings, as inputs produce them). Booleans in `attributes` are
 * "true" / "false" / ""; `price` holds digits only (the input shows separators). */
export type PropertyFormValues = z.input<typeof rawSchema>;

export type PropertyFormOutput = {
  title: string;
  description: string;
  listingMode: ListingMode;
  type: PropertyTypeCode;
  pricePeriod: PricePeriod;
  /** 0 = not filled in yet; publishing requires a price (FR-13, checked in M2.6). */
  price: number;
  priceNegotiable: boolean;
  assignedToId: string | null;
  landAreaM2: number | null;
  buildingAreaM2: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  certificate: Certificate | null;
  facilities: string[];
  attributes: Record<string, unknown>;
};

/** "1.250,5" -> 1250.5. Returns NaN for anything that is not a plain number. */
export function parseIdNumber(raw: string): number {
  const s = raw.trim().replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return Number.NaN;
  return Number(s);
}

/** 1250.5 -> "1250,5" (inverse of parseIdNumber, used to prefill the form). */
export function formatIdNumber(value: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2, useGrouping: false }).format(
    value,
  );
}

/** Digits of a price input, e.g. "Rp 1.250.000" -> "1250000". */
export function priceDigits(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
}

type Ctx = z.RefinementCtx;

function optionalNumber(
  raw: string,
  ctx: Ctx,
  path: (string | number)[],
  opts: { label: string; integer: boolean; min: number; max: number },
): number | null {
  if (raw.trim() === "") return null;
  const n = parseIdNumber(raw);
  if (Number.isNaN(n)) {
    ctx.addIssue({ code: "custom", path, message: `${opts.label} harus berupa angka` });
    return null;
  }
  if (opts.integer && !Number.isInteger(n)) {
    ctx.addIssue({ code: "custom", path, message: `${opts.label} harus bilangan bulat` });
    return null;
  }
  if (n < opts.min || n > opts.max) {
    ctx.addIssue({
      code: "custom",
      path,
      message: `${opts.label} harus antara ${formatIdNumber(opts.min)} dan ${formatIdNumber(opts.max)}`,
    });
    return null;
  }
  return n;
}

/** Converts one raw attribute string to the type the registry schema expects. */
function convertAttribute(field: AttributeField, raw: string, ctx: Ctx): unknown {
  const path = ["attributes", field.key];
  const value = raw.trim();
  if (value === "") return undefined;
  switch (field.kind) {
    case "integer":
    case "decimal":
    case "currency": {
      const n = parseIdNumber(value);
      if (Number.isNaN(n)) {
        ctx.addIssue({ code: "custom", path, message: `${field.label} harus berupa angka` });
        return undefined;
      }
      return n;
    }
    case "boolean":
      if (value === "true") return true;
      if (value === "false") return false;
      ctx.addIssue({ code: "custom", path, message: `Pilih ${field.label.toLowerCase()}` });
      return undefined;
    case "select":
    case "text":
      return value;
  }
}

const rawSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Judul minimal 5 karakter")
    .max(120, "Judul maksimal 120 karakter"),
  description: z.string().trim().max(5000, "Deskripsi maksimal 5.000 karakter"),
  listingMode: z.enum(["jual", "sewa"], { message: "Pilih jual atau sewa" }),
  type: z.enum(PROPERTY_TYPE_CODES, { message: "Pilih jenis properti" }),
  pricePeriod: z.enum(["sekali", "harian", "bulanan", "tahunan"], {
    message: "Pilih periode harga",
  }),
  price: z.string().max(30),
  priceNegotiable: z.boolean(),
  assignedToId: z.union([z.uuid(), z.literal("")], { message: "Pilih staff dari daftar" }),
  landAreaM2: z.string().max(30),
  buildingAreaM2: z.string().max(30),
  bedrooms: z.string().max(10),
  bathrooms: z.string().max(10),
  certificate: z.union([z.enum(CERTIFICATES), z.literal("")], {
    message: "Pilih sertifikat dari daftar",
  }),
  facilities: z.string().max(5000),
  attributes: z.record(z.string(), z.string().max(500)),
});

export const propertyFormSchema = rawSchema.transform((v, ctx): PropertyFormOutput => {
  const def: PropertyTypeDefinition | undefined = PROPERTY_TYPE_REGISTRY[v.type];
  if (!def) {
    ctx.addIssue({ code: "custom", path: ["type"], message: "Jenis properti belum didukung" });
    return z.NEVER;
  }

  const periods = def.modes[v.listingMode];
  if (!periods) {
    ctx.addIssue({
      code: "custom",
      path: ["listingMode"],
      message: `${def.label} tidak bisa di${v.listingMode}`,
    });
  } else if (!periods.includes(v.pricePeriod)) {
    ctx.addIssue({
      code: "custom",
      path: ["pricePeriod"],
      message: "Periode harga tidak sesuai jenis dan mode",
    });
  }

  let price = 0;
  if (v.price.trim() !== "") {
    const digits = v.price.trim();
    if (!/^\d+$/.test(digits) || Number(digits) > MAX_PRICE) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Harga tidak valid" });
    } else {
      price = Number(digits);
    }
  }

  const c = def.commonFields;
  const area = (raw: string, key: string, label: string, on: boolean) =>
    on ? optionalNumber(raw, ctx, [key], { label, integer: false, min: 1, max: MAX_AREA }) : null;
  const rooms = (raw: string, key: string, label: string, on: boolean) =>
    on ? optionalNumber(raw, ctx, [key], { label, integer: true, min: 0, max: 100 }) : null;

  const facilities = [
    ...new Set(
      v.facilities
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  if (facilities.length > MAX_FACILITIES) {
    ctx.addIssue({
      code: "custom",
      path: ["facilities"],
      message: `Maksimal ${MAX_FACILITIES} fasilitas`,
    });
  }
  if (facilities.some((f) => f.length > MAX_FACILITY_LENGTH)) {
    ctx.addIssue({
      code: "custom",
      path: ["facilities"],
      message: `Tiap fasilitas maksimal ${MAX_FACILITY_LENGTH} karakter`,
    });
  }

  // Only the active type's fields are kept; leftovers from a previous type are dropped.
  const converted: Record<string, unknown> = {};
  for (const field of def.fields) {
    const value = convertAttribute(field, v.attributes[field.key] ?? "", ctx);
    if (value !== undefined) converted[field.key] = value;
  }
  const attrs = def.attributesSchema.safeParse(converted);
  if (!attrs.success) {
    for (const issue of attrs.error.issues) {
      const key = issue.path[0];
      const message =
        converted[String(key)] === undefined
          ? `${def.fields.find((f) => f.key === key)?.label ?? "Kolom ini"} wajib diisi`
          : issue.message;
      ctx.addIssue({ code: "custom", path: ["attributes", String(key)], message });
    }
  }

  return {
    title: v.title,
    description: v.description,
    listingMode: v.listingMode,
    type: v.type,
    pricePeriod: v.pricePeriod,
    price,
    priceNegotiable: v.priceNegotiable,
    assignedToId: v.assignedToId || null,
    landAreaM2: area(v.landAreaM2, "landAreaM2", "Luas tanah", c.landArea),
    buildingAreaM2: area(v.buildingAreaM2, "buildingAreaM2", "Luas bangunan", c.buildingArea),
    bedrooms: rooms(v.bedrooms, "bedrooms", "Kamar tidur", c.bedrooms),
    bathrooms: rooms(v.bathrooms, "bathrooms", "Kamar mandi", c.bathrooms),
    certificate: c.certificate && v.certificate ? v.certificate : null,
    facilities,
    attributes: attrs.success ? attrs.data : converted,
  };
});

/** Empty form for a new listing. */
export function emptyPropertyForm(type: PropertyTypeCode): PropertyFormValues {
  const def = PROPERTY_TYPE_REGISTRY[type];
  const mode: ListingMode = def && !def.modes.jual ? "sewa" : "jual";
  const period = def?.modes[mode]?.[0] ?? "sekali";
  return {
    title: "",
    description: "",
    listingMode: mode,
    type,
    pricePeriod: period,
    price: "",
    priceNegotiable: false,
    assignedToId: "",
    landAreaM2: "",
    buildingAreaM2: "",
    bedrooms: "",
    bathrooms: "",
    certificate: "",
    facilities: "",
    attributes: {},
  };
}

export type StoredProperty = {
  title: string;
  description: string;
  listingMode: ListingMode;
  type: PropertyTypeCode;
  pricePeriod: PricePeriod;
  price: bigint | number;
  priceNegotiable: boolean;
  assignedToId: string | null;
  landAreaM2: { toString(): string } | number | null;
  buildingAreaM2: { toString(): string } | number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  certificate: Certificate | null;
  facilities: string[];
  attributes: unknown;
};

const numberText = (v: { toString(): string } | number | null) =>
  v === null ? "" : formatIdNumber(Number(v.toString()));

/** Prefills the edit form from a stored listing. */
export function toPropertyFormValues(p: StoredProperty): PropertyFormValues {
  const attributes: Record<string, string> = {};
  if (p.attributes && typeof p.attributes === "object" && !Array.isArray(p.attributes)) {
    for (const [key, value] of Object.entries(p.attributes)) {
      if (typeof value === "number") attributes[key] = formatIdNumber(value);
      else if (typeof value === "boolean" || typeof value === "string")
        attributes[key] = String(value);
    }
  }
  const price = BigInt(p.price);
  return {
    title: p.title,
    description: p.description,
    listingMode: p.listingMode,
    type: p.type,
    pricePeriod: p.pricePeriod,
    price: price > BigInt(0) ? price.toString() : "",
    priceNegotiable: p.priceNegotiable,
    assignedToId: p.assignedToId ?? "",
    landAreaM2: numberText(p.landAreaM2),
    buildingAreaM2: numberText(p.buildingAreaM2),
    bedrooms: p.bedrooms === null ? "" : String(p.bedrooms),
    bathrooms: p.bathrooms === null ? "" : String(p.bathrooms),
    certificate: p.certificate ?? "",
    facilities: p.facilities.join("\n"),
    attributes,
  };
}
