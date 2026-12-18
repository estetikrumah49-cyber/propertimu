import { formatArea, formatPrice, pricePerM2 } from "@/lib/format";
import { buildAttributesSchema } from "./schema";
import type { AttributeField, PropertyTypeDefinition } from "./types";

// Price per m² is computed from price and land area (PRD 4.1), never stored.

const fields = [
  { key: "land_shape", label: "Bentuk tanah", kind: "text", maxLength: 100 },
  { key: "road_width_m", label: "Lebar jalan", kind: "decimal", min: 0, max: 100, unit: "m" },
  { key: "frontage_m", label: "Lebar muka", kind: "decimal", min: 0, max: 1000, unit: "m" },
  {
    key: "soil_status",
    label: "Status tanah",
    kind: "select",
    options: [
      { value: "matang", label: "Tanah matang" },
      { value: "belum", label: "Belum matang" },
    ],
  },
  { key: "contour", label: "Kontur", kind: "text", maxLength: 100 },
  { key: "zoning", label: "Zonasi", kind: "text", maxLength: 100 },
  { key: "has_siteplan", label: "Ada siteplan", kind: "boolean" },
] as const satisfies readonly AttributeField[];

export const kavling: PropertyTypeDefinition = {
  code: "kavling",
  label: "Kavling / Tanah",
  modes: { jual: ["sekali"] },
  commonFields: {
    landArea: true,
    buildingArea: false,
    bedrooms: false,
    bathrooms: false,
    certificate: true,
  },
  fields,
  filters: [{ field: "soil_status" }],
  attributesSchema: buildAttributesSchema(fields),
  specSummary: ({ landAreaM2, price }) => {
    const chips: string[] = [];
    if (landAreaM2) chips.push(`LT ${formatArea(landAreaM2)}`);
    const perM2 = price !== undefined ? pricePerM2(price, landAreaM2) : null;
    if (perM2) chips.push(`${formatPrice(perM2)}/m²`);
    return chips;
  },
};
