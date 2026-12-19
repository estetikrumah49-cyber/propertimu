"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { LISTINGS_TAG } from "@/lib/cache-tags";
import {
  inviteTeamMember,
  sendPasswordReset,
  setTeamMemberActive,
  updateTeamMember,
} from "@/lib/services/staff";
import { staffCreateSchema, staffUpdateSchema, type StaffField } from "@/lib/validators/staff";

// Team management actions (PRD FR-21), admin only.

export type StaffFormState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fields?: Partial<Record<StaffField, string>>;
};

async function siteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const text = (formData: FormData, k: string) => {
  const v = formData.get(k);
  return typeof v === "string" ? v : "";
};

function fieldErrors(issues: z.core.$ZodIssue[]) {
  const fields: Partial<Record<StaffField, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0] as StaffField;
    if (key && !fields[key]) fields[key] = issue.message;
  }
  return fields;
}

/** Staff phone numbers show on listings, so public listing pages are refreshed. */
function afterChange(id?: string) {
  revalidateTag(LISTINGS_TAG, { expire: 0 });
  revalidatePath("/admin/staff");
  if (id) revalidatePath(`/admin/staff/${id}`);
}

export async function inviteStaffAction(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const user = await requireRole("admin");
  const parsed = staffCreateSchema.safeParse({
    fullName: text(formData, "fullName"),
    email: text(formData, "email"),
    phoneWa: text(formData, "phoneWa"),
    role: text(formData, "role"),
  });
  if (!parsed.success) {
    return {
      error: "Periksa kembali isian yang ditandai.",
      fields: fieldErrors(parsed.error.issues),
    };
  }
  const result = await inviteTeamMember(user, parsed.data, await siteUrl());
  if (!result.ok) return { error: result.error };
  afterChange();
  redirect("/admin/staff?diundang=1");
}

export async function updateStaffAction(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const user = await requireRole("admin");
  const id = z.uuid().safeParse(formData.get("staffId"));
  if (!id.success) return { error: "Anggota tim tidak ditemukan." };
  const parsed = staffUpdateSchema.safeParse({
    fullName: text(formData, "fullName"),
    phoneWa: text(formData, "phoneWa"),
    role: text(formData, "role"),
  });
  if (!parsed.success) {
    return {
      error: "Periksa kembali isian yang ditandai.",
      fields: fieldErrors(parsed.error.issues),
    };
  }
  const result = await updateTeamMember(user, id.data, parsed.data);
  if (!result.ok) return { error: result.error };
  afterChange(id.data);
  return { ok: true, message: "Perubahan disimpan." };
}

export async function setStaffActiveAction(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const user = await requireRole("admin");
  const id = z.uuid().safeParse(formData.get("staffId"));
  if (!id.success) return { error: "Anggota tim tidak ditemukan." };
  const active = formData.get("active") === "1";
  const result = await setTeamMemberActive(user, id.data, active);
  if (!result.ok) return { error: result.error };
  afterChange(id.data);
  return { ok: true, message: active ? "Akun diaktifkan kembali." : "Akun dinonaktifkan." };
}

export async function resetPasswordAction(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const user = await requireRole("admin");
  const id = z.uuid().safeParse(formData.get("staffId"));
  if (!id.success) return { error: "Anggota tim tidak ditemukan." };
  const result = await sendPasswordReset(user, id.data, await siteUrl());
  if (!result.ok) return { error: result.error };
  return { ok: true, message: "Email untuk mengatur password sudah dikirim." };
}
