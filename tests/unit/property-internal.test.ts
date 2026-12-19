import { describe, expect, it } from "vitest";
import {
  agreementFormSchema,
  cleanFileName,
  documentConfirmSchema,
  documentExtension,
  documentUploadRequestSchema,
  emptyAgreementForm,
  ownerFormSchema,
  parseIsoDate,
} from "@/lib/validators/property-internal";

const propertyId = "3f0c7a52-1d2e-4b8a-9c41-6a2f5e7d9b01";
const objectId = "9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d";

describe("ownerFormSchema", () => {
  it("normalizes the phone and empties optional fields to null", () => {
    const out = ownerFormSchema.parse({
      fullName: "  Budi Santoso ",
      phone: "0812-3456 7890",
      email: " Budi@Contoh.ID ",
      notes: "",
    });
    expect(out).toEqual({
      fullName: "Budi Santoso",
      phone: "6281234567890",
      email: "budi@contoh.id",
      notes: null,
    });
    expect(
      ownerFormSchema.parse({ fullName: "Budi", phone: "+62 812 3456 7890", email: "", notes: "" })
        .email,
    ).toBe(null);
  });

  it("rejects a missing name, a short phone and a bad email", () => {
    const r = ownerFormSchema.safeParse({ fullName: "B", phone: "0812", email: "x@", notes: "" });
    expect(r.success).toBe(false);
    const paths = r.error?.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["fullName", "phone", "email"]));
  });
});

describe("agreementFormSchema", () => {
  it("accepts an empty form as all-null", () => {
    expect(agreementFormSchema.parse(emptyAgreementForm)).toEqual({
      addressFull: null,
      minPrice: null,
      commissionPercent: null,
      agreementType: null,
      agreementStart: null,
      agreementEnd: null,
      internalNotes: null,
    });
  });

  it("parses rupiah, Indonesian decimals and dates", () => {
    const out = agreementFormSchema.parse({
      ...emptyAgreementForm,
      minPrice: "1.150.000.000",
      commissionPercent: "2,5",
      agreementType: "eksklusif",
      agreementStart: "2026-12-01",
      agreementEnd: "2027-06-01",
    });
    expect(out.minPrice).toBe(BigInt(1_150_000_000));
    expect(out.commissionPercent).toBe(2.5);
    expect(out.agreementType).toBe("eksklusif");
    expect(out.agreementStart?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("rejects out-of-range commission, too many decimals and reversed dates", () => {
    const issues = (values: Partial<typeof emptyAgreementForm>) =>
      agreementFormSchema
        .safeParse({ ...emptyAgreementForm, ...values })
        .error?.issues.map((i) => i.path[0]);
    expect(issues({ commissionPercent: "101" })).toEqual(["commissionPercent"]);
    expect(issues({ commissionPercent: "2,555" })).toEqual(["commissionPercent"]);
    expect(issues({ commissionPercent: "abc" })).toEqual(["commissionPercent"]);
    expect(issues({ agreementStart: "2027-01-02", agreementEnd: "2027-01-01" })).toEqual([
      "agreementEnd",
    ]);
    expect(issues({ agreementType: "lisan" as never })).toEqual(["agreementType"]);
  });
});

describe("parseIsoDate", () => {
  it("rejects impossible dates", () => {
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(parseIsoDate("19-12-2026")).toBeNull();
    expect(parseIsoDate("2028-02-29")?.toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });
});

describe("document inputs", () => {
  it("cleans file names", () => {
    expect(cleanFileName("C:\\fakepath\\Sertifikat <SHM>.pdf")).toBe("Sertifikat SHM.pdf");
    expect(cleanFileName("../../etc/passwd")).toBe("passwd");
    expect(cleanFileName("   ")).toBe("dokumen");
    const long = cleanFileName(`${"a".repeat(300)}.pdf`);
    expect(long).toHaveLength(150);
    expect(long.endsWith(".pdf")).toBe(true);
  });

  it("maps extensions", () => {
    expect(documentExtension("scan.JPEG")).toBe("jpg");
    expect(documentExtension("pbb.pdf")).toBe("pdf");
    expect(documentExtension("dok.docx")).toBeNull();
  });

  it("limits the size of an upload request", () => {
    const base = { propertyId, docType: "pbb", fileName: "pbb.pdf" };
    expect(documentUploadRequestSchema.safeParse({ ...base, size: 1024 }).success).toBe(true);
    expect(
      documentUploadRequestSchema.safeParse({ ...base, size: 10 * 1024 * 1024 + 1 }).success,
    ).toBe(false);
    expect(
      documentUploadRequestSchema.safeParse({ ...base, docType: "akta", size: 1 }).success,
    ).toBe(false);
  });

  it("only confirms paths inside the listing's own folder", () => {
    const base = { propertyId, docType: "ktp", fileName: "ktp.jpg" };
    expect(
      documentConfirmSchema.safeParse({ ...base, path: `${propertyId}/${objectId}.jpg` }).success,
    ).toBe(true);
    expect(
      documentConfirmSchema.safeParse({ ...base, path: `${objectId}/${objectId}.jpg` }).success,
    ).toBe(false);
    expect(
      documentConfirmSchema.safeParse({ ...base, path: `${propertyId}/../x/${objectId}.jpg` })
        .success,
    ).toBe(false);
  });
});
