import type { PropertyTypeCode } from "./codes";
import { kavling } from "./kavling";
import { kontrakan } from "./kontrakan";
import { kos } from "./kos";
import { rumah } from "./rumah";
import type { AttributeField, ListingMode, PropertyTypeDefinition } from "./types";

// Property type registry (PRD 4). Adding a type = add one file + register it here
// + enable it in ENABLED_PROPERTY_TYPES. Code elsewhere asks the registry instead of
// branching on the type code.
// apartemen, villa, cluster are known codes but have no definition until they are needed.

export const PROPERTY_TYPE_REGISTRY: Partial<Record<PropertyTypeCode, PropertyTypeDefinition>> = {
  rumah,
  kavling,
  kontrakan,
  kos,
};

export function getPropertyTypeDefinition(code: PropertyTypeCode): PropertyTypeDefinition {
  const def = PROPERTY_TYPE_REGISTRY[code];
  if (!def) throw new Error(`Property type "${code}" has no registry definition yet.`);
  return def;
}

/** Definitions for the enabled codes, in canonical order. Fails fast on a code without a file. */
export function resolvePropertyTypes(
  enabled: readonly PropertyTypeCode[],
): PropertyTypeDefinition[] {
  return enabled.map(getPropertyTypeDefinition);
}

export function typesForMode(
  types: readonly PropertyTypeDefinition[],
  mode: ListingMode,
): PropertyTypeDefinition[] {
  return types.filter((t) => mode in t.modes);
}

export function filterFields(
  def: PropertyTypeDefinition,
): (AttributeField & { filterLabel: string })[] {
  return def.filters.map((f) => {
    const field = def.fields.find((x) => x.key === f.field);
    if (!field) throw new Error(`Filter "${f.field}" on "${def.code}" has no matching field.`);
    return { ...field, filterLabel: f.label ?? field.label };
  });
}

export type { AttributeField, ListingMode, PropertyTypeDefinition } from "./types";
export { PROPERTY_TYPE_CODES, type PropertyTypeCode } from "./codes";
