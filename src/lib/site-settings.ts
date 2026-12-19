import { z } from "zod";
import { normalizePhone } from "@/lib/format";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { isPropertyTypeCode, type PropertyTypeCode } from "@/lib/property-types/codes";
import { siteConfig } from "@/lib/site-config";

// Site settings (PRD FR-20), stored one row per key in `site_settings` (value = JSONB).
// Pure: the schema, defaults and the row -> settings merge are shared by the admin form,
// the server and unit tests. A stored value that no longer validates falls back to the
// default instead of breaking the public site.

export const SOCIAL_KEYS = ["instagram", "facebook", "tiktok", "youtube"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];
export const SOCIAL_LABELS: Record<SocialKey, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
};
const SOCIAL_HOSTS: Record<SocialKey, string[]> = {
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.com"],
  tiktok: ["tiktok.com"],
  youtube: ["youtube.com", "youtu.be"],
};

/** Types that have a registry definition and can therefore be switched on. */
export const CONFIGURABLE_TYPES = (
  Object.keys(PROPERTY_TYPE_REGISTRY) as PropertyTypeCode[]
).filter(isPropertyTypeCode);

export type SiteSettings = {
  brandName: string;
  logoPath: string | null;
  whatsappNumber: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  officeHours: string | null;
  social: Record<SocialKey, string | null>;
  /** null = not set here; the ENABLED_PROPERTY_TYPES env (or launch default) applies. */
  enabledPropertyTypes: PropertyTypeCode[] | null;
  heroTitle: string;
  heroSubtitle: string;
  gaId: string | null;
};

export const DEFAULT_HERO_TITLE = "Temukan properti yang tepat untuk Anda";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: siteConfig.brandName,
  logoPath: null,
  whatsappNumber: siteConfig.whatsappNumber,
  phone: siteConfig.phone,
  email: siteConfig.email,
  address: siteConfig.address,
  officeHours: siteConfig.officeHours,
  social: { instagram: null, facebook: null, tiktok: null, youtube: null },
  enabledPropertyTypes: null,
  heroTitle: DEFAULT_HERO_TITLE,
  heroSubtitle: siteConfig.tagline,
  gaId: null,
};

// --- Field schemas (also used to validate stored values) ---------------------------

const WA_RE = /^62\d{8,13}$/;
const GA_RE = /^G-[A-Z0-9]{4,12}$/;

const text = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} minimal ${min} karakter.`)
    .max(max, `${label} maksimal ${max} karakter.`);
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .transform((v) => v || null);

const phoneField = (label: string, required: boolean) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) {
        if (required) ctx.addIssue({ code: "custom", message: `Isi ${label}.` });
        return null;
      }
      const n = normalizePhone(v);
      if (!WA_RE.test(n)) {
        ctx.addIssue({
          code: "custom",
          message: `${label.charAt(0).toUpperCase()}${label.slice(1)} tidak valid. Contoh: 0812-3456-7890.`,
        });
      }
      return n;
    });

function socialField(key: SocialKey) {
  return z
    .string()
    .trim()
    .max(200, "Tautan terlalu panjang.")
    .transform((v, ctx) => {
      if (!v) return null;
      let url: URL;
      try {
        url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
      } catch {
        ctx.addIssue({ code: "custom", message: "Tautan tidak valid." });
        return null;
      }
      const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        ctx.addIssue({ code: "custom", message: "Tautan tidak valid." });
        return null;
      }
      if (!SOCIAL_HOSTS[key].includes(host)) {
        ctx.addIssue({
          code: "custom",
          message: `Gunakan tautan ${SOCIAL_LABELS[key]} (${SOCIAL_HOSTS[key][0]}).`,
        });
        return null;
      }
      url.protocol = "https:";
      return url.toString();
    });
}

export const siteSettingsFormSchema = z.object({
  brandName: text(2, 60, "Nama brand"),
  whatsappNumber: phoneField("nomor WhatsApp", true).transform((v) => v ?? ""),
  phone: phoneField("nomor telepon", false),
  email: z
    .string()
    .trim()
    .max(120)
    .transform((v) => v || null)
    .pipe(z.email("Email tidak valid.").nullable()),
  address: optionalText(300, "Alamat"),
  officeHours: optionalText(120, "Jam kerja"),
  instagram: socialField("instagram"),
  facebook: socialField("facebook"),
  tiktok: socialField("tiktok"),
  youtube: socialField("youtube"),
  enabledPropertyTypes: z
    .array(z.string())
    .transform((codes) => CONFIGURABLE_TYPES.filter((c) => codes.includes(c)))
    .refine((codes) => codes.length > 0, "Pilih minimal satu jenis properti."),
  heroTitle: text(5, 90, "Judul hero"),
  heroSubtitle: text(10, 200, "Teks hero"),
  gaId: z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => v || null)
    .refine((v) => v === null || GA_RE.test(v), "Format ID: G-XXXXXXXXXX."),
});

export type SiteSettingsFormValues = z.input<typeof siteSettingsFormSchema>;
export type SiteSettingsFormOutput = z.output<typeof siteSettingsFormSchema>;
export type SiteSettingsField = keyof SiteSettingsFormValues;

// --- Storage keys --------------------------------------------------------------------

export const SETTING_KEYS = {
  brandName: "brand_name",
  logoPath: "logo_path",
  whatsappNumber: "whatsapp_number",
  phone: "phone",
  email: "email",
  address: "address",
  officeHours: "office_hours",
  social: "social_links",
  enabledPropertyTypes: "enabled_property_types",
  heroTitle: "hero_title",
  heroSubtitle: "hero_subtitle",
  gaId: "ga_id",
} as const satisfies Record<keyof SiteSettings, string>;

/** Form output -> rows to upsert (key, JSON value). */
export function settingsToRows(v: SiteSettingsFormOutput): { key: string; value: unknown }[] {
  return [
    { key: SETTING_KEYS.brandName, value: v.brandName },
    { key: SETTING_KEYS.whatsappNumber, value: v.whatsappNumber },
    { key: SETTING_KEYS.phone, value: v.phone },
    { key: SETTING_KEYS.email, value: v.email },
    { key: SETTING_KEYS.address, value: v.address },
    { key: SETTING_KEYS.officeHours, value: v.officeHours },
    {
      key: SETTING_KEYS.social,
      value: { instagram: v.instagram, facebook: v.facebook, tiktok: v.tiktok, youtube: v.youtube },
    },
    { key: SETTING_KEYS.enabledPropertyTypes, value: v.enabledPropertyTypes },
    { key: SETTING_KEYS.heroTitle, value: v.heroTitle },
    { key: SETTING_KEYS.heroSubtitle, value: v.heroSubtitle },
    { key: SETTING_KEYS.gaId, value: v.gaId },
  ];
}

const nullableString = (max: number) => z.string().max(max).nullable();
const storedSchemas: { [K in keyof SiteSettings]: z.ZodType<SiteSettings[K]> } = {
  brandName: z.string().trim().min(2).max(60),
  logoPath: z
    .string()
    .regex(/^site\/[a-z0-9-]+\.(png|jpg|webp)$/)
    .nullable(),
  whatsappNumber: z.string().regex(WA_RE),
  phone: z.string().regex(WA_RE).nullable(),
  email: z.email().nullable(),
  address: nullableString(300),
  officeHours: nullableString(120),
  social: z.object({
    instagram: z
      .url({ protocol: /^https$/ })
      .nullable()
      .catch(null),
    facebook: z
      .url({ protocol: /^https$/ })
      .nullable()
      .catch(null),
    tiktok: z
      .url({ protocol: /^https$/ })
      .nullable()
      .catch(null),
    youtube: z
      .url({ protocol: /^https$/ })
      .nullable()
      .catch(null),
  }),
  enabledPropertyTypes: z
    .array(z.string())
    .transform((codes) => CONFIGURABLE_TYPES.filter((c) => codes.includes(c)))
    .refine((codes) => codes.length > 0)
    .nullable(),
  heroTitle: z.string().trim().min(5).max(90),
  heroSubtitle: z.string().trim().min(10).max(200),
  gaId: z.string().regex(GA_RE).nullable(),
};

/** Stored rows -> settings; missing or invalid values keep their default. */
export function mergeSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const out = { ...DEFAULT_SITE_SETTINGS, social: { ...DEFAULT_SITE_SETTINGS.social } };
  for (const field of Object.keys(SETTING_KEYS) as (keyof SiteSettings)[]) {
    const key = SETTING_KEYS[field];
    if (!byKey.has(key)) continue;
    const parsed = storedSchemas[field].safeParse(byKey.get(key));
    if (parsed.success) (out as Record<string, unknown>)[field] = parsed.data;
  }
  return out;
}

/** Settings -> the values the admin form starts with. */
export function settingsFormValues(
  s: SiteSettings,
  envTypes: PropertyTypeCode[],
): SiteSettingsFormValues {
  return {
    brandName: s.brandName,
    whatsappNumber: s.whatsappNumber,
    phone: s.phone ?? "",
    email: s.email ?? "",
    address: s.address ?? "",
    officeHours: s.officeHours ?? "",
    instagram: s.social.instagram ?? "",
    facebook: s.social.facebook ?? "",
    tiktok: s.social.tiktok ?? "",
    youtube: s.social.youtube ?? "",
    enabledPropertyTypes: s.enabledPropertyTypes ?? envTypes,
    heroTitle: s.heroTitle,
    heroSubtitle: s.heroSubtitle,
    gaId: s.gaId ?? "",
  };
}
