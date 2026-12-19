"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createCommission, deleteCommission, updateCommission } from "@/lib/services/commissions";
import { commissionFormSchema, type CommissionField } from "@/lib/validators/commission";

// Commission actions (PRD FR-19), admin only (FR-11).

export type CommissionFormState = {
  error?: string;
  fields?: Partial<Record<CommissionField, string>>;
};

function read(formData: FormData) {
  const text = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  return {
    propertyId: text("propertyId"),
    inquiryId: text("inquiryId"),
    dealPrice: text("dealPrice"),
    commissionPercent: text("commissionPercent"),
    commissionAmount: text("commissionAmount"),
    closedAt: text("closedAt"),
    status: text("status"),
    notes: text("notes"),
  };
}

export async function saveCommissionAction(
  _prev: CommissionFormState,
  formData: FormData,
): Promise<CommissionFormState> {
  const user = await requireRole("admin");
  const rawId = formData.get("commissionId");
  const id = typeof rawId === "string" && rawId ? z.uuid().safeParse(rawId) : null;
  if (id && !id.success) return { error: "Catatan komisi tidak ditemukan." };

  const parsed = commissionFormSchema.safeParse(read(formData));
  if (!parsed.success) {
    const fields: Partial<Record<CommissionField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as CommissionField;
      if (key && !fields[key]) fields[key] = issue.message;
    }
    return { error: "Periksa kembali isian yang ditandai.", fields };
  }

  const result = id
    ? await updateCommission(user, id.data, parsed.data)
    : await createCommission(user, parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin/komisi");
  redirect("/admin/komisi?tersimpan=1");
}

export async function deleteCommissionAction(formData: FormData): Promise<void> {
  const user = await requireRole("admin");
  const id = z.uuid().safeParse(formData.get("commissionId"));
  if (!id.success) return;
  await deleteCommission(user, id.data);
  revalidatePath("/admin/komisi");
  redirect("/admin/komisi");
}
