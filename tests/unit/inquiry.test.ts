import { describe, expect, it } from "vitest";
import { inquiryFormValues, inquirySchema } from "@/lib/validators/inquiry";

const base = {
  propertyId: "d8468fe5-edb2-4655-8183-6c50a48f7154",
  name: "  Budi  ",
  phone: "0812-3456-7890",
  email: "",
  message: "Apakah rumah ini masih tersedia?",
  consent: true,
};

describe("inquirySchema", () => {
  it("normalises phone, trims name and turns empty email into null", () => {
    const r = inquirySchema.parse(base);
    expect(r).toMatchObject({ name: "Budi", phone: "6281234567890", email: null });
  });

  it("lowercases a given email and rejects invalid ones", () => {
    expect(inquirySchema.parse({ ...base, email: "Budi@Mail.COM" }).email).toBe("budi@mail.com");
    expect(inquirySchema.safeParse({ ...base, email: "bukan-email" }).success).toBe(false);
  });

  it("requires consent, a valid phone and a real message", () => {
    expect(inquirySchema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, phone: "12345" }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, message: "halo" }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, message: "x".repeat(1001) }).success).toBe(false);
  });
});

describe("inquiryFormValues", () => {
  it("reads checkbox and honeypot fields", () => {
    const fd = new FormData();
    fd.set("name", "Budi");
    fd.set("consent", "on");
    fd.set("website", "spam.example");
    const v = inquiryFormValues(fd);
    expect(v.consent).toBe(true);
    expect(v.honeypot).toBe("spam.example");
    expect(inquiryFormValues(new FormData()).consent).toBe(false);
  });
});
