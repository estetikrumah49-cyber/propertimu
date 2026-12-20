import sharp from "sharp";
import { expect, test, type Page } from "@playwright/test";
import { MARK, collectSecrets, database, readState, writeState } from "./support";

// Setup project: publishes two "[E2E]" listings through the admin UI (which also covers
// the publish flow) so the public specs have something to open. Publishing from the UI
// expires the local server's cache; the live site never shows these rows because public
// queries hide "[E2E]" titles unless the server runs with E2E_FIXTURES=1.
// Removed by global-teardown.

type Fixture = {
  title: string;
  type: string;
  mode: "jual" | "sewa";
  period: string;
  price: string;
  secret: string;
};

const FIXTURES: Fixture[] = [
  { title: `${MARK} Rumah dijual`, type: "rumah", mode: "jual", period: "sekali", price: "750000000", secret: "11" },
  { title: `${MARK} Kontrakan disewa`, type: "kontrakan", mode: "sewa", period: "bulanan", price: "2500000", secret: "22" },
];

async function photo(): Promise<Buffer> {
  return sharp({ create: { width: 800, height: 600, channels: 3, background: "#d8e6df" } })
    .jpeg()
    .toBuffer();
}

async function publish(page: Page, f: Fixture): Promise<string> {
  await page.goto("/admin/properti/baru");
  await page.getByLabel("Judul listing").fill(f.title);
  await page.getByLabel("Jenis properti").selectOption(f.type);
  await page.getByLabel("Dijual atau disewa").selectOption(f.mode);
  await page.getByLabel("Periode harga").selectOption(f.period);
  await page.getByLabel("Harga", { exact: true }).fill(f.price);
  await page.getByLabel("Deskripsi").fill("Listing dari tes otomatis E2E. Akan dihapus otomatis.");

  await page.getByRole("tab", { name: /Lokasi/ }).click();
  await page.getByLabel("Provinsi").selectOption("Jawa Barat");
  await page.getByLabel("Kota/kabupaten").selectOption({ label: "Kota Depok" });
  const district = page.getByLabel("Kecamatan");
  await expect(district.locator("option")).not.toHaveCount(1);
  await district.selectOption({ index: 1 });
  await page.getByLabel("Lintang (latitude)").fill("-6,3911");
  await page.getByLabel("Bujur (longitude)").fill("106,8186");

  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page).toHaveURL(/\/admin\/properti\/[0-9a-f-]{36}\?baru=1/);
  const id = /properti\/([0-9a-f-]{36})/.exec(page.url())![1];

  await page.getByRole("tab", { name: /Foto/ }).click();
  await page
    .locator("#photo-input")
    .setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: await photo() });
  await expect(page.getByRole("button", { name: "Hapus foto 1" })).toBeVisible({ timeout: 30_000 });

  // Owner and internal data, so the leak test has real secrets to look for.
  const db = await database();
  try {
    const owner = await db.query<{ id: string }>(
      `INSERT INTO owners (full_name, phone, email, notes, updated_at)
       VALUES ($1, $2, $3, $4, now()) RETURNING id`,
      [
        `${MARK} Pemilik Rahasia ${f.secret}`,
        `6281299990${f.secret}0`,
        `pemilik-rahasia-${f.secret}@example.com`,
        `Catatan pemilik rahasia ${f.secret}`,
      ],
    );
    await db.query(`UPDATE properties SET owner_id = $1 WHERE id = $2`, [owner.rows[0].id, id]);
    await db.query(
      `INSERT INTO property_internal (property_id, address_full, min_price, internal_notes, updated_at)
       VALUES ($1, $2, $3, $4, now())`,
      [id, `Jl. Rahasia No. ${f.secret} E2E`, Number(f.price) - 1234, `Catatan internal rahasia ${f.secret}`],
    );
  } finally {
    await db.end();
  }

  await page.getByRole("tab", { name: /Publikasi/ }).click();
  await page.getByRole("button", { name: "Tayangkan" }).click();
  await expect(page.getByText("Tampil di situs dan bisa dicari.")).toBeVisible();
  return id;
}

test("terbitkan listing uji lewat panel admin", async ({ page }) => {
  test.setTimeout(180_000);
  const state = readState();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(state.admin.email);
  await page.getByLabel("Password").fill(state.admin.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  for (const f of FIXTURES) await publish(page, f);

  const db = await database();
  try {
    writeState({ ...state, secrets: await collectSecrets(db) });
  } finally {
    await db.end();
  }
});
