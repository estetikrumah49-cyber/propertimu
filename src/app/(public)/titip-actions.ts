"use server";

import { logServerError } from "@/lib/log";
import { getClientIpHash } from "@/lib/rate-limit";
import { countSubmissionSpam, createOwnerSubmission } from "@/lib/services/owner-submissions";
import {
  ownerSubmissionFormValues,
  ownerSubmissionSchema,
  type OwnerSubmissionField,
} from "@/lib/validators/owner-submission";

// Server action for the "Titip Properti" form (PRD FR-06).

export type SubmissionState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string; fields?: Partial<Record<OwnerSubmissionField, string>> };

export async function submitOwnerProperty(
  _prev: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const values = ownerSubmissionFormValues(formData);
  const ipHash = await getClientIpHash();

  if (values.honeypot.trim() !== "") {
    await countSubmissionSpam(ipHash);
    return { status: "success" };
  }

  const parsed = ownerSubmissionSchema.safeParse(values);
  if (!parsed.success) {
    const fields: Partial<Record<OwnerSubmissionField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as OwnerSubmissionField;
      if (key && !fields[key]) fields[key] = issue.message;
    }
    return { status: "error", message: "Periksa kembali isian Anda.", fields };
  }

  try {
    const result = await createOwnerSubmission(parsed.data, ipHash);
    if (result.ok) return { status: "success" };
    if (result.reason === "rate-limited") {
      const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
      return {
        status: "error",
        message: `Terlalu banyak kiriman dari jaringan Anda. Coba lagi dalam ${minutes} menit atau hubungi kami via WhatsApp.`,
      };
    }
    return {
      status: "error",
      message: "Jenis properti ini belum kami layani.",
      fields: { type: "Pilih jenis properti lain." },
    };
  } catch (error) {
    logServerError("submitOwnerProperty failed", error);
    return {
      status: "error",
      message: "Kiriman gagal. Coba lagi sebentar lagi atau hubungi kami via WhatsApp.",
    };
  }
}
