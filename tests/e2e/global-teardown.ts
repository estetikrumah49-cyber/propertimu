import fs from "node:fs";
import { E2E_IP } from "../../playwright.config";
import { AUTH_FILE, MARK, database, hashIp, readState, supabaseAdmin } from "./support";

/** Removes everything the run created: "[E2E]" rows, its rate-limit rows and the temp admin. */
export default async function globalTeardown(): Promise<void> {
  const db = await database();
  const sb = supabaseAdmin();
  const like = `${MARK}%`;
  try {
    // Storage objects are not removed by the row cascade.
    const images = await db.query<{ storage_path: string }>(
      `SELECT i.storage_path FROM property_images i JOIN properties p ON p.id = i.property_id
       WHERE p.title LIKE $1`,
      [like],
    );
    const paths = images.rows.map((r) => r.storage_path);
    if (paths.length > 0) await sb.storage.from("property-images").remove(paths);

    const inquiries = await db.query(`DELETE FROM inquiries WHERE name LIKE $1`, [like]);
    const listings = await db.query(`DELETE FROM properties WHERE title LIKE $1`, [like]);
    await db.query(`DELETE FROM owners WHERE full_name LIKE $1`, [like]);
    const limits = await db.query(`DELETE FROM rate_limits WHERE key LIKE $1`, [
      `%${hashIp(E2E_IP)}%`,
    ]);

    const { rows } = await db.query<{ id: string }>(
      `SELECT id FROM profiles WHERE full_name LIKE $1`,
      [like],
    );
    const ids = new Set(rows.map((r) => r.id));
    if (fs.existsSync(AUTH_FILE)) ids.add(readState().admin.id);
    for (const id of ids) {
      await db.query(`DELETE FROM profiles WHERE id = $1`, [id]);
      await sb.auth.admin.deleteUser(id);
    }
    console.log(
      `E2E cleanup: ${inquiries.rowCount} inquiries, ${paths.length} photos, ${listings.rowCount} listings, ` +
        `${limits.rowCount} rate-limit rows, ${ids.size} users`,
    );
  } finally {
    await db.end();
    fs.rmSync(AUTH_FILE, { force: true });
  }
}
