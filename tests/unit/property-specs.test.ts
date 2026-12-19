import { describe, expect, it } from "vitest";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { describeSpecs } from "@/lib/property-specs";

describe("describeSpecs", () => {
  it("lists common columns and labelled attributes, skipping empty ones", () => {
    const rows = describeSpecs(PROPERTY_TYPE_REGISTRY.kos!, {
      landAreaM2: null,
      buildingAreaM2: null,
      bedrooms: null,
      bathrooms: null,
      certificate: null,
      attributes: { gender: "putri", ac: true, wifi: false, room_size_m2: 12.5, unknown: "x" },
    });
    expect(rows).toEqual(
      expect.arrayContaining([
        { label: "Khusus", value: "Putri" },
        { label: "AC", value: "Ya" },
        { label: "Wi-Fi", value: "Tidak" },
        { label: "Ukuran kamar", value: "12,5 m²" },
      ]),
    );
    expect(rows.some((r) => r.value === "x")).toBe(false);
  });

  it("formats areas and certificates for houses", () => {
    const rows = describeSpecs(PROPERTY_TYPE_REGISTRY.rumah!, {
      landAreaM2: 120,
      buildingAreaM2: 90.5,
      bedrooms: 3,
      bathrooms: 2,
      certificate: "shm",
      attributes: { year_built: 2015, electricity_watt: 2200 },
    });
    expect(rows).toEqual(
      expect.arrayContaining([
        { label: "Tahun dibangun", value: "2015" },
        { label: "Daya listrik", value: "2.200 watt" },
      ]),
    );
    expect(rows.slice(0, 5)).toEqual([
      { label: "Luas tanah", value: "120 m²" },
      { label: "Luas bangunan", value: "90,5 m²" },
      { label: "Kamar tidur", value: "3" },
      { label: "Kamar mandi", value: "2" },
      { label: "Sertifikat", value: expect.stringContaining("SHM") },
    ]);
  });
});
