import type { MetadataRoute } from "next";
import { absolute, siteOrigin } from "@/lib/seo";

// robots.txt (PRD 10.2): everything public is crawlable except the admin panel and APIs.

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: absolute("/sitemap.xml"),
    host: siteOrigin(),
  };
}
