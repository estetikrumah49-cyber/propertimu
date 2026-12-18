import { describe, expect, it } from "vitest";
import {
  PROPERTY_TYPE_REGISTRY,
  filterFields,
  getPropertyTypeDefinition,
  resolvePropertyTypes,
  typesForMode,
} from "@/lib/property-types";
import { DEFAULT_ENABLED_PROPERTY_TYPES } from "@/lib/property-types/codes";

const defs = Object.values(PROPERTY_TYPE_REGISTRY);

describe("registry integrity", () => {
  it("defines every launch-default type", () => {
    expect(() => resolvePropertyTypes(DEFAULT_ENABLED_PROPERTY_TYPES)).not.toThrow();
  });

  it("fails fast on an enabled type without a definition", () => {
    expect(() => getPropertyTypeDefinition("villa")).toThrow(/villa/);
  });

  it.each(defs.map((d) => [d!.code, d!]))(
    "%s: keys unique, filters resolve, modes valid",
    (_, def) => {
      const keys = def.fields.map((f) => f.key);
      expect(new Set(keys).size).toBe(keys.length);
      expect(() => filterFields(def)).not.toThrow();
      for (const periods of Object.values(def.modes)) expect(periods.length).toBeGreaterThan(0);
      if (def.modes.jual) expect(def.modes.jual).toEqual(["sekali"]);
    },
  );

  it("accepts empty attributes unless a field is required", () => {
    for (const def of defs) {
      const required = def!.fields.some((f) => f.required);
      expect(def!.attributesSchema.safeParse({}).success).toBe(!required);
    }
  });
});

describe("attribute validation", () => {
  const rumah = getPropertyTypeDefinition("rumah");
  const kos = getPropertyTypeDefinition("kos");

  it("accepts valid rumah attributes", () => {
    const r = rumah.attributesSchema.safeParse({
      carports: 1,
      electricity_watt: 2200,
      water_source: "pdam",
      furnished: "semi",
      kpr_available: true,
    });
    expect(r.success).toBe(true);
  });

  it("rejects unknown keys, bad enums and wrong types", () => {
    expect(rumah.attributesSchema.safeParse({ pool: true }).success).toBe(false);
    expect(rumah.attributesSchema.safeParse({ water_source: "sungai" }).success).toBe(false);
    expect(rumah.attributesSchema.safeParse({ carports: 1.5 }).success).toBe(false);
    expect(rumah.attributesSchema.safeParse({ carports: "2" }).success).toBe(false);
  });

  it("enforces kos rules: gender required, available <= total", () => {
    expect(kos.attributesSchema.safeParse({ ac: true }).success).toBe(false);
    expect(
      kos.attributesSchema.safeParse({ gender: "putri", total_rooms: 10, available_rooms: 3 })
        .success,
    ).toBe(true);
    const bad = kos.attributesSchema.safeParse({
      gender: "putri",
      total_rooms: 5,
      available_rooms: 8,
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.path).toEqual(["available_rooms"]);
  });
});

describe("modes and spec summary", () => {
  it("splits types by listing mode", () => {
    const all = resolvePropertyTypes(DEFAULT_ENABLED_PROPERTY_TYPES);
    expect(typesForMode(all, "jual").map((d) => d.code)).toEqual(["rumah", "kavling"]);
    expect(typesForMode(all, "sewa").map((d) => d.code)).toEqual(["rumah", "kontrakan", "kos"]);
  });

  it("builds card chips per type", () => {
    expect(
      getPropertyTypeDefinition("rumah").specSummary({
        bedrooms: 3,
        bathrooms: 2,
        landAreaM2: 120,
        buildingAreaM2: 90,
        attributes: {},
      }),
    ).toEqual(["3 KT", "2 KM", "LT 120 m²", "LB 90 m²"]);

    expect(
      getPropertyTypeDefinition("kavling").specSummary({
        landAreaM2: 200,
        price: 600_000_000,
        attributes: {},
      }),
    ).toEqual(["LT 200 m²", "Rp 3 Juta/m²"]);

    expect(
      getPropertyTypeDefinition("kos").specSummary({
        attributes: { gender: "putri", bathroom: "dalam", ac: true, room_size_m2: 12 },
      }),
    ).toEqual(["Kos putri", "KM dalam", "AC", "12 m²"]);
  });
});
