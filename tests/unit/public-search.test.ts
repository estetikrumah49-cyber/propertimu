import { describe, expect, it } from "vitest";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import {
  COMMON_KEYS,
  activeFilterCount,
  parsePublicSearchQuery,
  publicSearchHref,
} from "@/lib/validators/public-search";

const kos = PROPERTY_TYPE_REGISTRY.kos!;
const rumah = PROPERTY_TYPE_REGISTRY.rumah!;

describe("parsePublicSearchQuery", () => {
  it("uses defaults for an empty query", () => {
    const q = parsePublicSearchQuery({});
    expect(q.urut).toBe("terbaru");
    expect(q.hal).toBe(1);
    expect(activeFilterCount(q)).toBe(0);
  });

  it("parses numbers with thousand dots and drops junk", () => {
    const q = parsePublicSearchQuery({
      hmin: "500.000.000",
      hmax: "abc",
      kt: "3",
      km: "-1",
      lt: "",
    });
    expect(q.hmin).toBe(500_000_000);
    expect(q.hmax).toBeUndefined();
    expect(q.kt).toBe(3);
    expect(q.km).toBeUndefined();
    expect(q.lt).toBeUndefined();
  });

  it("swaps a reversed price range", () => {
    const q = parsePublicSearchQuery({ hmin: "900", hmax: "100" });
    expect([q.hmin, q.hmax]).toEqual([100, 900]);
  });

  it("ignores invalid enums, pages and city slugs", () => {
    const q = parsePublicSearchQuery({
      urut: "acak",
      hal: "0",
      sertifikat: "palsu",
      kota: "Depok!",
    });
    expect(q.urut).toBe("terbaru");
    expect(q.hal).toBe(1);
    expect(q.sertifikat).toBeUndefined();
    expect(q.kota).toBeUndefined();
  });

  it("only keeps attribute filters of the chosen type with valid values", () => {
    const q = parsePublicSearchQuery(
      { gender: "putri", ac: "ya", wifi: "tidak", kpr_available: "ya" },
      kos,
    );
    expect(q.attrs).toEqual({ gender: "putri", ac: true });
    expect(parsePublicSearchQuery({ gender: "alien" }, kos).attrs).toEqual({});
    expect(parsePublicSearchQuery({ gender: "putri" }).attrs).toEqual({});
  });

  it("never lets attribute keys collide with common keys", () => {
    for (const def of Object.values(PROPERTY_TYPE_REGISTRY)) {
      for (const f of def!.filters) expect(COMMON_KEYS).not.toContain(f.field);
    }
  });
});

describe("publicSearchHref", () => {
  it("keeps filters, drops defaults", () => {
    const q = parsePublicSearchQuery(
      { hmin: "100000000", kpr_available: "ya", urut: "harga-terendah", hal: "3" },
      rumah,
    );
    expect(publicSearchHref("/dijual/rumah", q)).toBe(
      "/dijual/rumah?hmin=100000000&kpr_available=ya&urut=harga-terendah&hal=3",
    );
    expect(publicSearchHref("/dijual/rumah", q, { urut: "terbaru", hal: 1 })).toBe(
      "/dijual/rumah?hmin=100000000&kpr_available=ya",
    );
    expect(publicSearchHref("/disewa", parsePublicSearchQuery({}))).toBe("/disewa");
  });
});
