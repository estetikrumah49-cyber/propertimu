import { describe, expect, it } from "vitest";
import { listingContactNumber, listingWhatsAppUrl } from "@/lib/contact";
import { siteConfig } from "@/lib/site-config";

describe("listingContactNumber", () => {
  it("uses the active assigned staff number, normalised", () => {
    expect(
      listingContactNumber(
        { phoneWa: "0812-1111-2222", isActive: true },
        siteConfig.whatsappNumber,
      ),
    ).toBe("6281211112222");
  });

  it("falls back to the agency number", () => {
    expect(listingContactNumber(null, siteConfig.whatsappNumber)).toBe(siteConfig.whatsappNumber);
    expect(listingContactNumber({ phoneWa: null, isActive: true }, siteConfig.whatsappNumber)).toBe(
      siteConfig.whatsappNumber,
    );
    expect(
      listingContactNumber({ phoneWa: "081211112222", isActive: false }, siteConfig.whatsappNumber),
    ).toBe(siteConfig.whatsappNumber);
    expect(
      listingContactNumber({ phoneWa: "123", isActive: true }, siteConfig.whatsappNumber),
    ).toBe(siteConfig.whatsappNumber);
  });
});

describe("listingWhatsAppUrl", () => {
  it("builds the FR-04 message", () => {
    const url = new URL(listingWhatsAppUrl("6282143632347", "Rumah A", "https://x.id/a", false));
    expect(url.origin + url.pathname).toBe("https://wa.me/6282143632347");
    expect(url.searchParams.get("text")).toBe(
      'Halo, saya tertarik dengan properti "Rumah A" (https://x.id/a). Apakah masih tersedia?',
    );
  });

  it("asks for similar listings when the listing is closed", () => {
    const url = new URL(listingWhatsAppUrl("6282143632347", "Rumah A", "https://x.id/a", true));
    expect(url.searchParams.get("text")).toContain("properti serupa");
  });
});
