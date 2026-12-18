// Creates (or repairs) the first admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (PRD FR-10).
// Idempotent: an existing auth user keeps its password; its profile is set to an active admin.
// Run: npm run db:seed-admin
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient, type User } from "@supabase/supabase-js";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set in .env.local`);
  return value;
}

async function findUserByEmail(
  admin: ReturnType<typeof createClient>["auth"]["admin"],
  email: string,
): Promise<User | undefined> {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit || data.users.length < 200) return hit;
  }
  return undefined;
}

async function main() {
  const email = required("SEED_ADMIN_EMAIL").toLowerCase();
  const password = required("SEED_ADMIN_PASSWORD");
  if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters");

  const supabase = createClient(
    required("NEXT_PUBLIC_SUPABASE_URL"),
    required("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  let user = await findUserByEmail(supabase.auth.admin, email);
  if (user) {
    console.log("Auth user already exists, keeping its password.");
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) throw error ?? new Error("createUser returned no user");
    user = data.user;
    console.log("Auth user created.");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: required("DATABASE_URL") }),
  });
  try {
    await prisma.profile.upsert({
      where: { id: user.id },
      create: { id: user.id, fullName: "Admin", role: "admin", isActive: true },
      update: { role: "admin", isActive: true },
    });
    console.log("Profile set to active admin.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
