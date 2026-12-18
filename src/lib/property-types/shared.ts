import { formatArea } from "@/lib/format";
import type { AttributeField, SelectOption, SpecInput } from "./types";

// Option sets and fields reused by several property types.

export const WATER_SOURCE_OPTIONS = [
  { value: "pdam", label: "PDAM" },
  { value: "sumur", label: "Sumur" },
  { value: "keduanya", label: "PDAM & sumur" },
] as const satisfies readonly SelectOption[];

export const FURNISHED_OPTIONS = [
  { value: "tidak", label: "Tidak berperabot" },
  { value: "semi", label: "Semi furnished" },
  { value: "full", label: "Full furnished" },
] as const satisfies readonly SelectOption[];

export const electricityField = {
  key: "electricity_watt",
  label: "Daya listrik",
  kind: "integer",
  min: 0,
  max: 200_000,
  unit: "watt",
} as const satisfies AttributeField;

export const waterSourceField = {
  key: "water_source",
  label: "Sumber air",
  kind: "select",
  options: WATER_SOURCE_OPTIONS,
} as const satisfies AttributeField;

export const depositField = {
  key: "deposit",
  label: "Deposit",
  kind: "currency",
} as const satisfies AttributeField;

/** "3 KT", "2 KM", "LT 120 m²", "LB 90 m²" for whichever values exist. */
export function roomAndAreaChips(input: SpecInput): string[] {
  const chips: string[] = [];
  if (input.bedrooms) chips.push(`${input.bedrooms} KT`);
  if (input.bathrooms) chips.push(`${input.bathrooms} KM`);
  if (input.landAreaM2) chips.push(`LT ${formatArea(input.landAreaM2)}`);
  if (input.buildingAreaM2) chips.push(`LB ${formatArea(input.buildingAreaM2)}`);
  return chips;
}
