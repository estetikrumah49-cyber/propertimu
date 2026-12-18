import { describe, expect, it } from "vitest";
import {
  altTextSchema,
  fitWithin,
  moveItem,
  reorderPhotosSchema,
} from "@/lib/validators/property-photos";

const id = (n: number) => `3f0c7a52-1d2e-4b8a-9c41-6a2f5e7d9b${String(n).padStart(2, "0")}`;

describe("fitWithin", () => {
  it("scales the longest side down to 1600 px", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });

  it("never upscales small photos", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe("moveItem", () => {
  it("moves an item and keeps the rest in order", () => {
    expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });

  it("ignores out-of-range moves", () => {
    expect(moveItem(["a", "b"], 0, 5)).toEqual(["a", "b"]);
  });
});

describe("photo schemas", () => {
  it("rejects duplicate ids and too many photos in a reorder", () => {
    expect(
      reorderPhotosSchema.safeParse({ propertyId: id(0), photoIds: [id(1), id(2)] }).success,
    ).toBe(true);
    expect(
      reorderPhotosSchema.safeParse({ propertyId: id(0), photoIds: [id(1), id(1)] }).success,
    ).toBe(false);
    const many = Array.from({ length: 21 }, (_, i) => id(i + 1));
    expect(reorderPhotosSchema.safeParse({ propertyId: id(0), photoIds: many }).success).toBe(
      false,
    );
  });

  it("trims alt text and limits its length", () => {
    const ok = altTextSchema.parse({ propertyId: id(0), photoId: id(1), altText: "  Ruang tamu " });
    expect(ok.altText).toBe("Ruang tamu");
    expect(
      altTextSchema.safeParse({ propertyId: id(0), photoId: id(1), altText: "x".repeat(151) })
        .success,
    ).toBe(false);
  });
});
