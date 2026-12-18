import { buildAttributesSchema, optionLabel } from "./schema";
import { depositField, electricityField, roomAndAreaChips, waterSourceField } from "./shared";
import type { AttributeField, PropertyTypeDefinition } from "./types";

const OCCUPANT_OPTIONS = [
  { value: "keluarga", label: "Keluarga" },
  { value: "karyawan", label: "Karyawan" },
  { value: "bebas", label: "Bebas" },
] as const;

const fields = [
  depositField,
  {
    key: "min_rental_months",
    label: "Minimal sewa",
    kind: "integer",
    min: 1,
    max: 120,
    unit: "bulan",
  },
  { key: "occupant_rule", label: "Penghuni", kind: "select", options: OCCUPANT_OPTIONS },
  { key: "pets_allowed", label: "Boleh hewan peliharaan", kind: "boolean" },
  electricityField,
  waterSourceField,
  {
    key: "payment_term",
    label: "Pembayaran",
    kind: "select",
    options: [
      { value: "bulanan", label: "Bulanan" },
      { value: "tahunan", label: "Tahunan" },
    ],
  },
] as const satisfies readonly AttributeField[];

export const kontrakan: PropertyTypeDefinition = {
  code: "kontrakan",
  label: "Kontrakan",
  modes: { sewa: ["bulanan", "tahunan"] },
  commonFields: {
    landArea: false,
    buildingArea: true,
    bedrooms: true,
    bathrooms: true,
    certificate: false,
  },
  fields,
  filters: [{ field: "occupant_rule" }, { field: "pets_allowed" }],
  attributesSchema: buildAttributesSchema(fields),
  specSummary: (input) => {
    const chips = roomAndAreaChips(input);
    const occupant = optionLabel(OCCUPANT_OPTIONS, input.attributes.occupant_rule);
    if (occupant && input.attributes.occupant_rule !== "bebas") chips.push(occupant);
    return chips;
  },
};
