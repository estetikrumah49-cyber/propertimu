import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { config } from "dotenv";
import { Client } from "pg";
import { createClient } from "@supabase/supabase-js";

// Helpers shared by global setup/teardown and the specs. They talk to the database with
// plain SQL (the generated Prisma client is ESM-only; Playwright loads tests as CommonJS)
// and never import app modules marked "server-only".

config({ path: [".env.local", ".env"], quiet: true });

export const MARK = "[E2E]";
export const INQUIRY_NAME = `${MARK} Pencari Uji`;
export const AUTH_FILE = path.join(__dirname, ".auth", "state.json");

export type E2EState = {
  admin: { id: string; email: string; password: string };
  /** Owner/internal values of every public listing that must never reach public pages. */
  secrets: { path: string; values: string[] }[];
};

function env(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`${name} is not set (.env.local)`);
  return v;
}

export async function database(): Promise<Client> {
  const client = new Client({ connectionString: env("DATABASE_URL") });
  await client.connect();
  return client;
}

export function supabaseAdmin() {
  return createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Same hash as src/lib/rate-limit.ts hashIp. */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${env("IP_HASH_SALT")}:${ip}`)
    .digest("hex");
}

export function readState(): E2EState {
  return JSON.parse(fs.readFileSync(AUTH_FILE, "utf8")) as E2EState;
}

export function writeState(state: E2EState): void {
  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  fs.writeFileSync(AUTH_FILE, JSON.stringify(state, null, 2));
}

type ListingSecrets = {
  short_id: string;
  price: string;
  values: (string | null)[];
  min_price: string | null;
};

/** Owner/internal values of every public listing (real and fixture) for the leak test. */
export async function collectSecrets(db: Client): Promise<E2EState["secrets"]> {
  const { rows } = await db.query<ListingSecrets>(`
    SELECT p.short_id, p.price::text AS price, i.min_price::text AS min_price,
      ARRAY[o.full_name, o.phone, regexp_replace(o.phone, '^62', '0'), o.email, o.notes,
            i.address_full, i.internal_notes]
      || COALESCE((SELECT array_agg(x) FROM owner_documents d,
                   LATERAL unnest(ARRAY[d.file_name, d.storage_path]) x
                   WHERE d.property_id = p.id), '{}') AS values
    FROM properties p
    LEFT JOIN owners o ON o.id = p.owner_id
    LEFT JOIN property_internal i ON i.property_id = p.id
    WHERE p.deleted_at IS NULL
      AND p.status IN ('published', 'negotiating', 'sold', 'rented')`);

  return rows.map((r) => {
    const values = [...r.values];
    // A minimum price equal to the public price is not a secret.
    if (r.min_price && r.min_price !== r.price) values.push(r.min_price);
    return {
      path: r.short_id,
      values: values.filter((v): v is string => typeof v === "string" && v.trim().length >= 5),
    };
  });
}
