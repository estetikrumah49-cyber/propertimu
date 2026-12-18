import { describe, expect, it } from "vitest";
import {
  emptyPropertyForm,
  parseIdNumber,
  propertyFormSchema,
  toPropertyFormValues,
  type PropertyFormValues,
} from "@/lib/validators/property-form";

const rumah = (over: Partial<PropertyFormValues> = {}): PropertyFormValues => ({
  ...emptyPropertyForm("rumah"),
  title: "Rumah 2 lantai dekat stasiun",
  ...over,
});

function errorsOf(values: PropertyFormValues) {
  const r = propertyFormSchema.safeParse(values);
  if (r.success) return {};
  return Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
}

describe("parseIdNumber", () => {
  it("reads Indonesian notation", () => {
    expect(parseIdNumber("120")).toBe(120);
    expect(parseIdNumber("120,5")).toBe(120.5);
    expect(parseIdNumber("1.500")).toBe(1500);
    expect(parseIdNumber(" 2.200 ")).toBe(2200);
    expect(parseIdNumber("abc")).toBeNaN();
    expect(parseIdNumber("1,2,3")).toBeNaN();
  });
});

describe("propertyFormSchema", () => {
  it("defaults to a valid empty draft once a title exists", () => {
    const r = propertyFormSchema.parse(rumah());
    expect(r).toMatchObject({
      type: "rumah",
      listingMode: "jual",
      pricePeriod: "sekali",
      price: 0,
    });
    expect(r.attributes).toEqual({});
    expect(r.assignedToId).toBeNull();
  });

  it("requires a title", () => {
    expect(errorsOf(rumah({ title: "  " }))).toHaveProperty("title");
  });

  it("converts numbers, booleans, and facilities", () => {
    const r = propertyFormSchema.parse(
      rumah({
        price: "1250000000",
        landAreaM2: "120,5",
        bedrooms: "3",
        certificate: "shm",
        facilities: "Dekat stasiun\n\n Taman \nDekat stasiun",
        attributes: { electricity_watt: "2.200", kpr_available: "true", furnished: "semi" },
      }),
    );
    expect(r.price).toBe(1_250_000_000);
    expect(r.landAreaM2).toBe(120.5);
    expect(r.bedrooms).toBe(3);
    expect(r.facilities).toEqual(["Dekat stasiun", "Taman"]);
    expect(r.attributes).toEqual({
      electricity_watt: 2200,
      kpr_available: true,
      furnished: "semi",
    });
  });

  it("rejects bad numbers with field paths", () => {
    const e = errorsOf(
      rumah({
        price: "12a",
        bedrooms: "2,5",
        landAreaM2: "0",
        attributes: { year_built: "1800", furnished: "mewah" },
      }),
    );
    expect(Object.keys(e).sort()).toEqual(
      ["attributes.furnished", "attributes.year_built", "bedrooms", "landAreaM2", "price"].sort(),
    );
  });

  it("enforces modes and price periods from the registry", () => {
    expect(
      errorsOf({ ...emptyPropertyForm("kos"), title: "Kos putri", listingMode: "jual" }),
    ).toHaveProperty("listingMode");
    expect(errorsOf(rumah({ pricePeriod: "bulanan" }))).toHaveProperty("pricePeriod");
  });

  it("enforces required type attributes and cross-field rules", () => {
    const kos = { ...emptyPropertyForm("kos"), title: "Kos putri dekat kampus" };
    expect(errorsOf(kos)["attributes.gender"]).toBe("Khusus wajib diisi");
    const e = errorsOf({
      ...kos,
      attributes: { gender: "putri", total_rooms: "5", available_rooms: "7" },
    });
    expect(e).toHaveProperty("attributes.available_rooms");
  });

  it("drops attributes and common fields that do not belong to the type", () => {
    const r = propertyFormSchema.parse({
      ...emptyPropertyForm("kos"),
      title: "Kos campur murah",
      bedrooms: "3",
      certificate: "shm",
      attributes: { gender: "campur", carports: "2" },
    });
    expect(r.bedrooms).toBeNull();
    expect(r.certificate).toBeNull();
    expect(r.attributes).toEqual({ gender: "campur" });
  });

  it("round-trips a stored listing", () => {
    const values = toPropertyFormValues({
      title: "Rumah contoh",
      description: "",
      listingMode: "jual",
      type: "rumah",
      pricePeriod: "sekali",
      price: BigInt(875_000_000),
      priceNegotiable: true,
      assignedToId: null,
      landAreaM2: { toString: () => "90.5" },
      buildingAreaM2: null,
      bedrooms: 2,
      bathrooms: null,
      certificate: "shm",
      facilities: ["One gate"],
      attributes: { year_built: 2015, kpr_available: false, water_source: "pdam" },
    });
    expect(values.landAreaM2).toBe("90,5");
    expect(values.attributes.year_built).toBe("2015");
    const r = propertyFormSchema.parse(values);
    expect(r.landAreaM2).toBe(90.5);
    expect(r.price).toBe(875_000_000);
    expect(r.attributes).toEqual({ year_built: 2015, kpr_available: false, water_source: "pdam" });
  });
});
