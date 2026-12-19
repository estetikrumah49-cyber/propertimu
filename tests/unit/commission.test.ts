import { describe, expect, it } from "vitest";
import {
  buildCommissionCsv,
  commissionPeriods,
  computeCommissionAmount,
  parsePercent,
  toWibIsoDate,
  wibDate,
} from "@/lib/commission";
import { commissionFormSchema } from "@/lib/validators/commission";

describe("computeCommissionAmount", () => {
  it("uses exact integer math, rounding half up", () => {
    expect(computeCommissionAmount(BigInt(1_250_000_000), 2.5)).toBe(BigInt(31_250_000));
    expect(computeCommissionAmount(BigInt(999), 2.5)).toBe(BigInt(25)); // 24,975 -> 25
    expect(computeCommissionAmount(BigInt("9000000000000000"), 3)).toBe(BigInt("270000000000000"));
    expect(computeCommissionAmount(BigInt(1000), 0)).toBe(BigInt(0));
  });
});

describe("parsePercent", () => {
  it("accepts comma or dot and up to two decimals", () => {
    expect(parsePercent("2,5")).toBe(2.5);
    expect(parsePercent("2.75%")).toBe(2.75);
    expect(parsePercent("")).toBeNull();
    expect(parsePercent("2,555")).toBeNaN();
    expect(parsePercent("101")).toBeNaN();
    expect(parsePercent("-1")).toBeNaN();
  });
});

describe("WIB dates", () => {
  it("round-trips calendar days in Jakarta time", () => {
    const d = wibDate("2026-12-19")!;
    expect(d.toISOString()).toBe("2026-12-18T17:00:00.000Z");
    expect(toWibIsoDate(d)).toBe("2026-12-19");
    expect(wibDate("2026-02-30")).toBeNull();
  });

  it("builds month and year ranges in WIB", () => {
    // 31 Dec 2026, 23:30 WIB is still December.
    const p = commissionPeriods(new Date("2026-12-31T16:30:00Z"));
    expect(p.month.start.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(p.month.end.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(p.year.start.toISOString()).toBe("2025-12-31T17:00:00.000Z");
  });
});

describe("commissionFormSchema", () => {
  const base = {
    propertyId: "d8468fe5-edb2-4655-8183-6c50a48f7154",
    inquiryId: "",
    dealPrice: "1.000.000.000",
    commissionPercent: "2,5",
    commissionAmount: "",
    closedAt: "2026-12-01",
    status: "pending",
    notes: "",
  };

  it("computes the amount when it is left empty", () => {
    const r = commissionFormSchema.parse(base);
    expect(r.commissionAmount).toBe(BigInt(25_000_000));
    expect(r.inquiryId).toBeNull();
  });

  it("keeps a typed amount but never above the deal price", () => {
    expect(
      commissionFormSchema.parse({ ...base, commissionAmount: "20.000.000" }).commissionAmount,
    ).toBe(BigInt(20_000_000));
    expect(
      commissionFormSchema.safeParse({ ...base, commissionAmount: "2.000.000.000" }).success,
    ).toBe(false);
  });

  it("rejects missing price, bad percent and future dates", () => {
    expect(commissionFormSchema.safeParse({ ...base, dealPrice: "" }).success).toBe(false);
    expect(commissionFormSchema.safeParse({ ...base, commissionPercent: "abc" }).success).toBe(
      false,
    );
    expect(commissionFormSchema.safeParse({ ...base, closedAt: "2099-01-01" }).success).toBe(false);
  });
});

describe("buildCommissionCsv", () => {
  it("writes BOM, semicolons, comma decimals, and neutralises formulas", () => {
    const csv = buildCommissionCsv([
      {
        closedAt: wibDate("2026-12-01")!,
        propertyCode: "qe2kak6a",
        propertyTitle: 'Rumah "Asri"',
        leadName: "=HYPERLINK(1)",
        dealPrice: BigInt(1_000_000_000),
        commissionPercent: 2.5,
        commissionAmount: BigInt(25_000_000),
        status: "dibayar",
        notes: null,
      },
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const line = csv.split("\r\n")[1];
    expect(line).toBe(
      '2026-12-01;"qe2kak6a";"Rumah ""Asri""";"\'=HYPERLINK(1)";1000000000;2,5;25000000;"Dibayar";""',
    );
  });
});
