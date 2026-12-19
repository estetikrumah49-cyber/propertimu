import { z } from "zod";
import { normalizePhone } from "@/lib/format";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { PROPERTY_TYPE_CODES } from "@/lib/property-types/codes";
import { priceDigits } from "@/lib/validators/property-form";

// "Titip Properti" form (PRD FR-06, 9.3). Shared by the client form and the server.

export const SUBMISSION_LIMIT_PER_HOUR = 5;
export const SUBMISSION_DESCRIPTION_MAX = 2000;
/** Same honeypot name as the inquiry form. */
export const SUBMISSION_HONEYPOT = "website";
/** Upper bound for the expected price (Rp 1 quadrillion), well within BigInt/DB limits. */
const MAX_PRICE = 1_000_000_000_000_000;

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

export const ownerSubmissionSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 huruf.").max(80, "Nama maksimal 80 karakter."),
    phone: z
      .string()
      .trim()
      .transform(normalizePhone)
      .refine((v) => /^62\d{8,13}$/.test(v), "Masukkan nomor WhatsApp yang valid, mis. 0812xxxx."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(120)
      .transform((v) => (v === "" ? null : v))
      .refine((v) => v === null || z.email().safeParse(v).success, "Email tidak valid."),
    type: z.enum(PROPERTY_TYPE_CODES, "Pilih jenis properti."),
    listingMode: z.enum(["jual", "sewa"], "Pilih dijual atau disewakan."),
    city: z.string().trim().min(2, "Isi kota/kabupaten.").max(80, "Kota maksimal 80 karakter."),
    addressText: optionalText(200, "Alamat maksimal 200 karakter."),
    expectedPrice: z
      .string()
      .transform(priceDigits)
      .refine((v) => v === "" || Number(v) <= MAX_PRICE, "Harga terlalu besar.")
      .transform((v) => (v === "" || v === "0" ? null : BigInt(v))),
    description: optionalText(
      SUBMISSION_DESCRIPTION_MAX,
      `Deskripsi maksimal ${SUBMISSION_DESCRIPTION_MAX} karakter.`,
    ),
    consent: z.literal(true, "Centang persetujuan pengolahan data pribadi."),
  })
  .refine((v) => PROPERTY_TYPE_REGISTRY[v.type] !== undefined, {
    path: ["type"],
    message: "Jenis properti ini belum kami layani.",
  })
  .refine(
    (v) => v.listingMode in (PROPERTY_TYPE_REGISTRY[v.type]?.modes ?? { jual: [], sewa: [] }),
    {
      path: ["listingMode"],
      message: "Jenis properti ini tidak tersedia untuk pilihan tersebut.",
    },
  );

export type OwnerSubmissionInput = z.infer<typeof ownerSubmissionSchema>;
export type OwnerSubmissionField =
  | "name"
  | "phone"
  | "email"
  | "type"
  | "listingMode"
  | "city"
  | "addressText"
  | "expectedPrice"
  | "description"
  | "consent";

export function ownerSubmissionFormValues(formData: FormData) {
  const text = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };
  return {
    name: text("name"),
    phone: text("phone"),
    email: text("email"),
    type: text("type"),
    listingMode: text("listingMode"),
    city: text("city"),
    addressText: text("addressText"),
    expectedPrice: text("expectedPrice"),
    description: text("description"),
    consent: formData.get("consent") === "on",
    honeypot: text(SUBMISSION_HONEYPOT),
  };
}
