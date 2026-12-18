import "server-only";
import { getEnabledPropertyTypes } from "@/lib/env";
import { resolvePropertyTypes } from "./index";
import type { PropertyTypeDefinition } from "./types";

/** Enabled property types with their definitions, for admin and public pages (PRD 4). */
export function getActivePropertyTypes(): PropertyTypeDefinition[] {
  return resolvePropertyTypes(getEnabledPropertyTypes());
}
