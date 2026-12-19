import type { MetadataRoute } from "next";
import type { ListingMode } from "@/lib/property-types";
import { listingPath } from "@/lib/public-urls";
import { absolute } from "@/lib/seo";
import { getSitemapData } from "@/lib/services/public-properties";

// sitemap.xml (PRD 10.2): static pages, category pages and every public listing.
// Filtered URLs (query strings) are left out: they are noindex.

const STATIC_PATHS = [
  "/",
  "/titip-properti",
  "/tentang",
  "/kontak",
  "/kebijakan-privasi",
  "/syarat-ketentuan",
];
const MODES: ListingMode[] = ["jual", "sewa"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { listings, typeCities, types } = await getSitemapData();
  const newest = listings[0]?.updatedAt;
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: absolute(path),
    changeFrequency: path === "/" ? "daily" : "monthly",
    priority: path === "/" ? 1 : 0.4,
    ...(path === "/" && newest && { lastModified: newest }),
  }));
  for (const mode of MODES) {
    entries.push({ url: absolute(listingPath(mode)), changeFrequency: "daily", priority: 0.8 });
    for (const t of types.filter((t) => t.modes.includes(mode))) {
      entries.push({
        url: absolute(listingPath(mode, t.code)),
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  }
  for (const c of typeCities) {
    entries.push({
      url: absolute(listingPath(c.mode, c.type, c.citySlug)),
      lastModified: c.updatedAt,
      changeFrequency: "daily",
      priority: 0.6,
    });
  }
  for (const l of listings) {
    entries.push({
      url: absolute(l.path),
      lastModified: l.updatedAt,
      changeFrequency: "weekly",
      priority: 0.9,
    });
  }
  return entries;
}
