import { expect, test, type Page } from "@playwright/test";
import { readState } from "./support";

// PRD 9.1: security headers are sent, and the Content-Security-Policy does not break
// anything (photos, maps, uploads). Fails on any CSP violation the browser reports.

function collectCspViolations(page: Page): string[] {
  const violations: string[] = [];
  page.on("console", (msg) => {
    if (/Content Security Policy/i.test(msg.text())) violations.push(msg.text());
  });
  return violations;
}

async function scrollThrough(page: Page) {
  // Lazy parts (map, images) load when they come into view.
  for (let y = 0; y < 8; y++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(250);
  }
  await page.waitForLoadState("networkidle");
}

test("header keamanan terkirim", async ({ request }) => {
  for (const path of ["/", "/admin/login"]) {
    const res = await request.get(path);
    const h = res.headers();
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"], path).toBe("nosniff");
    expect(h["x-frame-options"], path).toBe("DENY");
    expect(h["referrer-policy"], path).toBeTruthy();
    expect(h["x-powered-by"], path).toBeUndefined();
  }
});

test("halaman publik tanpa pelanggaran CSP", async ({ page }) => {
  await page.route("**/api/track/**", (route) => route.fulfill({ status: 204 }));
  const violations = collectCspViolations(page);
  for (const path of ["/", "/dijual", "/titip-properti", "/kontak"]) {
    await page.goto(path);
    await scrollThrough(page);
  }
  await page.goto("/dijual");
  await page.getByRole("article").first().getByRole("link").first().click();
  await expect(page.locator("h1:visible")).toHaveCount(1);
  await scrollThrough(page);
  expect(violations).toEqual([]);
});

test("panel admin (form listing dan peta) tanpa pelanggaran CSP", async ({ page }) => {
  const violations = collectCspViolations(page);
  const { admin } = readState();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/properti");
  await page
    .getByRole("link", { name: /\[E2E\] Rumah dijual/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/admin\/properti\/[0-9a-f-]{36}/);
  await page.getByRole("tab", { name: /Lokasi/ }).click();
  await page.waitForLoadState("networkidle");
  await page.getByRole("tab", { name: /Foto/ }).click();
  await page.waitForLoadState("networkidle");
  expect(violations).toEqual([]);
});

test("logout lewat tautan dari situs lain minta konfirmasi", async ({ page }) => {
  const { admin } = readState();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  const res = await page.request.get("/admin/keluar", {
    headers: { "sec-fetch-site": "cross-site" },
    maxRedirects: 0,
  });
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('<form method="post" action="/admin/keluar">');
  // Still signed in.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin$/);
});
