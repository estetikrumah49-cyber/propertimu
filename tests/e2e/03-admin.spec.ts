import { expect, test, type Page } from "@playwright/test";
import { INQUIRY_NAME, MARK, readState } from "./support";

// Admin flow (PRD FR-10, FR-13, FR-19): login, see the new lead, create a listing draft.

async function login(page: Page, email: string, password: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

test("halaman admin meminta login", async ({ page }) => {
  await page.goto("/admin/properti");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("password salah ditolak", async ({ page }) => {
  const { admin } = readState();
  await login(page, admin.email, "password-salah-123");
  await expect(page.getByText("Email atau password salah.")).toBeVisible();
});

test.describe("setelah login", () => {
  test.beforeEach(async ({ page }) => {
    const { admin } = readState();
    await login(page, admin.email, admin.password);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Halo, ${MARK} Admin`);
  });

  test("lead dari form tanya properti masuk", async ({ page }) => {
    await page.goto("/admin/leads");
    await expect(page.getByText(INQUIRY_NAME).first()).toBeVisible();
  });

  test("buat listing baru sebagai draf", async ({ page }) => {
    const title = `${MARK} Rumah uji otomatis ${Date.now()}`;
    await page.goto("/admin/properti/baru");

    await page.getByLabel("Judul listing").fill(title);
    await page.getByLabel("Jenis properti").selectOption("rumah");
    await page.getByLabel("Dijual atau disewa").selectOption("jual");
    await page.getByLabel("Harga", { exact: true }).fill("750000000");
    await page
      .getByLabel("Deskripsi")
      .fill("Listing dari tes otomatis E2E. Akan dihapus otomatis.");

    await page.getByRole("tab", { name: /Lokasi/ }).click();
    await page.getByLabel("Provinsi").selectOption("Jawa Barat");
    await page.getByLabel("Kota/kabupaten").selectOption({ label: "Kota Depok" });
    const district = page.getByLabel("Kecamatan");
    await expect(district.locator("option")).not.toHaveCount(1);
    await district.selectOption({ index: 1 });

    await page.getByRole("button", { name: "Simpan draf" }).click();
    await expect(page).toHaveURL(/\/admin\/properti\/[0-9a-f-]{36}\?baru=1/);
    await expect(page.getByLabel("Judul listing")).toHaveValue(title);

    await page.goto("/admin/properti");
    await expect(page.getByText(title)).toBeVisible();
  });
});
