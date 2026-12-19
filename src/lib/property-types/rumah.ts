import { buildAttributesSchema } from "./schema";
import { FURNISHED_OPTIONS, electricityField, roomAndAreaChips, waterSourceField } from "./shared";
import type { AttributeField, PropertyTypeDefinition } from "./types";

const ORIENTATION_OPTIONS = [
  { value: "utara", label: "Utara" },
  { value: "selatan", label: "Selatan" },
  { value: "timur", label: "Timur" },
  { value: "barat", label: "Barat" },
  { value: "timur_laut", label: "Timur laut" },
  { value: "tenggara", label: "Tenggara" },
  { value: "barat_daya", label: "Barat daya" },
  { value: "barat_laut", label: "Barat laut" },
] as const;

const fields = [
  { key: "carports", label: "Carport", kind: "integer", min: 0, max: 20, unit: "mobil" },
  electricityField,
  waterSourceField,
  { key: "orientation", label: "Hadap", kind: "select", options: ORIENTATION_OPTIONS },
  { key: "furnished", label: "Perabot", kind: "select", options: FURNISHED_OPTIONS },
  {
    key: "condition",
    label: "Kondisi",
    kind: "select",
    options: [
      { value: "baru", label: "Baru" },
      { value: "bekas", label: "Bekas" },
      { value: "renovasi", label: "Perlu renovasi" },
    ],
  },
  {
    key: "year_built",
    label: "Tahun dibangun",
    kind: "integer",
    min: 1900,
    max: 2100,
    noGrouping: true,
  },
  { key: "kpr_available", label: "Bisa KPR", kind: "boolean" },
] as const satisfies readonly AttributeField[];

export const rumah: PropertyTypeDefinition = {
  code: "rumah",
  label: "Rumah",
  modes: { jual: ["sekali"], sewa: ["tahunan", "bulanan"] },
  commonFields: {
    landArea: true,
    buildingArea: true,
    bedrooms: true,
    bathrooms: true,
    certificate: true,
  },
  fields,
  filters: [{ field: "furnished" }, { field: "condition" }, { field: "kpr_available" }],
  attributesSchema: buildAttributesSchema(fields),
  specSummary: roomAndAreaChips,
};
