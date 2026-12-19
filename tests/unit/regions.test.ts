import { describe, expect, it } from "vitest";
import {
  cityDisplayName,
  cityFromSlug,
  citySlug,
  findRegionError,
  listDistricts,
  listProvinceOptions,
} from "@/lib/regions";

describe("regions", () => {
  it("lists all provinces with cities and capital coordinates", () => {
    const provinces = listProvinceOptions();
    expect(provinces).toHaveLength(38);
    expect(provinces.reduce((n, p) => n + p.cities.length, 0)).toBe(514);
    const jabar = provinces.find((p) => p.name === "Jawa Barat");
    expect(jabar?.cities.map((c) => c.name)).toEqual(
      expect.arrayContaining(["Kota Depok", "Kota Bogor", "Kabupaten Bogor"]),
    );
    expect(provinces.find((p) => p.name === "DKI Jakarta")?.cities.map((c) => c.name)).toContain(
      "Jakarta Selatan",
    );
  });

  it("lists districts of a city", () => {
    expect(listDistricts("Jawa Barat", "Kota Depok")).toContain("Pancoran Mas");
    expect(listDistricts("Banten", "Kota Depok")).toBeNull();
  });

  it("validates the province → city → district chain", () => {
    const ok = { province: "Jawa Barat", city: "Kota Depok", district: "Beji" };
    expect(findRegionError(ok)).toBeNull();
    expect(findRegionError({ province: "", city: "", district: "" })).toBeNull();
    expect(findRegionError({ ...ok, city: "", district: "" })).toBeNull();
    expect(findRegionError({ ...ok, province: "Jabar" })?.field).toBe("province");
    expect(findRegionError({ ...ok, province: "Banten" })?.field).toBe("city");
    expect(findRegionError({ ...ok, district: "Serpong" })?.field).toBe("district");
  });
});

describe("city slugs (PRD 10.1)", () => {
  it("drops the Kota prefix and keeps Kabupaten only when a Kota has the same name", () => {
    expect(citySlug("Kota Depok")).toBe("depok");
    expect(citySlug("Kota Bogor")).toBe("bogor");
    expect(citySlug("Kabupaten Bogor")).toBe("kabupaten-bogor");
    expect(citySlug("Kabupaten Sleman")).toBe("sleman");
    expect(citySlug("Jakarta Selatan")).toBe("jakarta-selatan");
  });

  it("maps slugs back to the stored city name", () => {
    expect(cityFromSlug("depok")).toBe("Kota Depok");
    expect(cityFromSlug("kabupaten-bogor")).toBe("Kabupaten Bogor");
    expect(cityFromSlug("tidak-ada")).toBeNull();
  });

  it("is unique for every official city", () => {
    const names = listProvinceOptions().flatMap((p) => p.cities.map((c) => c.name));
    const slugs = new Set(names.map(citySlug));
    expect(slugs.size).toBe(names.length);
    for (const name of names) expect(cityFromSlug(citySlug(name))).toBe(name);
  });

  it("shortens names for display", () => {
    expect(cityDisplayName("Kota Depok")).toBe("Depok");
    expect(cityDisplayName("Kabupaten Bogor")).toBe("Kabupaten Bogor");
  });
});

describe("matchCity", () => {
  it("matches official names and loose input", async () => {
    const { matchCity } = await import("@/lib/regions");
    expect(matchCity("Kota Depok")).toEqual({ province: "Jawa Barat", city: "Kota Depok" });
    expect(matchCity("  depok ")?.city).toBe("Kota Depok");
    expect(matchCity("Kab. Bogor")?.city).toBe("Kabupaten Bogor");
    expect(matchCity("kota bogor")?.city).toBe("Kota Bogor");
  });

  it("returns null for ambiguous or unknown names", async () => {
    const { matchCity } = await import("@/lib/regions");
    expect(matchCity("Bogor")).toBeNull();
    expect(matchCity("Atlantis")).toBeNull();
    expect(matchCity("")).toBeNull();
  });
});
