"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireRole } from "@/lib/auth";
import { SITE_SETTINGS_TAG } from "@/lib/cache-tags";
import { removeLogo, saveSiteSettings } from "@/lib/services/site-settings";
import { siteSettingsFormSchema, type SiteSettingsField } from "@/lib/site-settings";

// Site settings actions (PRD FR-20), admin only.

export type SettingsFormState = {
  ok?: boolean;
  error?: string;
  fields?: Partial<Record<SiteSettingsField, string>>;
};

/** Expire every page that shows settings (all pages use the header/footer). */
function expireSettings() {
  revalidateTag(SITE_SETTINGS_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

export async function saveSettingsAction(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const user = await requireRole("admin");
  const text = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  const parsed = siteSettingsFormSchema.safeParse({
    brandName: text("brandName"),
    whatsappNumber: text("whatsappNumber"),
    phone: text("phone"),
    email: text("email"),
    address: text("address"),
    officeHours: text("officeHours"),
    instagram: text("instagram"),
    facebook: text("facebook"),
    tiktok: text("tiktok"),
    youtube: text("youtube"),
    enabledPropertyTypes: formData
      .getAll("enabledPropertyTypes")
      .filter((v) => typeof v === "string"),
    heroTitle: text("heroTitle"),
    heroSubtitle: text("heroSubtitle"),
    gaId: text("gaId"),
  });
  if (!parsed.success) {
    const fields: Partial<Record<SiteSettingsField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as SiteSettingsField;
      if (key && !fields[key]) fields[key] = issue.message;
    }
    return { error: "Periksa kembali isian yang ditandai.", fields };
  }
  await saveSiteSettings(user, parsed.data);
  expireSettings();
  return { ok: true };
}

export async function removeLogoAction(): Promise<void> {
  const user = await requireRole("admin");
  await removeLogo(user);
  expireSettings();
}
