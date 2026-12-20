import { describe, expect, it } from "vitest";
import {
  breadcrumbJsonLd,
  hasQuery,
  jsonLdString,
  listingJsonLd,
  metaDescription,
  pageMetadata,
} from "@/lib/seo";

describe("metaDescription", () => {
  it("collapses whitespace and cuts on a word boundary", () => {
    expect(metaDescription("  Rumah\n\n2 lantai  ")).toBe("Rumah 2 lantai");
    const long = "kata ".repeat(60);
    const out = metaDescription(long, 50);
    expect(out.length).toBeLessThanOrEqual(50);
    expect(out.endsWith("kata…")).toBe(true);
  });
});

describe("pageMetadata", () => {
  it("sets canonical, Open Graph and Twitter, and noindex on request", () => {
    const m = pageMetadata({
      title: "Rumah",
      description: "d",
      path: "/dijual/rumah",
      image: { url: "https://x/y.webp", alt: "a" },
      noindex: true,
    });
    expect(m.alternates?.canonical).toBe("/dijual/rumah");
    expect(m.openGraph).toMatchObject({ url: "/dijual/rumah", locale: "id_ID" });
    expect(m.twitter).toMatchObject({ card: "summary_large_image" });
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(pageMetadata({ title: "a", description: "b", path: "/" }).robots).toBeUndefined();
  });
});

describe("hasQuery", () => {
  it("is true for any non-empty search parameter", () => {
    expect(hasQuery({})).toBe(false);
    expect(hasQuery({ q: "", kt: undefined })).toBe(false);
    expect(hasQuery({ hal: "2" })).toBe(true);
    expect(hasQuery({ f: ["a"] })).toBe(true);
  });
});

describe("JSON-LD", () => {
  it("escapes characters that could close the script tag", () => {
    const s = jsonLdString({ name: "</script><script>alert(1)</script>" });
    expect(s).not.toContain("</script>");
    expect(JSON.parse(s).name).toBe("</script><script>alert(1)</script>");
  });

  it("describes a rental listing with price unit and city only", () => {
    const ld = listingJsonLd({
      title: "Kos Putri",
      description: "Dekat kampus",
      path: "/disewa/kos/depok/kos-putri-abc12345",
      images: ["https://img/1.webp"],
      price: 1_500_000,
      pricePeriod: "bulanan",
      listingMode: "sewa",
      closed: false,
      district: "Beji",
      city: "Kota Depok",
      province: "Jawa Barat",
      publishedAt: "2026-12-01T00:00:00.000Z",
      brandName: "Darsatara",
    });
    expect(ld["@type"]).toBe("RealEstateListing");
    expect(ld.offers.priceCurrency).toBe("IDR");
    expect(ld.offers.priceSpecification?.unitCode).toBe("MON");
    expect(ld.offers.availability).toBe("https://schema.org/InStock");
    expect(ld.contentLocation.address).toMatchObject({
      addressLocality: "Kota Depok",
      addressCountry: "ID",
    });
    expect(JSON.stringify(ld)).not.toMatch(/latitude|longitude|geo/);
    const crumbs = breadcrumbJsonLd([{ name: "Beranda", path: "/" }]);
    expect(crumbs.itemListElement[0]).toMatchObject({
      position: 1,
      item: expect.stringMatching(/\/$/),
    });
  });
});

import { formatPhoneDisplay } from "@/lib/format";
describe("formatPhoneDisplay", () => {
  it("groups Indonesian numbers", () => {
    expect(formatPhoneDisplay("6282143632347")).toBe("+62 821-4363-2347");
    expect(formatPhoneDisplay("abc")).toBe("abc");
  });
});

import { errorSummary } from "@/lib/log";
describe("errorSummary", () => {
  it("keeps the error kind but drops personal data", () => {
    const e = Object.assign(
      new Error(
        '\nInvalid `prisma.inquiry.create()` invocation:\n{ phone: "6281234567890", message: "rahasia" }',
      ),
      { code: "P2009" },
    );
    expect(errorSummary(e)).toBe("Error P2009 Invalid `prisma.inquiry.create()` invocation:");
    expect(errorSummary(new Error("Nomor 6281234567890 gagal"))).toBe("Error Nomor #### gagal");
  });
});

import { googleSiteVerification } from "@/lib/seo";
describe("googleSiteVerification", () => {
  const token = "AbCdEf0123456789_-xyzAbCdEf0123456789";
  it("accepts the bare token or the whole meta tag", () => {
    expect(googleSiteVerification(` ${token} `)).toBe(token);
    expect(
      googleSiteVerification(`<meta name="google-site-verification" content="${token}" />`),
    ).toBe(token);
  });
  it("ignores empty or malformed values", () => {
    expect(googleSiteVerification(undefined)).toBeUndefined();
    expect(googleSiteVerification("")).toBeUndefined();
    expect(googleSiteVerification('abc"><script>')).toBeUndefined();
  });
});

import { hideTestFixtures } from "@/lib/test-fixtures";
describe("hideTestFixtures", () => {
  it("hides [E2E] listings unless the test server flag is set", () => {
    expect(hideTestFixtures(undefined)).toEqual({ NOT: { title: { startsWith: "[E2E]" } } });
    expect(hideTestFixtures("0")).toEqual({ NOT: { title: { startsWith: "[E2E]" } } });
    expect(hideTestFixtures("1")).toEqual({});
  });
});
