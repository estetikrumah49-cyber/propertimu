"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { safeAdminPath } from "@/lib/admin-paths";
import { consumeRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; email?: string };

const loginSchema = z.object({
  email: z.email("Masukkan email yang valid.").trim().toLowerCase(),
  password: z.string().min(1, "Masukkan password.").max(200),
  next: z.string().optional(),
});

// 10 attempts per 15 minutes per IP (PRD 9.1: rate limit the login endpoint).
const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_SECONDS = 15 * 60;

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")) : "";
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data tidak valid.", email };
  }

  const limit = await consumeRateLimit(
    `login:${await getClientIpHash()}`,
    LOGIN_LIMIT,
    LOGIN_WINDOW_SECONDS,
  );
  if (!limit.ok) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    return { error: `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.`, email };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error || !data.user) {
    return { error: "Email atau password salah.", email };
  }

  const profile = await getDb().profile.findUnique({
    where: { id: data.user.id },
    select: { isActive: true },
  });
  if (!profile?.isActive) {
    await supabase.auth.signOut();
    return { error: "Akun Anda tidak aktif. Hubungi admin.", email };
  }

  redirect(safeAdminPath(parsed.data.next));
}
