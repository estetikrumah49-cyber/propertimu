"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { consumeRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Set a password from an invitation or reset email (PRD FR-21). The email link carries
// a one-time session in the URL fragment; the page posts it here together with the new
// password. The session is checked by Supabase, then stored in httpOnly cookies.

export type SetPasswordState = { error?: string; expired?: boolean };

const schema = z
  .object({
    accessToken: z.string().min(20).max(4000),
    refreshToken: z.string().min(5).max(500),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Konfirmasi password tidak sama.",
  });

const expired = {
  error: "Tautan sudah tidak berlaku. Minta admin mengirim ulang email atur password.",
  expired: true,
};

export async function setPasswordAction(
  _prev: SetPasswordState,
  formData: FormData,
): Promise<SetPasswordState> {
  const parsed = schema.safeParse({
    accessToken: formData.get("accessToken"),
    refreshToken: formData.get("refreshToken"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    if (issue?.path[0] === "accessToken" || issue?.path[0] === "refreshToken") return expired;
    return { error: issue?.message ?? "Data tidak valid." };
  }

  const limit = await consumeRateLimit(`set-password:${await getClientIpHash()}`, 10, 15 * 60);
  if (!limit.ok) return { error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.setSession({
    access_token: parsed.data.accessToken,
    refresh_token: parsed.data.refreshToken,
  });
  if (error || !data.user) return expired;

  const profile = await getDb().profile.findUnique({
    where: { id: data.user.id },
    select: { isActive: true },
  });
  if (!profile?.isActive) {
    await supabase.auth.signOut();
    return { error: "Akun ini tidak aktif. Hubungi admin." };
  }

  const updated = await supabase.auth.updateUser({ password: parsed.data.password });
  if (updated.error) {
    const same = updated.error.code === "same_password";
    const weak = updated.error.code === "weak_password";
    return {
      error: same
        ? "Gunakan password yang berbeda dari sebelumnya."
        : weak
          ? "Password terlalu lemah. Gunakan kombinasi huruf dan angka yang lebih panjang."
          : "Password gagal disimpan. Coba lagi.",
    };
  }
  redirect("/admin");
}
