import { randomBytes } from "node:crypto";
import { MARK, database, supabaseAdmin, writeState, type E2EState } from "./support";

/** Creates a temporary admin for the run. */
export default async function globalSetup(): Promise<void> {
  const db = await database();
  const sb = supabaseAdmin();
  try {
    const email = `e2e-admin-${Date.now()}@example.com`;
    const password = `E2e-${randomBytes(12).toString("base64url")}-9a`;
    const { data, error } = await sb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) throw error ?? new Error("createUser returned no user");
    await db.query(
      `INSERT INTO profiles (id, full_name, role, updated_at) VALUES ($1, $2, 'admin', now())`,
      [data.user.id, `${MARK} Admin`],
    );

    // Secrets are collected by 00-fixture.spec.ts once its listings are published.
    const state: E2EState = { admin: { id: data.user.id, email, password }, secrets: [] };
    writeState(state);
  } finally {
    await db.end();
  }
}
