import "server-only";
import { getDb } from "@/lib/db";
import { getEnabledPropertyTypes } from "@/lib/env";
import type { PropertyTypeCode } from "@/lib/property-types/codes";
import { mergeSettings, SETTING_KEYS } from "@/lib/site-settings";

// Active property types for the Proxy, which cannot use "use cache". One small query,
// remembered in memory for a minute per server instance: after an admin changes the
// setting, listing URLs follow within that minute.

const TTL_MS = 60_000;
let memo: { at: number; codes: PropertyTypeCode[] } | null = null;

export async function enabledTypeCodesForProxy(): Promise<PropertyTypeCode[]> {
  if (memo && Date.now() - memo.at < TTL_MS) return memo.codes;
  let codes: PropertyTypeCode[];
  try {
    const rows = await getDb().siteSetting.findMany({
      where: { key: SETTING_KEYS.enabledPropertyTypes },
      select: { key: true, value: true },
    });
    codes = mergeSettings(rows).enabledPropertyTypes ?? getEnabledPropertyTypes();
  } catch {
    codes = getEnabledPropertyTypes();
  }
  memo = { at: Date.now(), codes };
  return codes;
}
