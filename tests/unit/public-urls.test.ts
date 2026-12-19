import { describe, expect, it } from "vitest";
import { listingPath, propertyPath } from "@/lib/public-urls";

describe("public URLs (PRD 10.1)", () => {
  it("builds list paths", () => {
    expect(listingPath("jual")).toBe("/dijual");
    expect(listingPath("sewa", "kos")).toBe("/disewa/kos");
    expect(listingPath("jual", "rumah", "depok")).toBe("/dijual/rumah/depok");
    expect(listingPath("jual", undefined, "depok")).toBe("/dijual");
  });

  it("builds detail paths", () => {
    expect(
      propertyPath({
        listingMode: "jual",
        type: "rumah",
        citySlug: "depok",
        slug: "rumah-a1b2c3d4",
      }),
    ).toBe("/dijual/rumah/depok/rumah-a1b2c3d4");
  });
});
