import { describe, expect, it } from "vitest";
import { findRegionError, listDistricts, listProvinceOptions } from "@/lib/regions";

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
