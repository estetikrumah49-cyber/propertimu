import "server-only";
import { io } from "next/cache";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { LOGIN_PATH, SIGN_OUT_PATH } from "@/lib/admin-paths";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export { LOGIN_PATH, SIGN_OUT_PATH, safeAdminPath } from "@/lib/admin-paths";

// Data access layer for the signed-in admin/staff user (PRD FR-10, FR-11).
// Every admin page and server action calls requireUser()/requireRole(); the proxy is
// only the first layer.

export type UserRole = "admin" | "staff";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
};

type SessionState =
  { status: "anonymous" } | { status: "no-access" } | { status: "ok"; user: CurrentUser };

/** Reads the verified Supabase session and the matching active profile. Cached per request. */
const getSessionState = cache(async (): Promise<SessionState> => {
  // Supabase reads the clock (token expiry); keep that out of prerendering (Cache Components).
  await io();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return { status: "anonymous" };

  const profile = await getDb().profile.findUnique({
    where: { id: claims.sub },
    select: { id: true, fullName: true, role: true, isActive: true },
  });
  if (!profile || !profile.isActive) return { status: "no-access" };

  return {
    status: "ok",
    user: {
      id: profile.id,
      email: typeof claims.email === "string" ? claims.email : "",
      fullName: profile.fullName,
      role: profile.role,
    },
  };
});

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const state = await getSessionState();
  return state.status === "ok" ? state.user : null;
}

/** For admin pages and actions: redirects to login (or signs out a deactivated account). */
export async function requireUser(): Promise<CurrentUser> {
  const state = await getSessionState();
  if (state.status === "anonymous") redirect(LOGIN_PATH);
  if (state.status === "no-access") redirect(`${SIGN_OUT_PATH}?alasan=nonaktif`);
  return state.user;
}

/** Admin-only areas (commissions, staff, settings, permanent delete; PRD FR-11). */
export async function requireRole(role: UserRole): Promise<CurrentUser> {
  const user = await requireUser();
  if (role === "admin" && user.role !== "admin") redirect("/admin?akses=ditolak");
  return user;
}
