import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { LISTINGS_TAG, SITE_SETTINGS_TAG, listingTag } from "@/lib/cache-tags";
import type { PricePeriod } from "@/lib/format";
import { getActivePropertyTypes } from "@/lib/property-types/active";
import type { ListingMode, PropertyTypeCode } from "@/lib/property-types";
import type { PropertyTypeDefinition } from "@/lib/property-types/types";
import { staffContactNumber } from "@/lib/contact";
import { approximateLocation } from "@/lib/location-privacy";
import { describeSpecs, type SpecRow } from "@/lib/property-specs";
import { propertyPath } from "@/lib/public-urls";
import { cityDisplayName, citySlug } from "@/lib/regions";
import { getPropertyImageUrl } from "@/lib/storage";
import type { Certificate } from "@/lib/validators/property-form";
import { hideTestFixtures } from "@/lib/test-fixtures";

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

type Types = PropertyTypeDefinition[];

/**
 * Active types for a cached query. Tags the cache entry with the settings tag too, so
 * switching a type on or off (PRD FR-20) refreshes every public list.
 */
async function cachedTypes(): Promise<Types> {
  cacheTag(SITE_SETTINGS_TAG);
  return getActivePropertyTypes();
}

function listedWhere(types: Types): Prisma.PropertyWhereInput {
  return {
    deletedAt: null,
    status: { in: [...LISTED_STATUSES] },
    type: { in: types.map((t) => t.code) },
    ...hideTestFixtures(),
  };
}

function toCard(p: CardRow, types: Types): PublicPropertyCard {
  const def = types.find((t) => t.code === p.type);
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

  const types = await cachedTypes();
  const db = getDb();
  const where = listedWhere(types);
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
    featured: featured.map((p) => toCard(p, types)),
    latest: latest.map((p) => toCard(p, types)),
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

// --- Search pages (FR-02) --------------------------------------------------------------

export type SearchInput = {
  mode: ListingMode;
  type?: PropertyTypeCode;
  /** Stored city name (resolved from the URL slug). */
  city?: string;
  district?: string;
  q?: string;
  priceMin?: number;
  priceMax?: number;
  landMin?: number;
  buildingMin?: number;
  bedroomsMin?: number;
  bathroomsMin?: number;
  certificate?: string;
  period?: string;
  attrs: Record<string, string | true>;
  sort: "terbaru" | "harga-terendah" | "harga-tertinggi" | "luas-terbesar";
  page: number;
  pageSize: number;
};

export type SearchResult = {
  items: PublicPropertyCard[];
  total: number;
  page: number;
  pageCount: number;
};

function searchWhere(input: SearchInput, types: Types): Prisma.PropertyWhereInput {
  const and: Prisma.PropertyWhereInput[] = [listedWhere(types), { listingMode: input.mode }];
  if (input.type) and.push({ type: input.type });
  if (input.city) and.push({ city: input.city });
  if (input.district) and.push({ district: input.district });
  if (input.q) {
    const contains = { contains: input.q, mode: "insensitive" as const };
    and.push({
      OR: [
        { title: contains },
        { description: contains },
        { district: contains },
        { addressPublic: contains },
      ],
    });
  }
  if (input.priceMin || input.priceMax) {
    and.push({
      price: {
        ...(input.priceMin ? { gte: input.priceMin } : {}),
        ...(input.priceMax ? { lte: input.priceMax } : {}),
      },
    });
  }
  if (input.landMin) and.push({ landAreaM2: { gte: input.landMin } });
  if (input.buildingMin) and.push({ buildingAreaM2: { gte: input.buildingMin } });
  if (input.bedroomsMin) and.push({ bedrooms: { gte: input.bedroomsMin } });
  if (input.bathroomsMin) and.push({ bathrooms: { gte: input.bathroomsMin } });
  if (input.certificate) {
    and.push({ certificate: input.certificate as Prisma.PropertyWhereInput["certificate"] });
  }
  if (input.period) {
    and.push({ pricePeriod: input.period as Prisma.PropertyWhereInput["pricePeriod"] });
  }
  for (const [key, value] of Object.entries(input.attrs)) {
    and.push({ attributes: { path: [key], equals: value } });
  }
  return { AND: and };
}

function searchOrder(input: SearchInput): Prisma.PropertyOrderByWithRelationInput[] {
  const newest: Prisma.PropertyOrderByWithRelationInput[] = [
    { publishedAt: { sort: "desc", nulls: "last" } },
    { createdAt: "desc" },
  ];
  switch (input.sort) {
    case "harga-terendah":
      return [{ price: "asc" }, ...newest];
    case "harga-tertinggi":
      return [{ price: "desc" }, ...newest];
    case "luas-terbesar":
      // Land is what matters for plots; for buildings, floor area first.
      return input.type === "kavling"
        ? [{ landAreaM2: { sort: "desc", nulls: "last" } }, ...newest]
        : [
            { buildingAreaM2: { sort: "desc", nulls: "last" } },
            { landAreaM2: { sort: "desc", nulls: "last" } },
            ...newest,
          ];
    default:
      return newest;
  }
}

export async function searchPublicProperties(input: SearchInput): Promise<SearchResult> {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");

  const types = await cachedTypes();
  const db = getDb();
  const where = searchWhere(input, types);
  const total = await db.property.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / input.pageSize));
  const page = Math.min(input.page, pageCount);
  const rows = await db.property.findMany({
    where,
    select: cardSelect,
    orderBy: searchOrder(input),
    skip: (page - 1) * input.pageSize,
    take: input.pageSize,
  });
  return { items: rows.map((p) => toCard(p, types)), total, page, pageCount };
}

export type SearchFacets = {
  cities: { slug: string; name: string }[];
  /** Districts with listings in the chosen city. */
  districts: string[];
};

/** Choices for the city and district filters: only places that have listings. */
export async function getSearchFacets(
  mode: ListingMode,
  type: PropertyTypeCode | undefined,
  city: string | undefined,
): Promise<SearchFacets> {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");

  const types = await cachedTypes();
  const db = getDb();
  const where: Prisma.PropertyWhereInput = {
    AND: [listedWhere(types), { listingMode: mode }, type ? { type } : {}],
  };
  const [cityRows, districtRows] = await Promise.all([
    db.property.findMany({ where, select: { city: true }, distinct: ["city"] }),
    city
      ? db.property.findMany({
          where: { AND: [where, { city }] },
          select: { district: true },
          distinct: ["district"],
        })
      : Promise.resolve([]),
  ]);
  return {
    cities: cityRows
      .filter((c) => c.city)
      .map((c) => ({ slug: citySlug(c.city), name: cityDisplayName(c.city) }))
      .sort((a, b) => a.name.localeCompare(b.name, "id")),
    districts: districtRows
      .map((d) => d.district)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "id")),
  };
}

// --- Detail page (FR-03) ---------------------------------------------------------------

/** Statuses with a public detail page; sold/rented keep theirs with a banner (FR-02). */
const DETAIL_STATUSES = ["published", "negotiating", "sold", "rented"] as const;
export type DetailStatus = (typeof DETAIL_STATUSES)[number];

export type PublicPropertyDetail = {
  id: string;
  shortId: string;
  href: string;
  title: string;
  description: string;
  type: PropertyTypeCode;
  typeLabel: string;
  listingMode: ListingMode;
  status: DetailStatus;
  price: number;
  pricePeriod: PricePeriod;
  priceNegotiable: boolean;
  province: string;
  city: string;
  citySlug: string;
  cityLabel: string;
  district: string;
  addressPublic: string | null;
  /** Exact pin, or a shifted centre for the approximate circle (never the exact point). */
  location: { lat: number; lng: number; exact: boolean } | null;
  specs: SpecRow[];
  chips: string[];
  facilities: string[];
  images: { url: string; alt: string; width: number | null; height: number | null }[];
  isVerified: boolean;
  isFeatured: boolean;
  publishedAt: string | null;
  /** Assigned staff WhatsApp number (never the owner's, FR-04); null = agency number. */
  contactNumber: string | null;
};

const detailSelect = {
  id: true,
  shortId: true,
  slug: true,
  title: true,
  description: true,
  type: true,
  listingMode: true,
  status: true,
  price: true,
  pricePeriod: true,
  priceNegotiable: true,
  province: true,
  city: true,
  district: true,
  addressPublic: true,
  latitude: true,
  longitude: true,
  showExactLocation: true,
  landAreaM2: true,
  buildingAreaM2: true,
  bedrooms: true,
  bathrooms: true,
  certificate: true,
  attributes: true,
  facilities: true,
  isVerified: true,
  isFeatured: true,
  publishedAt: true,
  coverImageId: true,
  // Only the staff member's public WhatsApp number; no name or other profile data.
  assignedTo: { select: { phoneWa: true, isActive: true } },
  images: {
    select: { id: true, storagePath: true, altText: true, width: true, height: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  },
} satisfies Prisma.PropertySelect;

/** Public detail by short_id, or null when it does not exist or is not public. */
export async function getPublicPropertyDetail(
  shortId: string,
): Promise<PublicPropertyDetail | null> {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");

  const types = await cachedTypes();
  const p = await getDb().property.findFirst({
    where: {
      shortId,
      deletedAt: null,
      status: { in: [...DETAIL_STATUSES] },
      type: { in: types.map((t) => t.code) },
      ...hideTestFixtures(),
    },
    select: detailSelect,
  });
  if (!p) return null;
  cacheTag(listingTag(p.id));

  const def = types.find((t) => t.code === p.type);
  const lat = p.latitude?.toNumber();
  const lng = p.longitude?.toNumber();
  const attributes = (p.attributes ?? {}) as Record<string, unknown>;
  const specSource = {
    landAreaM2: p.landAreaM2?.toNumber() ?? null,
    buildingAreaM2: p.buildingAreaM2?.toNumber() ?? null,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    certificate: p.certificate as Certificate | null,
    attributes,
  };
  // Cover first, then the rest in the admin's order.
  const images = [...p.images].sort(
    (a, b) => Number(b.id === p.coverImageId) - Number(a.id === p.coverImageId),
  );
  const slugOfCity = citySlug(p.city);

  return {
    id: p.id,
    shortId: p.shortId,
    href: propertyPath({
      listingMode: p.listingMode,
      type: p.type,
      citySlug: slugOfCity,
      slug: p.slug,
    }),
    title: p.title,
    description: p.description,
    type: p.type as PropertyTypeCode,
    typeLabel: def?.label ?? p.type,
    listingMode: p.listingMode,
    status: p.status as DetailStatus,
    price: Number(p.price),
    pricePeriod: p.pricePeriod,
    priceNegotiable: p.priceNegotiable,
    province: p.province,
    city: p.city,
    citySlug: slugOfCity,
    cityLabel: cityDisplayName(p.city),
    district: p.district,
    addressPublic: p.addressPublic,
    location:
      lat === undefined || lng === undefined
        ? null
        : p.showExactLocation
          ? { lat, lng, exact: true }
          : { ...approximateLocation(p.id, lat, lng), exact: false },
    specs: def ? describeSpecs(def, specSource) : [],
    chips: def?.specSummary({ ...specSource, price: Number(p.price) }) ?? [],
    facilities: p.facilities,
    images: images.map((img) => ({
      url: getPropertyImageUrl(img.storagePath),
      alt: img.altText || p.title,
      width: img.width,
      height: img.height,
    })),
    isVerified: p.isVerified,
    isFeatured: p.isFeatured,
    publishedAt: p.publishedAt?.toISOString() ?? null,
    contactNumber: staffContactNumber(p.assignedTo),
  };
}

/** Listings of the same type in the same city (FR-03), newest first. */
export async function getRelatedProperties(
  propertyId: string,
  mode: ListingMode,
  type: PropertyTypeCode,
  city: string,
  take = 4,
): Promise<PublicPropertyCard[]> {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");

  const types = await cachedTypes();
  const rows = await getDb().property.findMany({
    where: {
      AND: [listedWhere(types), { listingMode: mode, type, city, id: { not: propertyId } }],
    },
    select: cardSelect,
    orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take,
  });
  return rows.map((p) => toCard(p, types));
}

export type SitemapData = {
  listings: { path: string; updatedAt: Date }[];
  /** Type × city pages that have at least one listing. */
  typeCities: { mode: ListingMode; type: PropertyTypeCode; citySlug: string; updatedAt: Date }[];
  /** Active types and their modes (plain data: cached results must be serialisable). */
  types: { code: PropertyTypeCode; modes: ListingMode[] }[];
};

/** Everything sitemap.xml lists (PRD 10.2): public listings and category pages. */
export async function getSitemapData(): Promise<SitemapData> {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");

  const types = await cachedTypes();
  const rows = await getDb().property.findMany({
    where: listedWhere(types),
    select: { slug: true, listingMode: true, type: true, city: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 45_000,
  });
  const combos = new Map<string, SitemapData["typeCities"][number]>();
  const listings = rows.map((r) => {
    const slug = citySlug(r.city);
    const key = `${r.listingMode}/${r.type}/${slug}`;
    const known = combos.get(key);
    if (!known || known.updatedAt < r.updatedAt) {
      combos.set(key, {
        mode: r.listingMode,
        type: r.type as PropertyTypeCode,
        citySlug: slug,
        updatedAt: r.updatedAt,
      });
    }
    return {
      path: propertyPath({
        listingMode: r.listingMode,
        type: r.type,
        citySlug: slug,
        slug: r.slug,
      }),
      updatedAt: r.updatedAt,
    };
  });
  return {
    listings,
    typeCities: [...combos.values()],
    types: types.map((t) => ({ code: t.code, modes: Object.keys(t.modes) as ListingMode[] })),
  };
}
