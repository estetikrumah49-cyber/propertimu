import { formatArea } from "@/lib/format";
import { buildAttributesSchema, optionLabel } from "./schema";
import { depositField } from "./shared";
import type { AttributeField, PropertyTypeDefinition } from "./types";

const GENDER_OPTIONS = [
  { value: "putra", label: "Putra" },
  { value: "putri", label: "Putri" },
  { value: "campur", label: "Campur" },
] as const;

const BATHROOM_OPTIONS = [
  { value: "dalam", label: "Kamar mandi dalam" },
  { value: "luar", label: "Kamar mandi luar" },
] as const;

const fields = [
  { key: "gender", label: "Khusus", kind: "select", options: GENDER_OPTIONS, required: true },
  { key: "bathroom", label: "Kamar mandi", kind: "select", options: BATHROOM_OPTIONS },
  { key: "ac", label: "AC", kind: "boolean" },
  { key: "wifi", label: "Wi-Fi", kind: "boolean" },
  { key: "electricity_included", label: "Termasuk listrik", kind: "boolean" },
  { key: "water_included", label: "Termasuk air", kind: "boolean" },
  {
    key: "curfew",
    label: "Jam malam",
    kind: "text",
    maxLength: 100,
    helpText: "Kosongkan jika tidak ada jam malam. Contoh: 22.00",
  },
  { key: "total_rooms", label: "Jumlah kamar", kind: "integer", min: 1, max: 1000 },
  { key: "available_rooms", label: "Kamar tersedia", kind: "integer", min: 0, max: 1000 },
  { key: "room_size_m2", label: "Ukuran kamar", kind: "decimal", min: 1, max: 200, unit: "m²" },
  depositField,
  {
    key: "parking",
    label: "Parkir",
    kind: "select",
    options: [
      { value: "tidak_ada", label: "Tidak ada" },
      { value: "motor", label: "Motor" },
      { value: "motor_mobil", label: "Motor & mobil" },
    ],
  },
  {
    key: "min_stay_months",
    label: "Minimal tinggal",
    kind: "integer",
    min: 1,
    max: 24,
    unit: "bulan",
  },
] as const satisfies readonly AttributeField[];

const attributesSchema = buildAttributesSchema(fields).refine(
  (a) =>
    typeof a.total_rooms !== "number" ||
    typeof a.available_rooms !== "number" ||
    a.available_rooms <= a.total_rooms,
  { message: "Kamar tersedia tidak boleh melebihi jumlah kamar", path: ["available_rooms"] },
);

export const kos: PropertyTypeDefinition = {
  code: "kos",
  label: "Kos",
  modes: { sewa: ["bulanan", "tahunan"] },
  commonFields: {
    landArea: false,
    buildingArea: false,
    bedrooms: false,
    bathrooms: false,
    certificate: false,
  },
  fields,
  filters: [
    { field: "gender" },
    { field: "bathroom" },
    { field: "ac" },
    { field: "wifi", label: "Ada Wi-Fi" },
  ],
  attributesSchema,
  specSummary: ({ attributes: a }) => {
    const chips: string[] = [];
    const gender = optionLabel(GENDER_OPTIONS, a.gender);
    if (gender) chips.push(`Kos ${gender.toLowerCase()}`);
    if (a.bathroom === "dalam") chips.push("KM dalam");
    if (a.ac === true) chips.push("AC");
    if (typeof a.room_size_m2 === "number") chips.push(formatArea(a.room_size_m2));
    return chips;
  },
};
