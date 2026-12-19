"use server";

import { logServerError } from "@/lib/log";
import { getClientIpHash } from "@/lib/rate-limit";
import { countSpamAttempt, createInquiry } from "@/lib/services/inquiries";
import { inquiryFormValues, inquirySchema, type InquiryField } from "@/lib/validators/inquiry";

// Server action for "Tanya Properti Ini" (PRD FR-05).

export type InquiryState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string; fields?: Partial<Record<InquiryField, string>> };

export async function submitInquiry(
  _prev: InquiryState,
  formData: FormData,
): Promise<InquiryState> {
  const values = inquiryFormValues(formData);
  const ipHash = await getClientIpHash();

  // Bots that fill the hidden field get the normal success message and nothing is saved.
  if (values.honeypot.trim() !== "") {
    await countSpamAttempt(ipHash);
    return { status: "success" };
  }

  const parsed = inquirySchema.safeParse(values);
  if (!parsed.success) {
    const fields: Partial<Record<InquiryField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as InquiryField | "propertyId";
      if (key !== "propertyId" && !fields[key]) fields[key] = issue.message;
    }
    return { status: "error", message: "Periksa kembali isian Anda.", fields };
  }

  try {
    const result = await createInquiry(parsed.data, ipHash);
    if (result.ok) return { status: "success" };
    if (result.reason === "rate-limited") {
      const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
      return {
        status: "error",
        message: `Terlalu banyak pesan dari jaringan Anda. Coba lagi dalam ${minutes} menit atau hubungi kami via WhatsApp.`,
      };
    }
    return { status: "error", message: "Properti ini sudah tidak menerima pertanyaan." };
  } catch (error) {
    logServerError("submitInquiry failed", error);
    return {
      status: "error",
      message: "Pesan gagal terkirim. Coba lagi sebentar lagi atau hubungi kami via WhatsApp.",
    };
  }
}
