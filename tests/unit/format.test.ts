import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  formatArea,
  formatPrice,
  formatPriceFull,
  normalizePhone,
  pricePerM2,
} from "@/lib/format";

describe("formatPrice", () => {
  it("matches the PRD section 7 examples", () => {
    expect(formatPrice(850_000, "bulanan")).toBe("Rp 850 Ribu / bulan");
    expect(formatPrice(2_500_000, "bulanan")).toBe("Rp 2,5 Juta / bulan");
    expect(formatPrice(850_000_000, "sekali")).toBe("Rp 850 Juta");
    expect(formatPrice(1_250_000_000, "sekali")).toBe("Rp 1,25 Miliar");
  });

  it("defaults to a one-time price", () => {
    expect(formatPrice(1_000_000_000)).toBe("Rp 1 Miliar");
  });

  it("supports daily and yearly periods", () => {
    expect(formatPrice(350_000, "harian")).toBe("Rp 350 Ribu / hari");
    expect(formatPrice(30_000_000, "tahunan")).toBe("Rp 30 Juta / tahun");
  });

  it("truncates instead of rounding up", () => {
    expect(formatPrice(999_999_999)).toBe("Rp 999,99 Juta");
    expect(formatPrice(1_259_000_000)).toBe("Rp 1,25 Miliar");
  });

  it("handles small amounts and BigInt", () => {
    expect(formatPrice(500)).toBe("Rp 500");
    expect(formatPrice(BigInt(1_250_000_000))).toBe("Rp 1,25 Miliar");
  });
});

describe("formatPriceFull", () => {
  it("uses dot thousand separators", () => {
    expect(formatPriceFull(1_250_000_000)).toBe("Rp 1.250.000.000");
    expect(formatPriceFull(BigInt(850_000))).toBe("Rp 850.000");
  });
});

describe("formatArea", () => {
  it("formats square meters", () => {
    expect(formatArea(120)).toBe("120 m²");
    expect(formatArea(1500)).toBe("1.500 m²");
    expect(formatArea(72.5)).toBe("72,5 m²");
  });
});

describe("normalizePhone", () => {
  it("converts local format to 62", () => {
    expect(normalizePhone("0812-3456 789")).toBe("628123456789");
  });

  it("keeps an existing country code and strips symbols", () => {
    expect(normalizePhone("+62 812-3456-789")).toBe("628123456789");
    expect(normalizePhone("(62) 812 3456 789")).toBe("628123456789");
  });

  it("adds the country code to a bare mobile number", () => {
    expect(normalizePhone("8123456789")).toBe("628123456789");
  });
});

describe("buildWhatsAppUrl", () => {
  it("normalizes the number and encodes the message", () => {
    expect(buildWhatsAppUrl("0812 3456 789", 'Halo, "Rumah A" masih ada?')).toBe(
      "https://wa.me/628123456789?text=Halo%2C%20%22Rumah%20A%22%20masih%20ada%3F",
    );
  });

  it("omits the text param without a message", () => {
    expect(buildWhatsAppUrl("6281234567890")).toBe("https://wa.me/6281234567890");
  });
});

describe("pricePerM2", () => {
  it("divides price by area", () => {
    expect(pricePerM2(600_000_000, 200)).toBe(3_000_000);
    expect(pricePerM2(BigInt(1_000_000_000), 300)).toBe(3_333_333);
  });

  it("returns null without a usable area", () => {
    expect(pricePerM2(600_000_000, 0)).toBeNull();
    expect(pricePerM2(600_000_000, null)).toBeNull();
  });
});
