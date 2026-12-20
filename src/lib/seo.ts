import type { Metadata } from "next";
import type { PricePeriod } from "@/lib/format";
import type { ListingMode } from "@/lib/property-types";

// SEO helpers (PRD 10.2). Pure: metadata objects and JSON-LD built from plain data.

/** Absolute site origin without a trailing slash. */
export function siteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

export function absolute(path: string): string {
  return path.startsWith("http") ? path : `${siteOrigin()}${path}`;
}

/** Plain text, collapsed whitespace, cut on a word boundary for meta descriptions. */
export function metaDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[,.;:\s]+$/, "")}…`;
}

export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; alt: string } | null;
  noindex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const images = input.image ? [{ url: input.image.url, alt: input.image.alt }] : undefined;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      title: input.title,
      description: input.description,
      url: input.path,
      type: input.type ?? "website",
      locale: "id_ID",
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: input.title,
      description: input.description,
      images: images?.map((i) => i.url),
    },
    ...(input.noindex && { robots: { index: false, follow: true } }),
  };
}

/**
 * Filtered or paginated listing pages (any query string) are not indexed; their
 * canonical points at the base path (PRD 10.2: avoid duplicate pages).
 */
export function hasQuery(params: Record<string, string | string[] | undefined>): boolean {
  return Object.values(params).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)));
}

/** JSON for a <script type="application/ld+json">, safe against "</script>" in text. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028|\u2029/g, " ");
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

const PERIOD_UNIT: Partial<Record<PricePeriod, string>> = {
  harian: "DAY",
  bulanan: "MON",
  tahunan: "ANN",
};

export function listingJsonLd(p: {
  title: string;
  description: string;
  path: string;
  images: string[];
  price: number;
  pricePeriod: PricePeriod;
  listingMode: ListingMode;
  closed: boolean;
  district: string;
  city: string;
  province: string;
  publishedAt: string | null;
  brandName: string;
}) {
  const unit = PERIOD_UNIT[p.pricePeriod];
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    description: metaDescription(p.description || p.title, 300),
    url: absolute(p.path),
    image: p.images.slice(0, 5),
    ...(p.publishedAt && { datePosted: p.publishedAt }),
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "IDR",
      businessFunction: `https://purl.org/goodrelations/v1#${p.listingMode === "jual" ? "Sell" : "LeaseOut"}`,
      availability: `https://schema.org/${p.closed ? "SoldOut" : "InStock"}`,
      ...(unit && {
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: p.price,
          priceCurrency: "IDR",
          unitCode: unit,
        },
      }),
      seller: { "@type": "RealEstateAgent", name: p.brandName, url: siteOrigin() },
    },
    contentLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        ...(p.district && { streetAddress: p.district }),
        addressLocality: p.city,
        addressRegion: p.province,
        addressCountry: "ID",
      },
    },
  };
}

/**
 * Token of Google Search Console's HTML-tag verification. Accepts the bare token or the
 * whole <meta> tag Google shows; anything else is ignored so a typo cannot break the page.
 */
export function googleSiteVerification(raw: string | undefined): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  const token = /content=["']([^"']+)["']/.exec(value)?.[1] ?? value;
  return /^[A-Za-z0-9_-]{20,100}$/.test(token) ? token : undefined;
}
