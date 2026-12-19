import { formatArea, formatPriceFull } from "@/lib/format";
import type { PropertyTypeDefinition } from "@/lib/property-types";
import { CERTIFICATE_LABELS, type Certificate } from "@/lib/validators/property-form";

// Spec rows for the public detail page (PRD FR-03): the common columns that apply to
// the type, then the type's own attributes, in registry order. Empty values are skipped.

export type SpecRow = { label: string; value: string };

export type SpecSource = {
  landAreaM2: number | null;
  buildingAreaM2: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  certificate: Certificate | null;
  attributes: Record<string, unknown>;
};

const intFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const decFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export function describeSpecs(def: PropertyTypeDefinition, p: SpecSource): SpecRow[] {
  const rows: SpecRow[] = [];
  const c = def.commonFields;
  if (c.landArea && p.landAreaM2)
    rows.push({ label: "Luas tanah", value: formatArea(p.landAreaM2) });
  if (c.buildingArea && p.buildingAreaM2) {
    rows.push({ label: "Luas bangunan", value: formatArea(p.buildingAreaM2) });
  }
  if (c.bedrooms && p.bedrooms != null)
    rows.push({ label: "Kamar tidur", value: String(p.bedrooms) });
  if (c.bathrooms && p.bathrooms != null)
    rows.push({ label: "Kamar mandi", value: String(p.bathrooms) });
  if (c.certificate && p.certificate) {
    rows.push({ label: "Sertifikat", value: CERTIFICATE_LABELS[p.certificate] });
  }

  for (const field of def.fields) {
    const raw = p.attributes[field.key];
    if (raw === undefined || raw === null || raw === "") continue;
    let value: string | null = null;
    switch (field.kind) {
      case "integer":
      case "decimal":
        if (typeof raw === "number") {
          const n =
            field.kind === "integer" && field.noGrouping
              ? String(raw)
              : (field.kind === "integer" ? intFormat : decFormat).format(raw);
          value = field.unit ? `${n} ${field.unit}` : n;
        }
        break;
      case "currency":
        if (typeof raw === "number") value = formatPriceFull(raw);
        break;
      case "boolean":
        if (typeof raw === "boolean") value = raw ? "Ya" : "Tidak";
        break;
      case "select":
        value = field.options.find((o) => o.value === raw)?.label ?? null;
        break;
      case "text":
        if (typeof raw === "string") value = raw;
        break;
    }
    if (value) rows.push({ label: field.label, value });
  }
  return rows;
}
