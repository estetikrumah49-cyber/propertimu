import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import {
  ADMIN_PROPERTY_PAGE_SIZE,
  UNASSIGNED,
  type AdminPropertyListQuery,
  type AdminPropertySort,
} from "@/lib/validators/admin-property-list";

// Admin listing table (PRD FR-12) and its quick actions. Access follows FR-11:
// admins see every listing, staff only the ones they created or are assigned to.
// Soft-deleted listings (deleted_at) never show up here.

export function propertyAccessScope(user: CurrentUser): Prisma.PropertyWhereInput {
  if (user.role === "admin") return { deletedAt: null };
  return { deletedAt: null, OR: [{ createdById: user.id }, { assignedToId: user.id }] };
}

const SORT_ORDER: Record<AdminPropertySort, Prisma.PropertyOrderByWithRelationInput[]> = {
  diubah: [{ updatedAt: "desc" }],
  terbaru: [{ createdAt: "desc" }],
  "harga-tertinggi": [{ price: "desc" }, { updatedAt: "desc" }],
  "harga-terendah": [{ price: "asc" }, { updatedAt: "desc" }],
  dilihat: [{ viewCount: "desc" }, { updatedAt: "desc" }],
  "klik-wa": [{ waClickCount: "desc" }, { updatedAt: "desc" }],
};

const listSelect = {
  id: true,
  shortId: true,
  title: true,
  type: true,
  listingMode: true,
  status: true,
  price: true,
  pricePeriod: true,
  city: true,
  district: true,
  isFeatured: true,
  isVerified: true,
  viewCount: true,
  waClickCount: true,
  updatedAt: true,
  assignedTo: { select: { fullName: true } },
} satisfies Prisma.PropertySelect;

export type AdminPropertyRow = Prisma.PropertyGetPayload<{ select: typeof listSelect }>;

export type AdminPropertyList = {
  rows: AdminPropertyRow[];
  total: number;
  page: number;
  pageCount: number;
};

function buildWhere(user: CurrentUser, query: AdminPropertyListQuery): Prisma.PropertyWhereInput {
  const and: Prisma.PropertyWhereInput[] = [propertyAccessScope(user)];

  // Archived listings are hidden unless explicitly filtered for.
  and.push(query.status ? { status: query.status } : { status: { not: "archived" } });
  if (query.jenis) and.push({ type: query.jenis });
  if (query.mode) and.push({ listingMode: query.mode });
  if (query.staff && user.role === "admin") {
    and.push({ assignedToId: query.staff === UNASSIGNED ? null : query.staff });
  }
  if (query.q) {
    and.push({
      OR: [
        { title: { contains: query.q, mode: "insensitive" } },
        { city: { contains: query.q, mode: "insensitive" } },
        { district: { contains: query.q, mode: "insensitive" } },
        { shortId: query.q.toLowerCase() },
      ],
    });
  }
  return { AND: and };
}

export async function listAdminProperties(
  user: CurrentUser,
  query: AdminPropertyListQuery,
): Promise<AdminPropertyList> {
  const db = getDb();
  const where = buildWhere(user, query);
  const total = await db.property.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_PROPERTY_PAGE_SIZE));
  const page = Math.min(query.hal, pageCount);

  const rows = await db.property.findMany({
    where,
    select: listSelect,
    orderBy: SORT_ORDER[query.urut],
    skip: (page - 1) * ADMIN_PROPERTY_PAGE_SIZE,
    take: ADMIN_PROPERTY_PAGE_SIZE,
  });

  return { rows, total, page, pageCount };
}

/** Staff list for the "assigned staff" filter (admins only, PRD FR-12). */
export async function listStaffOptions(): Promise<{ id: string; fullName: string }[]> {
  return getDb().profile.findMany({
    select: { id: true, fullName: true },
    orderBy: { fullName: "asc" },
  });
}

export type QuickActionResult = { ok: true } | { ok: false; error: string };

async function findAccessible(user: CurrentUser, propertyId: string) {
  return getDb().property.findFirst({
    where: { AND: [{ id: propertyId }, propertyAccessScope(user)] },
    select: { id: true, status: true },
  });
}

export async function setPropertyFeatured(
  user: CurrentUser,
  propertyId: string,
  featured: boolean,
): Promise<QuickActionResult> {
  const property = await findAccessible(user, propertyId);
  if (!property) return { ok: false, error: "Listing tidak ditemukan." };
  await getDb().property.update({ where: { id: property.id }, data: { isFeatured: featured } });
  return { ok: true };
}

/**
 * Archive hides a listing everywhere public; restoring puts it back to draft so it has to
 * pass the publish checks again (those arrive with FR-16 in M2.6).
 */
export async function setPropertyArchived(
  user: CurrentUser,
  propertyId: string,
  archived: boolean,
): Promise<QuickActionResult> {
  const property = await findAccessible(user, propertyId);
  if (!property) return { ok: false, error: "Listing tidak ditemukan." };
  if (archived === (property.status === "archived")) return { ok: true };
  await getDb().property.update({
    where: { id: property.id },
    data: archived ? { status: "archived", isFeatured: false } : { status: "draft" },
  });
  return { ok: true };
}
