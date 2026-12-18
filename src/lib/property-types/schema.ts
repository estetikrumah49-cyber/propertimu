import { z } from "zod";
import type { AttributeField, SelectOption } from "./types";

// Builds the Zod schema for `properties.attributes` from a type's field list.
// Values are already typed (numbers, booleans); turning raw form strings into these
// is the form layer's job (M2). Unknown keys are rejected so typos never reach the DB.

function fieldSchema(field: AttributeField): z.ZodType {
  switch (field.kind) {
    case "integer": {
      let s = z.number().int(`${field.label} harus bilangan bulat`);
      if (field.min !== undefined) s = s.min(field.min, `${field.label} minimal ${field.min}`);
      if (field.max !== undefined) s = s.max(field.max, `${field.label} maksimal ${field.max}`);
      return s;
    }
    case "decimal": {
      let s = z.number();
      if (field.min !== undefined) s = s.min(field.min, `${field.label} minimal ${field.min}`);
      if (field.max !== undefined) s = s.max(field.max, `${field.label} maksimal ${field.max}`);
      return s;
    }
    case "currency":
      return z.number().int().min(0, `${field.label} tidak boleh negatif`);
    case "boolean":
      return z.boolean();
    case "select": {
      const values = field.options.map((o) => o.value) as [string, ...string[]];
      return z.enum(values, { message: `Pilih ${field.label.toLowerCase()} yang tersedia` });
    }
    case "text":
      return z
        .string()
        .trim()
        .max(field.maxLength ?? 200, `${field.label} terlalu panjang`);
  }
}

export function buildAttributesSchema(fields: readonly AttributeField[]) {
  const shape: Record<string, z.ZodType> = {};
  for (const field of fields) {
    const base = fieldSchema(field);
    shape[field.key] = field.required ? base : base.optional();
  }
  return z.strictObject(shape);
}

export function optionLabel(options: readonly SelectOption[], value: unknown): string | undefined {
  return options.find((o) => o.value === value)?.label;
}
