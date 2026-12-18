// All property type codes the system knows (PRD 4, enum PropertyType in 6.1).
// Which ones are active is configuration (ENABLED_PROPERTY_TYPES), not code.
// The per-type registry (labels, Zod attribute schemas, form fields, filters) is added in M1.2.

export const PROPERTY_TYPE_CODES = [
  "rumah",
  "kavling",
  "apartemen",
  "villa",
  "kontrakan",
  "kos",
  "cluster",
] as const;

export type PropertyTypeCode = (typeof PROPERTY_TYPE_CODES)[number];

/** Launch default when ENABLED_PROPERTY_TYPES is not set (PRD 4). */
export const DEFAULT_ENABLED_PROPERTY_TYPES: readonly PropertyTypeCode[] = [
  "rumah",
  "kavling",
  "kontrakan",
  "kos",
];

export function isPropertyTypeCode(value: string): value is PropertyTypeCode {
  return (PROPERTY_TYPE_CODES as readonly string[]).includes(value);
}

/**
 * Parses a comma-separated list such as "rumah, kos,KAVLING".
 * Unknown codes are an error (a typo would silently hide a category otherwise).
 * Empty or missing input falls back to the launch default.
 */
export function parseEnabledPropertyTypes(raw: string | undefined): PropertyTypeCode[] {
  const items = (raw ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (items.length === 0) return [...DEFAULT_ENABLED_PROPERTY_TYPES];

  const unknown = items.filter((s) => !isPropertyTypeCode(s));
  if (unknown.length > 0) {
    throw new Error(
      `ENABLED_PROPERTY_TYPES has unknown code(s): ${unknown.join(", ")}. ` +
        `Allowed: ${PROPERTY_TYPE_CODES.join(", ")}.`,
    );
  }

  // Keep canonical order and drop duplicates.
  return PROPERTY_TYPE_CODES.filter((code) => items.includes(code));
}
