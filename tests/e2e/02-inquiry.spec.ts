import { expect, test } from "@playwright/test";
import { INQUIRY_NAME } from "./support";

// "Tanya Properti Ini" (PRD FR-05). The lead is checked by 03-admin.spec.ts (files run in name order).

test.beforeEach(async ({ page }) => {
  await page.route("**/api/track/**", (route) => route.fulfill({ status: 204 }));
});

test("kirim pertanyaan dari halaman detail", async ({ page }) => {
  await page.goto("/disewa");
  await page.getByRole("article").first().getByRole("link").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const submit = page.getByRole("button", { name: "Kirim pertanyaan" });
  await submit.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Periksa kembali isian Anda." }),
  ).toBeVisible();

  await page.getByLabel("Nama").fill(INQUIRY_NAME);
  await page.getByLabel("Nomor WhatsApp").fill("081234567890");
  await page.getByLabel("Pesan").fill("Pesan otomatis dari tes E2E. Abaikan.");
  await page.getByRole("checkbox", { name: /Saya setuju/ }).check();
  await submit.click();

  await expect(
    page.getByRole("status").filter({ hasText: "Pesan Anda sudah terkirim." }),
  ).toBeVisible();
});
