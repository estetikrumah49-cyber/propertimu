import { expect, test, type APIRequestContext } from "@playwright/test";
import { readState } from "./support";

// PRD 9.2: owner and internal data (owners, property_internal, owner_documents,
// commissions) must never appear in public pages, neither in the HTML nor in the RSC
// payload a client-side navigation fetches.

const KEYWORDS = /min_?price|minPrice|commission|owner|internal/i;
/** Listing detail: /{mode}/{type}/{city}/{slug-shortId}. */
const isDetail = (path: string) =>
  /^\/(dijual|disewa)\/[^/]+\/[^/]+\/[^/]+-[a-z0-9]{8}$/.test(path);

async function publicPaths(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
}

async function bodies(request: APIRequestContext, path: string): Promise<string[]> {
  const html = await request.get(path);
  expect(html.status(), path).toBe(200);
  const rsc = await request.get(path, { headers: { RSC: "1" } });
  return [await html.text(), await rsc.text()];
}

test("halaman detail publik tidak memuat data internal", async ({ request }) => {
  const { secrets } = readState();
  const paths = await publicPaths(request);
  const details = paths.filter(isDetail);
  expect(details.length).toBeGreaterThan(0);

  let checkedSecrets = 0;
  for (const path of details) {
    for (const body of await bodies(request, path)) {
      expect(body.match(KEYWORDS)?.[0], `kata kunci internal di ${path}`).toBeUndefined();
      const own = secrets.find((s) => path.endsWith(`-${s.path}`));
      for (const value of own?.values ?? []) {
        checkedSecrets++;
        expect(body.includes(value), `nilai internal "${value}" di ${path}`).toBe(false);
      }
    }
  }
  // The seed data has listings with owners and internal notes; make sure they were checked.
  expect(checkedSecrets).toBeGreaterThan(0);
});

test("halaman publik lain tidak memuat nilai internal listing mana pun", async ({ request }) => {
  const values = readState().secrets.flatMap((s) => s.values);
  const paths = (await publicPaths(request)).filter((p) => !isDetail(p));
  for (const path of [...paths, "/dijual?urut=harga-terendah", "/sitemap.xml"]) {
    for (const body of await bodies(request, path)) {
      for (const value of values) {
        expect(body.includes(value), `nilai internal "${value}" di ${path}`).toBe(false);
      }
    }
  }
});
