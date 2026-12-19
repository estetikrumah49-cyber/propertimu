import "server-only";
import { getEnabledTypeCodes } from "@/lib/services/site-settings";
import { resolvePropertyTypes } from "./index";
import type { PropertyTypeDefinition } from "./types";

/** Enabled property types with their definitions, for admin and public pages (PRD 4, FR-20). */
export async function getActivePropertyTypes(): Promise<PropertyTypeDefinition[]> {
  return resolvePropertyTypes(await getEnabledTypeCodes());
}
