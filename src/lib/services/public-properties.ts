import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { LISTINGS_TAG } from "@/lib/cache-tags";
import type { PricePeriod } from "@/lib/format";
import { getActivePropertyTypes } from "@/lib/property-types/active";
import type { ListingMode, PropertyTypeCode } from "@/lib/property-types";
import { propertyPath } from "@/lib/public-urls";
import { cityDisplayName, citySlug } from "@/lib/regions";
import { getPropertyImageUrl } from "@/lib/storage";

// Public listing data (PRD FR-01, FR-02). Only columns that are safe for the public are
// selected (PRD 9.2): never owner, internal, document or commission data, never staff
// contact here. Cached with the "listings" tag, which admin changes expire (FR-16).

/** Statuses that appear in public lists (FR-02: sold/rented only keep their detail page). */
const LISTED_STATUSES = ["published", "negotiating"] as const;

export type PublicPropertyCard = {
  id: string;
  href: string;
  title: string;
  type: PropertyTypeCode;
  typeLabel: string;
  listingMode: ListingMode;
  status: "published" | "negotiating";
  price: number;
  pricePeriod: PricePeriod;
  location: string;
  imageUrl: string | null;
  imageAlt: string;
  specs: string[];
  isFeatured: boolean;
  isVerified: boolean;
};

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  type: true,
  listingMode: true,
  status: true,
  price: true,
  pricePeriod: true,
  city: true,
  district: true,
  landAreaM2: true,
  buildingAreaM2: true,
  bedrooms: true,
  bathrooms: true,
  attributes: true,
  isFeatured: true,
  isVerified: true,
  coverImage: { select: { storagePath: true, altText: true } },
  images: {
    select: { storagePath: true, altText: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    take: 1,
  },
} satisfies Prisma.PropertySelect;

type CardRow = Prisma.PropertyGetPayload<{ select: typeof cardSelect }>;

function activeTypeCodes(): PropertyTypeCode[] {
  return getActivePropertyTypes().map((t) => t.code);
}

function listedWhere(): Prisma.PropertyWhereInput {
  return {
    deletedAt: null,
    status: { in: [...LISTED_STATUSES] },
    type: { in: activeTypeCodes() },
  };
}

function toCard(p: CardRow): PublicPropertyCard {
  const def = getActivePropertyTypes().find((t) => t.code === p.type);
  const image = p.coverImage ?? p.images[0] ?? null;
  const price = Number(p.price);
  return {
    id: p.id,
    href: propertyPath({
      listingMode: p.listingMode,
      type: p.type,
      citySlug: citySlug(p.city),
      slug: p.slug,
    }),
    title: p.title,
    type: p.type as PropertyTypeCode,
    typeLabel: def?.label ?? p.type,
    listingMode: p.listingMode,
    status: p.status as PublicPropertyCard["status"],
    price,
    pricePeriod: p.pricePeriod,
    location: [p.district, cityDisplayName(p.city)].filter(Boolean).join(", "),
    imageUrl: image ? getPropertyImageUrl(image.storagePath) : null,
    imageAlt: image?.altText || p.title,
    specs:
      def?.specSummary({
        landAreaM2: p.landAreaM2?.toNumber() ?? null,
        buildingAreaM2: p.buildingAreaM2?.toNumber() ?? null,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        price,
        attributes: (p.attributes ?? {}) as Record<string, unknown>,
      }) ?? [],
    isFeatured: p.isFeatured,
    isVerified: p.isVerified,
  };
}

export type HomeData = {
  featured: PublicPropertyCard[];
  latest: PublicPropertyCard[];
  /** Listed count per active type and mode, for the category tiles. */
  typeCounts: { type: PropertyTypeCode; mode: ListingMode; count: number }[];
  /** Cities that have listed properties, for the quick search. */
  cities: { slug: string; name: string }[];
};

export async function getHomeData(): Promise<HomeData> {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");

  const db = getDb();
  const where = listedWhere();
  const [featured, latest, groups, cityRows] = await Promise.all([
    db.property.findMany({
      where: { ...where, isFeatured: true },
      select: cardSelect,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 6,
    }),
    db.property.findMany({
      where,
      select: cardSelect,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 8,
    }),
    db.property.groupBy({ by: ["type", "listingMode"], where, _count: { _all: true } }),
    db.property.findMany({ where, select: { city: true }, distinct: ["city"] }),
  ]);

  return {
    featured: featured.map(toCard),
    latest: latest.map(toCard),
    typeCounts: groups.map((g) => ({
      type: g.type as PropertyTypeCode,
      mode: g.listingMode,
      count: g._count._all,
    })),
    cities: cityRows
      .filter((c) => c.city)
      .map((c) => ({ slug: citySlug(c.city), name: cityDisplayName(c.city) }))
      .sort((a, b) => a.name.localeCompare(b.name, "id")),
  };
}
