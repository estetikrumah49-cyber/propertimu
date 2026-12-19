import { randomBytes } from "node:crypto";
import { MARK, database, supabaseAdmin, writeState, type E2EState } from "./support";

type ListingSecrets = {
  short_id: string;
  price: string;
  values: (string | null)[];
  min_price: string | null;
};

/** Creates a temporary admin and collects the internal values the leak test looks for. */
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

    const secrets = rows.map((r) => {
      const values = [...r.values];
      // A minimum price equal to the public price is not a secret.
      if (r.min_price && r.min_price !== r.price) values.push(r.min_price);
      return {
        path: r.short_id,
        values: values.filter((v): v is string => typeof v === "string" && v.trim().length >= 5),
      };
    });

    const state: E2EState = { admin: { id: data.user.id, email, password }, secrets };
    writeState(state);
  } finally {
    await db.end();
  }
}
