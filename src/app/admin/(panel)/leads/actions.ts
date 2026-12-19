"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { addLeadNote, assignLead, changeLeadStatus } from "@/lib/services/leads";
import {
  leadAssignInputSchema,
  leadNoteInputSchema,
  leadStatusInputSchema,
} from "@/lib/validators/admin-leads";

// Lead actions (PRD FR-17). Each re-checks the session and the lead scope (FR-11).

export type LeadFormState = { ok?: boolean; error?: string; at?: number };

function done(leadId: string) {
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${leadId}`);
}

export async function changeLeadStatusAction(
  _prev: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  const user = await requireUser();
  const parsed = leadStatusInputSchema.safeParse({
    leadId: formData.get("leadId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "Status tidak valid." };
  const result = await changeLeadStatus(user, parsed.data.leadId, parsed.data.status);
  if (!result.ok) return { error: result.error };
  done(parsed.data.leadId);
  return { ok: true, at: Date.now() };
}

export async function addLeadNoteAction(
  _prev: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  const user = await requireUser();
  const parsed = leadNoteInputSchema.safeParse({
    leadId: formData.get("leadId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Catatan tidak valid." };
  const result = await addLeadNote(user, parsed.data.leadId, parsed.data.body);
  if (!result.ok) return { error: result.error };
  done(parsed.data.leadId);
  return { ok: true, at: Date.now() };
}

export async function assignLeadAction(
  _prev: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  const user = await requireUser();
  const parsed = leadAssignInputSchema.safeParse({
    leadId: formData.get("leadId"),
    assignee: formData.get("assignee"),
  });
  if (!parsed.success) return { error: "Pilihan staff tidak valid." };
  const result = await assignLead(user, parsed.data.leadId, parsed.data.assignee);
  if (!result.ok) return { error: result.error };
  done(parsed.data.leadId);
  return { ok: true, at: Date.now() };
}
