import { describe, expect, it } from "vitest";
import { ownerSubmissionSchema } from "@/lib/validators/owner-submission";

const base = {
  name: "Ibu Sari",
  phone: "0812 3456 7890",
  email: "",
  type: "rumah",
  listingMode: "jual",
  city: " Kota Depok ",
  addressText: "",
  expectedPrice: "1.250.000.000",
  description: "",
  consent: true,
};

describe("ownerSubmissionSchema", () => {
  it("normalises phone and price, empties optional text to null", () => {
    const r = ownerSubmissionSchema.parse(base);
    expect(r).toMatchObject({
      phone: "6281234567890",
      city: "Kota Depok",
      expectedPrice: BigInt(1_250_000_000),
      email: null,
      addressText: null,
      description: null,
    });
    expect(ownerSubmissionSchema.parse({ ...base, expectedPrice: "" }).expectedPrice).toBeNull();
  });

  it("rejects a mode the type does not offer (kos is rent only)", () => {
    const r = ownerSubmissionSchema.safeParse({ ...base, type: "kos", listingMode: "jual" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["listingMode"]);
    expect(
      ownerSubmissionSchema.safeParse({ ...base, type: "kos", listingMode: "sewa" }).success,
    ).toBe(true);
  });

  it("requires consent, a known type and a city", () => {
    expect(ownerSubmissionSchema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(ownerSubmissionSchema.safeParse({ ...base, type: "kastil" }).success).toBe(false);
    expect(ownerSubmissionSchema.safeParse({ ...base, city: "" }).success).toBe(false);
  });
});

describe("ownerSubmissionSchema types", () => {
  it("reports types without a definition on the type field", () => {
    const r = ownerSubmissionSchema.safeParse({ ...base, type: "villa" });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(["type"]);
  });
});
