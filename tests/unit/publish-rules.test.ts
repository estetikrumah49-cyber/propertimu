import { describe, expect, it } from "vitest";
import {
  allowedNextStatuses,
  closedStatusFor,
  isPublicStatus,
  missingPublishRequirements,
  type PublishCheckInput,
} from "@/lib/publish-rules";

const complete: PublishCheckInput = {
  title: "Rumah 2 lantai",
  type: "rumah",
  listingMode: "jual",
  price: BigInt(850_000_000),
  city: "Kota Depok",
  photoCount: 3,
  latitude: -6.39,
  longitude: 106.82,
};

describe("missingPublishRequirements", () => {
  it("is empty for a complete listing", () => {
    expect(missingPublishRequirements(complete)).toEqual([]);
  });

  it("lists every missing requirement (FR-13)", () => {
    expect(
      missingPublishRequirements({
        ...complete,
        title: "  ",
        price: 0,
        city: "",
        photoCount: 0,
        latitude: null,
      }),
    ).toEqual(["Judul", "Harga", "Kota/kabupaten", "Minimal 1 foto", "Titik lokasi di peta"]);
  });
});

describe("status flow (FR-16)", () => {
  it("uses sold for sale and rented for rent", () => {
    expect(closedStatusFor("jual")).toBe("sold");
    expect(closedStatusFor("sewa")).toBe("rented");
    expect(allowedNextStatuses("published", "jual")).toContain("sold");
    expect(allowedNextStatuses("published", "jual")).not.toContain("rented");
    expect(allowedNextStatuses("negotiating", "sewa")).toContain("rented");
  });

  it("lets a draft only go public or to the archive, and the archive only back to draft", () => {
    expect(allowedNextStatuses("draft", "jual")).toEqual(["published", "archived"]);
    expect(allowedNextStatuses("archived", "sewa")).toEqual(["draft"]);
  });

  it("can reopen a closed listing", () => {
    expect(allowedNextStatuses("sold", "jual")).toEqual(["published", "negotiating", "archived"]);
  });

  it("treats sold/rented as public, draft/archived as hidden", () => {
    expect(
      ["published", "negotiating", "sold", "rented"].every((s) => isPublicStatus(s as never)),
    ).toBe(true);
    expect(isPublicStatus("draft")).toBe(false);
    expect(isPublicStatus("archived")).toBe(false);
  });
});
