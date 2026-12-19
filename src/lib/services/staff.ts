import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SET_PASSWORD_PATH } from "@/lib/admin-paths";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { supabasePublicConfig } from "@/lib/supabase/cookie-options";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { StaffCreateInput, StaffUpdateInput } from "@/lib/validators/staff";

// Team management (PRD FR-21), admin only. Accounts live in Supabase Auth; the profile
// row holds name, WhatsApp number, role and the active flag. Deactivating also bans the
// Auth user, so the account cannot sign in at all; history (listings, leads, notes)
// stays because nothing is deleted.

const BAN_FOREVER = "876000h"; // ~100 years

function assertAdmin(user: CurrentUser) {
  if (user.role !== "admin") throw new Error("Team management is admin-only");
}

export type StaffResult = { ok: true; id?: string } | { ok: false; error: string };

/** Emails come from Supabase Auth (not stored in profiles). */
async function authEmails(): Promise<
  Map<string, { email: string; lastSignIn: string | null; invited: boolean }>
> {
  const admin = createSupabaseAdminClient();
  const out = new Map<string, { email: string; lastSignIn: string | null; invited: boolean }>();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers failed: ${error.message}`);
    for (const u of data.users) {
      out.set(u.id, {
        email: u.email ?? "",
        lastSignIn: u.last_sign_in_at ?? null,
        invited: !u.last_sign_in_at,
      });
    }
    if (data.users.length < 200) break;
  }
  return out;
}

export async function listTeam(user: CurrentUser) {
  assertAdmin(user);
  const [profiles, emails] = await Promise.all([
    getDb().profile.findMany({
      select: {
        id: true,
        fullName: true,
        phoneWa: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { assignedProperties: { where: { deletedAt: null } }, assignedInquiries: true },
        },
      },
      orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
    }),
    authEmails(),
  ]);
  return profiles.map((p) => ({ ...p, auth: emails.get(p.id) ?? null }));
}
export type TeamMember = Awaited<ReturnType<typeof listTeam>>[number];

export async function getTeamMember(user: CurrentUser, id: string) {
  assertAdmin(user);
  const profile = await getDb().profile.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      phoneWa: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
  if (!profile) return null;
  const { data } = await createSupabaseAdminClient().auth.admin.getUserById(id);
  return {
    ...profile,
    email: data.user?.email ?? "",
    lastSignIn: data.user?.last_sign_in_at ?? null,
  };
}

async function activeAdminCount(excludeId?: string) {
  return getDb().profile.count({
    where: { role: "admin", isActive: true, ...(excludeId ? { id: { not: excludeId } } : {}) },
  });
}

/** Creates the account and emails an invitation link to set a password. */
export async function inviteTeamMember(
  user: CurrentUser,
  input: StaffCreateInput,
  siteUrl: string,
): Promise<StaffResult> {
  assertAdmin(user);
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(input.email, {
    redirectTo: `${siteUrl}${SET_PASSWORD_PATH}`,
    data: { full_name: input.fullName },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists" || /already been registered/i.test(error?.message ?? "")) {
      return { ok: false, error: "Email ini sudah terdaftar." };
    }
    if (error?.status === 429 || error?.code === "over_email_send_rate_limit") {
      return { ok: false, error: "Batas pengiriman email tercapai. Coba lagi beberapa saat lagi." };
    }
    return { ok: false, error: "Undangan gagal dikirim. Coba lagi." };
  }
  try {
    await getDb().profile.create({
      data: {
        id: data.user.id,
        fullName: input.fullName,
        phoneWa: input.phoneWa,
        role: input.role,
      },
    });
  } catch (e) {
    // Keep Auth and profiles in step: no account without a profile.
    await admin.auth.admin.deleteUser(data.user.id).catch(() => undefined);
    throw e;
  }
  return { ok: true, id: data.user.id };
}

export async function updateTeamMember(
  user: CurrentUser,
  id: string,
  input: StaffUpdateInput,
): Promise<StaffResult> {
  assertAdmin(user);
  const current = await getDb().profile.findUnique({
    where: { id },
    select: { role: true, isActive: true },
  });
  if (!current) return { ok: false, error: "Anggota tim tidak ditemukan." };
  if (current.role === "admin" && input.role !== "admin") {
    if (id === user.id)
      return { ok: false, error: "Anda tidak bisa menurunkan peran akun sendiri." };
    if (current.isActive && (await activeAdminCount(id)) === 0) {
      return { ok: false, error: "Harus ada minimal satu admin aktif." };
    }
  }
  await getDb().profile.update({
    where: { id },
    data: { fullName: input.fullName, phoneWa: input.phoneWa, role: input.role },
  });
  return { ok: true, id };
}

export async function setTeamMemberActive(
  user: CurrentUser,
  id: string,
  active: boolean,
): Promise<StaffResult> {
  assertAdmin(user);
  const current = await getDb().profile.findUnique({ where: { id }, select: { role: true } });
  if (!current) return { ok: false, error: "Anggota tim tidak ditemukan." };
  if (!active) {
    if (id === user.id) return { ok: false, error: "Anda tidak bisa menonaktifkan akun sendiri." };
    if (current.role === "admin" && (await activeAdminCount(id)) === 0) {
      return { ok: false, error: "Harus ada minimal satu admin aktif." };
    }
  }
  const { error } = await createSupabaseAdminClient().auth.admin.updateUserById(id, {
    ban_duration: active ? "none" : BAN_FOREVER,
  });
  if (error) return { ok: false, error: "Gagal mengubah status akun. Coba lagi." };
  await getDb().profile.update({ where: { id }, data: { isActive: active } });
  return { ok: true, id };
}

/**
 * Emails a link to set a new password (also works as a resent invitation). Sent with
 * the implicit flow so the link works in any browser, not only the admin's.
 */
export async function sendPasswordReset(
  user: CurrentUser,
  id: string,
  siteUrl: string,
): Promise<StaffResult> {
  assertAdmin(user);
  const member = await getTeamMember(user, id);
  if (!member?.email) return { ok: false, error: "Anggota tim tidak ditemukan." };
  if (!member.isActive) return { ok: false, error: "Aktifkan akun ini dulu." };
  const { url, key } = supabasePublicConfig();
  const client = createClient(url, key, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.resetPasswordForEmail(member.email, {
    redirectTo: `${siteUrl}${SET_PASSWORD_PATH}`,
  });
  if (error) {
    return error.status === 429
      ? { ok: false, error: "Batas pengiriman email tercapai. Coba lagi beberapa saat lagi." }
      : { ok: false, error: "Email gagal dikirim. Coba lagi." };
  }
  return { ok: true, id };
}
