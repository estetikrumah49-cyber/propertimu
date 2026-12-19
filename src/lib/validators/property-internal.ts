import { z } from "zod";
import { normalizePhone } from "@/lib/format";
import { MAX_DOCUMENT_BYTES } from "@/lib/storage-rules";
import { MAX_PRICE, parseIdNumber, priceDigits } from "@/lib/validators/property-form";

// Inputs of the "Data Internal" tab (PRD FR-15), validated in the browser and again on
// the server. Everything here is internal: it never reaches a public page (PRD 9.2).

export const AGREEMENT_TYPES = ["eksklusif", "non_eksklusif"] as const;
export type AgreementType = (typeof AGREEMENT_TYPES)[number];
export const AGREEMENT_TYPE_LABELS: Record<AgreementType, string> = {
  eksklusif: "Eksklusif",
  non_eksklusif: "Non-eksklusif",
};

export const OWNER_DOC_TYPES = ["sertifikat", "pbb", "pbg", "ktp", "lainnya"] as const;
export type OwnerDocType = (typeof OWNER_DOC_TYPES)[number];
export const OWNER_DOC_TYPE_LABELS: Record<OwnerDocType, string> = {
  sertifikat: "Sertifikat",
  pbb: "PBB",
  pbg: "PBG/IMB",
  ktp: "KTP",
  lainnya: "Lainnya",
};

export const MAX_DOCUMENTS_PER_PROPERTY = 30;
export const MAX_FILE_NAME = 150;
/** File types the picker offers; the server still checks the real type from the bytes. */
export const DOCUMENT_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

// --- Owner ---------------------------------------------------------------------------

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} maksimal ${max} karakter`);

export const ownerFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama pemilik minimal 2 karakter")
    .max(100, "Nama pemilik maksimal 100 karakter"),
  phone: z
    .string()
    .trim()
    .min(1, "Nomor telepon wajib diisi")
    .transform(normalizePhone)
    .refine((p) => /^62\d{8,13}$/.test(p), "Nomor telepon tidak valid (contoh: 0812 3456 7890)"),
  email: z
    .string()
    .trim()
    .max(120, "Email maksimal 120 karakter")
    .refine((e) => e === "" || z.email().safeParse(e).success, "Format email tidak valid")
    .transform((e) => e.toLowerCase() || null),
  notes: optionalText(1000, "Catatan").transform((n) => n || null),
});

export type OwnerFormValues = z.input<typeof ownerFormSchema>;
export type OwnerFormOutput = z.output<typeof ownerFormSchema>;

export const emptyOwnerForm: OwnerFormValues = { fullName: "", phone: "", email: "", notes: "" };

export const ownerSearchSchema = z.string().trim().max(60).catch("");

// --- Agreement (property_internal) ---------------------------------------------------

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-19" -> a UTC midnight Date, or null for an impossible date. */
export function parseIsoDate(raw: string): Date | null {
  if (!DATE_RE.test(raw)) return null;
  const date = new Date(`${raw}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw ? null : date;
}

const rawAgreementSchema = z.object({
  addressFull: optionalText(300, "Alamat lengkap"),
  minPrice: z.string(),
  commissionPercent: z.string().trim(),
  agreementType: z.union([z.enum(AGREEMENT_TYPES), z.literal("")]),
  agreementStart: z.string().trim(),
  agreementEnd: z.string().trim(),
  internalNotes: optionalText(2000, "Catatan internal"),
});

export type AgreementFormValues = z.input<typeof rawAgreementSchema>;
export type AgreementFormOutput = {
  addressFull: string | null;
  minPrice: bigint | null;
  commissionPercent: number | null;
  agreementType: AgreementType | null;
  agreementStart: Date | null;
  agreementEnd: Date | null;
  internalNotes: string | null;
};

export const agreementFormSchema = rawAgreementSchema.transform((v, ctx): AgreementFormOutput => {
  const digits = priceDigits(v.minPrice);
  let minPrice: bigint | null = null;
  if (digits) {
    minPrice = BigInt(digits);
    if (minPrice > BigInt(MAX_PRICE)) {
      ctx.addIssue({ code: "custom", path: ["minPrice"], message: "Harga minimal terlalu besar" });
    }
  }

  let commissionPercent: number | null = null;
  if (v.commissionPercent) {
    const n = parseIdNumber(v.commissionPercent.replace(/%$/, ""));
    if (Number.isNaN(n) || n < 0 || n > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["commissionPercent"],
        message: "Isi persen antara 0 dan 100, mis. 2,5",
      });
    } else if (Math.round(n * 100) !== n * 100) {
      ctx.addIssue({
        code: "custom",
        path: ["commissionPercent"],
        message: "Maksimal 2 angka di belakang koma",
      });
    } else {
      commissionPercent = n;
    }
  }

  const date = (raw: string, key: "agreementStart" | "agreementEnd") => {
    if (!raw) return null;
    const d = parseIsoDate(raw);
    if (!d) ctx.addIssue({ code: "custom", path: [key], message: "Tanggal tidak valid" });
    return d;
  };
  const agreementStart = date(v.agreementStart, "agreementStart");
  const agreementEnd = date(v.agreementEnd, "agreementEnd");
  if (agreementStart && agreementEnd && agreementEnd < agreementStart) {
    ctx.addIssue({
      code: "custom",
      path: ["agreementEnd"],
      message: "Tanggal berakhir tidak boleh sebelum tanggal mulai",
    });
  }

  return {
    addressFull: v.addressFull || null,
    minPrice,
    commissionPercent,
    agreementType: v.agreementType || null,
    agreementStart,
    agreementEnd,
    internalNotes: v.internalNotes || null,
  };
});

export const emptyAgreementForm: AgreementFormValues = {
  addressFull: "",
  minPrice: "",
  commissionPercent: "",
  agreementType: "",
  agreementStart: "",
  agreementEnd: "",
  internalNotes: "",
};

// --- Documents -----------------------------------------------------------------------

/** Keeps a readable, safe display name: no paths or control characters, limited length. */
export function cleanFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f"<>|*?:]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= MAX_FILE_NAME) return cleaned || "dokumen";
  const dot = cleaned.lastIndexOf(".");
  const ext = dot > 0 && cleaned.length - dot <= 6 ? cleaned.slice(dot) : "";
  return cleaned.slice(0, MAX_FILE_NAME - ext.length) + ext;
}

export const documentUploadRequestSchema = z.object({
  propertyId: z.uuid(),
  docType: z.enum(OWNER_DOC_TYPES, "Pilih jenis dokumen"),
  fileName: z.string().min(1).max(500).transform(cleanFileName),
  size: z
    .number()
    .int()
    .min(1, "Dokumen kosong.")
    .max(
      MAX_DOCUMENT_BYTES,
      `Dokumen terlalu besar (maks. ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB).`,
    ),
});

/** The path handed out by the upload request: `<propertyId>/<uuid>.<ext>`. */
export const documentConfirmSchema = documentUploadRequestSchema
  .omit({ size: true })
  .extend({ path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(pdf|jpg|png|webp)$/) })
  .refine((v) => v.path.startsWith(`${v.propertyId}/`), { path: ["path"] });

export const documentRefSchema = z.object({ propertyId: z.uuid(), documentId: z.uuid() });

/** Extension for the object name, from the file name the user picked (bytes are checked later). */
export function documentExtension(fileName: string): "pdf" | "jpg" | "png" | "webp" | null {
  const ext = fileName.toLowerCase().split(".").pop();
  if (ext === "pdf" || ext === "png" || ext === "webp") return ext;
  if (ext === "jpg" || ext === "jpeg") return "jpg";
  return null;
}
