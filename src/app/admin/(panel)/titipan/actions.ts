"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { changeSubmissionStatus, convertSubmissionToDraft } from "@/lib/services/admin-submissions";
import {
  submissionRefSchema,
  submissionStatusInputSchema,
} from "@/lib/validators/admin-submissions";

// "Titipan" actions (PRD FR-18). Each re-checks the session on the server.

export type SubmissionFormState = { ok?: boolean; error?: string; at?: number };

export async function changeSubmissionStatusAction(
  _prev: SubmissionFormState,
  formData: FormData,
): Promise<SubmissionFormState> {
  await requireUser();
  const parsed = submissionStatusInputSchema.safeParse({
    submissionId: formData.get("submissionId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "Status tidak valid." };
  const result = await changeSubmissionStatus(parsed.data.submissionId, parsed.data.status);
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin/titipan");
  revalidatePath(`/admin/titipan/${parsed.data.submissionId}`);
  return { ok: true, at: Date.now() };
}

/** "Jadikan listing draft": creates the draft, then opens the listing form (FR-18). */
export async function convertSubmissionAction(
  _prev: SubmissionFormState,
  formData: FormData,
): Promise<SubmissionFormState> {
  const user = await requireUser();
  const parsed = submissionRefSchema.safeParse({ submissionId: formData.get("submissionId") });
  if (!parsed.success) return { error: "Titipan tidak ditemukan." };
  const result = await convertSubmissionToDraft(user, parsed.data.submissionId);
  if (!result.ok || !result.propertyId)
    return { error: result.ok ? "Gagal membuat draft." : result.error };
  revalidatePath("/admin/titipan");
  revalidatePath("/admin/properti");
  redirect(`/admin/properti/${result.propertyId}`);
}
