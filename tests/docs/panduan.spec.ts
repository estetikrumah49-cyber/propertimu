import path from "node:path";
import sharp from "sharp";
import { expect, test, type Page } from "@playwright/test";
import { database, readState, supabaseAdmin } from "../e2e/support";

// Walks the admin panel with sample "[E2E]" data and saves the screenshots used by
// docs/PANDUAN-ADMIN.md. Nothing is published, so the live site never shows the sample.
// Sample names carry no "[E2E]" mark (they appear in the pictures), so this file removes
// its own listing, photo and lead by id; global-teardown still removes the temp admin.

const OUT = path.join(__dirname, "..", "..", "docs", "panduan");
const TITLE = "Rumah Contoh 2 Lantai di Depok";
let propertyId: string | null = null;

test.afterAll(async () => {
  if (!propertyId) return;
  const db = await database();
  try {
    const { rows } = await db.query<{ storage_path: string }>(
      `SELECT storage_path FROM property_images WHERE property_id = $1`,
      [propertyId],
    );
    const paths = rows.map((r) => r.storage_path);
    if (paths.length > 0) await supabaseAdmin().storage.from("property-images").remove(paths);
    await db.query(`DELETE FROM inquiries WHERE property_id = $1`, [propertyId]);
    await db.query(`DELETE FROM properties WHERE id = $1`, [propertyId]);
  } finally {
    await db.end();
  }
});

async function shot(page: Page, name: string, fullPage = false) {
  await page.waitForLoadState("networkidle");
  // Real team e-mails (the staff list shows every account) never go into the pictures.
  await page.evaluate(() => {
    let n = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      node.textContent = (node.textContent ?? "").replace(
        /[\w.+-]+@[\w-]+(\.[\w-]+)+/g,
        () => (++n === 1 ? "admin@contoh.id" : `staff${n}@contoh.id`),
      );
    }
    document.querySelectorAll("input").forEach((input) => {
      if (!input.value.includes("@")) return;
      input.dataset.realValue = input.value;
      input.value = "admin@contoh.id";
    });
  });
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage });
  await page.evaluate(() =>
    document.querySelectorAll<HTMLInputElement>("input[data-real-value]").forEach((input) => {
      input.value = input.dataset.realValue ?? "";
      delete input.dataset.realValue;
    }),
  );
}

async function samplePhoto(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <rect width="100%" height="100%" fill="#d8e6df"/>
    <text x="50%" y="50%" font-size="72" text-anchor="middle" fill="#1f4d3a"
      font-family="sans-serif">Foto contoh</text></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}

test("tangkapan layar panduan admin", async ({ page }) => {
  const { admin } = readState();
  const db0 = await database();
  await db0.query(`UPDATE profiles SET full_name = 'Admin Contoh' WHERE id = $1`, [admin.id]);
  await db0.end();

  // 1. Login
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(admin.email);
  await shot(page, "01-login");
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Halo");

  // 2. New listing: basic info, location, specification
  await page.goto("/admin/properti/baru");
  await page.getByLabel("Judul listing").fill(TITLE);
  await page.getByLabel("Jenis properti").selectOption("rumah");
  await page.getByLabel("Dijual atau disewa").selectOption("jual");
  await page.getByLabel("Harga", { exact: true }).fill("1250000000");
  await page
    .getByLabel("Deskripsi")
    .fill("Rumah 2 lantai, 4 kamar tidur, dekat stasiun dan sekolah. Lingkungan tenang.");
  await shot(page, "03-listing-info");

  await page.getByRole("tab", { name: /Lokasi/ }).click();
  await page.getByLabel("Provinsi").selectOption("Jawa Barat");
  await page.getByLabel("Kota/kabupaten").selectOption({ label: "Kota Depok" });
  const district = page.getByLabel("Kecamatan");
  await expect(district.locator("option")).not.toHaveCount(1);
  await district.selectOption({ label: "Pancoran Mas" });
  await page.getByLabel("Alamat area (tampil di publik)").fill("Jl. Nusantara, Pancoran Mas");
  await page.getByLabel("Lintang (latitude)").fill("-6,3911");
  await page.getByLabel("Bujur (longitude)").fill("106,8186");
  await page.getByLabel("Lintang (latitude)").press("Tab");
  await expect(page.locator(".leaflet-tile-loaded").first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.getByLabel("Provinsi").evaluate((el) =>
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90),
  );
  await shot(page, "04-listing-lokasi");

  await page.getByRole("tab", { name: /Spesifikasi/ }).click();
  await shot(page, "05-listing-spesifikasi");

  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page).toHaveURL(/\/admin\/properti\/[0-9a-f-]{36}\?baru=1/);
  propertyId = /properti\/([0-9a-f-]{36})/.exec(page.url())![1];

  // 3. Photos
  await page.getByRole("tab", { name: /Foto/ }).click();
  await page.locator("#photo-input").setInputFiles({
    name: "foto-contoh.jpg",
    mimeType: "image/jpeg",
    buffer: await samplePhoto(),
  });
  await expect(page.getByRole("button", { name: "Hapus foto 1" })).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll("img")].some((i) => i.complete && i.naturalWidth > 0),
      ),
    )
    .toBe(true);
  await shot(page, "06-listing-foto");

  // 4. Internal data and publication
  await page.getByRole("tab", { name: /Data Internal/ }).click();
  await expect(page.getByText("Memuat…")).toHaveCount(0);
  await shot(page, "07-listing-internal");
  await page.getByRole("tab", { name: /Publikasi/ }).click();
  await shot(page, "08-listing-publikasi");

  // 5. Listing table
  await page.goto("/admin/properti");
  await expect(page.getByText(TITLE)).toBeVisible();
  await shot(page, "09-daftar-properti");

  // 6. A sample lead for that listing
  const db = await database();
  try {
    await db.query(
      `INSERT INTO inquiries (property_id, name, phone, email, message, consent_given_at, updated_at)
       VALUES ($1, $2, '6281200000000', NULL, $3, now(), now())`,
      [propertyId, "Budi (contoh)", "Halo, rumah ini masih tersedia? Bisa survei hari Sabtu?"],
    );
  } finally {
    await db.end();
  }

  await page.goto("/admin");
  await shot(page, "02-dasbor");

  await page.goto("/admin/leads");
  await shot(page, "10-daftar-leads");
  await page.getByRole("link", { name: /Budi \(contoh\)/ }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Budi");
  await shot(page, "11-detail-lead", true);

  // 7. Titipan, komisi, staff, settings
  await page.goto("/admin/titipan");
  await shot(page, "12-daftar-titipan");
  await page.goto("/admin/komisi");
  await shot(page, "13-daftar-komisi");
  await page.goto(`/admin/komisi/baru?properti=${propertyId}`);
  await page.getByLabel("Komisi (%)").fill("2,5");
  await page.getByLabel("Komisi (%)").press("Tab");
  await shot(page, "14-catat-komisi", true);
  await page.goto("/admin/staff");
  await shot(page, "15-daftar-staff");
  await page.goto("/admin/staff/baru");
  await shot(page, "16-tambah-staff");
  await page.goto("/admin/pengaturan");
  await shot(page, "17-pengaturan");
});
