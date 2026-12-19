import { z } from "zod";
import { normalizePhone } from "@/lib/format";

// "Tanya Properti Ini" form (PRD FR-05, 9.3). Shared by the client form and the server.

export const INQUIRY_LIMIT_PER_HOUR = 5;
export const INQUIRY_MESSAGE_MAX = 1000;
/** Hidden field that people never fill; bots that fill it are silently dropped. */
export const HONEYPOT_FIELD = "website";

export const inquirySchema = z.object({
  propertyId: z.uuid("Properti tidak valid."),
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
    .refine((v) => v === null || z.email().safeParse(v).success, "Email tidak valid.")
    .nullable(),
  message: z
    .string()
    .trim()
    .min(10, "Pesan minimal 10 karakter.")
    .max(INQUIRY_MESSAGE_MAX, `Pesan maksimal ${INQUIRY_MESSAGE_MAX} karakter.`),
  consent: z.literal(true, "Centang persetujuan pengolahan data pribadi."),
});

export type InquiryInput = z.infer<typeof inquirySchema>;
export type InquiryField = "name" | "phone" | "email" | "message" | "consent";

/** Reads the form fields; checkbox "on" → true, anything else → false. */
export function inquiryFormValues(formData: FormData) {
  const text = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };
  return {
    propertyId: text("propertyId"),
    name: text("name"),
    phone: text("phone"),
    email: text("email"),
    message: text("message"),
    consent: formData.get("consent") === "on",
    honeypot: text(HONEYPOT_FIELD),
  };
}
