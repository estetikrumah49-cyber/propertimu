import type { z } from "zod";
import type { PricePeriod } from "@/lib/format";
import type { PropertyTypeCode } from "./codes";

export type ListingMode = "jual" | "sewa";

export type SelectOption = { value: string; label: string };

type FieldBase = {
  /** Key inside `properties.attributes` (snake_case, PRD 4.1). */
  key: string;
  label: string;
  helpText?: string;
  required?: boolean;
};

/**
 * One type-specific attribute. The admin form renders these, and the Zod schema
 * for `attributes` is derived from the same list, so the two never drift apart.
 */
export type AttributeField =
  | (FieldBase & {
      kind: "integer";
      min?: number;
      max?: number;
      unit?: string;
      /** Show without thousand separators, e.g. a year ("2015", not "2.015"). */
      noGrouping?: boolean;
    })
  | (FieldBase & { kind: "decimal"; min?: number; max?: number; unit?: string })
  | (FieldBase & { kind: "currency" })
  | (FieldBase & { kind: "boolean" })
  | (FieldBase & { kind: "select"; options: readonly SelectOption[] })
  | (FieldBase & { kind: "text"; maxLength?: number });

/** A type-specific search filter, backed by one attribute field (PRD FR-02). */
export type AttributeFilter = {
  field: string;
  /** Overrides the field label in the filter panel. */
  label?: string;
};

/** Which common `properties` columns apply to this type (PRD 6.2). */
export type CommonFields = {
  landArea: boolean;
  buildingArea: boolean;
  bedrooms: boolean;
  bathrooms: boolean;
  certificate: boolean;
};

/** Minimal shape used to build the short spec line on listing cards. */
export type SpecInput = {
  landAreaM2?: number | null;
  buildingAreaM2?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  price?: number | bigint;
  attributes: Record<string, unknown>;
};

export type PropertyTypeDefinition = {
  code: PropertyTypeCode;
  label: string;
  /** Allowed listing modes and the price periods each one accepts (first = default). */
  modes: Partial<Record<ListingMode, readonly PricePeriod[]>>;
  commonFields: CommonFields;
  fields: readonly AttributeField[];
  filters: readonly AttributeFilter[];
  /** Zod schema for `attributes`, derived from `fields` (plus optional cross-field rules). */
  attributesSchema: z.ZodType<Record<string, unknown>>;
  /** Short spec chips for cards, e.g. ["3 KT", "2 KM", "LT 120 m²"]. */
  specSummary: (input: SpecInput) => string[];
};
