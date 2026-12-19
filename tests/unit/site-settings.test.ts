import { describe, expect, it } from "vitest";
import {
  DEFAULT_SITE_SETTINGS,
  SETTING_KEYS,
  mergeSettings,
  settingsFormValues,
  settingsToRows,
  siteSettingsFormSchema,
  type SiteSettingsFormValues,
} from "@/lib/site-settings";
import { staffCreateSchema, staffUpdateSchema } from "@/lib/validators/staff";
import { safeAdminPath } from "@/lib/admin-paths";

const form = (over: Partial<SiteSettingsFormValues> = {}): SiteSettingsFormValues => ({
  ...settingsFormValues(DEFAULT_SITE_SETTINGS, ["rumah", "kos"]),
  ...over,
});

describe("siteSettingsFormSchema", () => {
  it("normalises phone numbers, socials and GA id", () => {
    const r = siteSettingsFormSchema.parse(
      form({
        whatsappNumber: "0812-3456-7890",
        phone: "",
        instagram: "instagram.com/darsatara",
        youtube: "",
        gaId: "g-abc123xyz",
        enabledPropertyTypes: ["kos", "rumah", "villa", "xx"],
      }),
    );
    expect(r.whatsappNumber).toBe("6281234567890");
    expect(r.phone).toBeNull();
    expect(r.instagram).toBe("https://instagram.com/darsatara");
    expect(r.youtube).toBeNull();
    expect(r.gaId).toBe("G-ABC123XYZ");
    // canonical order; codes without a registry definition are dropped
    expect(r.enabledPropertyTypes).toEqual(["rumah", "kos"]);
  });

  it("rejects bad values per field", () => {
    const r = siteSettingsFormSchema.safeParse(
      form({
        brandName: "",
        whatsappNumber: "123",
        email: "bukan-email",
        facebook: "https://evil.example/facebook.com",
        tiktok: "javascript:alert(1)",
        enabledPropertyTypes: [],
        gaId: "UA-1234",
      }),
    );
    expect(r.success).toBe(false);
    const paths = new Set(r.error!.issues.map((i) => i.path[0]));
    for (const f of [
      "brandName",
      "whatsappNumber",
      "email",
      "facebook",
      "tiktok",
      "enabledPropertyTypes",
      "gaId",
    ]) {
      expect(paths.has(f)).toBe(true);
    }
  });
});

describe("mergeSettings", () => {
  it("round-trips saved values and ignores invalid or unknown rows", () => {
    const saved = siteSettingsFormSchema.parse(
      form({ brandName: "Brand Baru", facebook: "fb.com/x" }),
    );
    const rows = [
      ...settingsToRows(saved),
      { key: SETTING_KEYS.whatsappNumber, value: "not-a-number" },
      { key: "unknown_key", value: 1 },
    ].filter((r, i, all) => all.findLastIndex((x) => x.key === r.key) === i);
    const s = mergeSettings(rows);
    expect(s.brandName).toBe("Brand Baru");
    expect(s.social.facebook).toBe("https://fb.com/x");
    expect(s.whatsappNumber).toBe(DEFAULT_SITE_SETTINGS.whatsappNumber);
    expect(s.enabledPropertyTypes).toEqual(["rumah", "kos"]);
  });

  it("uses defaults when nothing is stored", () => {
    expect(mergeSettings([])).toEqual(DEFAULT_SITE_SETTINGS);
    expect(
      mergeSettings([{ key: SETTING_KEYS.logoPath, value: "../../etc/passwd" }]).logoPath,
    ).toBeNull();
  });
});

describe("staff schemas", () => {
  it("normalises and validates", () => {
    const r = staffCreateSchema.parse({
      fullName: " Budi ",
      email: "Budi@Contoh.ID ",
      phoneWa: "0812 1111 2222",
      role: "staff",
    });
    expect(r).toEqual({
      fullName: "Budi",
      email: "budi@contoh.id",
      phoneWa: "6281211112222",
      role: "staff",
    });
    expect(
      staffUpdateSchema.parse({ fullName: "Budi", phoneWa: "", role: "admin" }).phoneWa,
    ).toBeNull();
    expect(
      staffUpdateSchema.safeParse({ fullName: "B", phoneWa: "12", role: "owner" }).success,
    ).toBe(false);
  });

  it("never redirects back to the password page after login", () => {
    expect(safeAdminPath("/admin/atur-password")).toBe("/admin");
  });
});
