import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { CurrentUser } from "@/lib/auth";
import { SITE_SETTINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { getEnabledPropertyTypes } from "@/lib/env";
import type { Prisma } from "@/generated/prisma/client";
import type { PropertyTypeCode } from "@/lib/property-types/codes";
import {
  SETTING_KEYS,
  mergeSettings,
  settingsToRows,
  type SiteSettings,
  type SiteSettingsFormOutput,
} from "@/lib/site-settings";
import { deletePropertyImages, uploadSiteLogo } from "@/lib/storage";
import { publicImageUrl } from "@/lib/storage-rules";

// Site settings (PRD FR-20). Read through a long-lived cache tagged SITE_SETTINGS_TAG;
// saving expires the tag so every page picks up the change on its next request.

async function readRows() {
  return getDb().siteSetting.findMany({ select: { key: true, value: true } });
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(SITE_SETTINGS_TAG);
  cacheLife("days");
  return mergeSettings(await readRows());
}

/** Settings read without the cache (admin form, so it always shows the saved values). */
export async function getSiteSettingsFresh(): Promise<SiteSettings> {
  return mergeSettings(await readRows());
}

/** Active property types: the setting when saved, otherwise ENABLED_PROPERTY_TYPES. */
export async function getEnabledTypeCodes(): Promise<PropertyTypeCode[]> {
  return (await getSiteSettings()).enabledPropertyTypes ?? getEnabledPropertyTypes();
}

export function logoUrl(settings: SiteSettings): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return settings.logoPath && base ? publicImageUrl(base, settings.logoPath) : null;
}

function assertAdmin(user: CurrentUser) {
  if (user.role !== "admin") throw new Error("Site settings are admin-only");
}

async function upsertRows(tx: Prisma.TransactionClient, rows: { key: string; value: unknown }[]) {
  for (const { key, value } of rows) {
    const json = (value ?? null) as Prisma.InputJsonValue;
    await tx.siteSetting.upsert({
      where: { key },
      create: { key, value: json },
      update: { value: json },
    });
  }
}

export async function saveSiteSettings(user: CurrentUser, data: SiteSettingsFormOutput) {
  assertAdmin(user);
  await getDb().$transaction((tx) => upsertRows(tx, settingsToRows(data)));
}

export type LogoResult = { ok: true } | { ok: false; error: string };

/** Uploads a new logo, then removes the previous file (best effort). */
export async function replaceLogo(user: CurrentUser, bytes: Uint8Array): Promise<LogoResult> {
  assertAdmin(user);
  const previous = (await getSiteSettingsFresh()).logoPath;
  const uploaded = await uploadSiteLogo(bytes);
  if (!uploaded.ok) return uploaded;
  await getDb().$transaction((tx) =>
    upsertRows(tx, [{ key: SETTING_KEYS.logoPath, value: uploaded.path }]),
  );
  if (previous) await deletePropertyImages([previous]).catch(() => undefined);
  return { ok: true };
}

export async function removeLogo(user: CurrentUser): Promise<void> {
  assertAdmin(user);
  const previous = (await getSiteSettingsFresh()).logoPath;
  await getDb().siteSetting.deleteMany({ where: { key: SETTING_KEYS.logoPath } });
  if (previous) await deletePropertyImages([previous]).catch(() => undefined);
}
