import { expect, test } from "@playwright/test";

// Visitor flow on a phone (PRD FR-01..FR-04): home -> search -> listing detail.

test.beforeEach(async ({ page }) => {
  // View/WA counters are business stats: keep test traffic out of them.
  await page.route("**/api/track/**", (route) => route.fulfill({ status: 204 }));
});

test("beranda tampil dan pencarian membuka hasil", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toBeVisible();

  await page.goto("/dijual");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/\d+ properti ditemukan/)).toBeVisible();
});

test("dari hasil pencarian ke detail listing", async ({ page }) => {
  await page.goto("/dijual");
  const firstCard = page.getByRole("article").first();
  const title = (await firstCard.getByRole("heading").first().innerText()).trim();
  await firstCard.getByRole("link").first().click();

  await expect(page).toHaveURL(/\/dijual\/[^/]+\/[^/]+\/[^/]+-[a-z0-9]{8}$/);
  // Next keeps the previous route mounted but hidden (React Activity): count visible h1s.
  await expect(page.locator("h1:visible")).toHaveCount(1);
  await expect(page.locator("h1:visible")).toHaveText(title);

  const wa = page.getByRole("link", { name: /WhatsApp/ }).first();
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/62\d+\?text=/);

  const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(jsonLd ?? "[]") as { "@type": string }[];
  expect(data.map((d) => d["@type"])).toEqual(["RealEstateListing", "BreadcrumbList"]);
});

test("halaman tidak dikenal memberi 404 dengan kotak cari", async ({ page }) => {
  const res = await page.goto("/halaman-yang-tidak-ada");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
  await page.getByLabel("Cari properti").fill("rumah");
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page).toHaveURL(/\/dijual\?q=rumah/);
});
