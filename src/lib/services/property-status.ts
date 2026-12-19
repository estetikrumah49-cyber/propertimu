import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { ListingMode } from "@/lib/property-types";
import { propertyAccessScope } from "@/lib/services/admin-properties";
import {
  allowedNextStatuses,
  isPublicStatus,
  missingPublishRequirements,
  publishRequirements,
  type PublishRequirement,
} from "@/lib/publish-rules";
import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// Status and publication of a listing (PRD FR-16, FR-13 publish requirements, FR-11).
// Callers expire the public cache afterwards (revalidatePublicListing).

export type StatusResult = { ok: true } | { ok: false; error: string; missing?: string[] };

export type PublicationState = {
  status: PropertyStatus;
  listingMode: ListingMode;
  isFeatured: boolean;
  isVerified: boolean;
  verifiedAt: string | null;
  publishedAt: string | null;
  requirements: PublishRequirement[];
  allowedNext: PropertyStatus[];
};

const NOT_FOUND: StatusResult = { ok: false, error: "Listing tidak ditemukan." };

const stateSelect = {
  id: true,
  status: true,
  title: true,
  type: true,
  listingMode: true,
  price: true,
  city: true,
  latitude: true,
  longitude: true,
  isFeatured: true,
  isVerified: true,
  verifiedAt: true,
  publishedAt: true,
  _count: { select: { images: true } },
} as const;

async function findAccessible(user: CurrentUser, propertyId: string) {
  return getDb().property.findFirst({
    where: { AND: [{ id: propertyId }, propertyAccessScope(user)] },
    select: stateSelect,
  });
}

type Loaded = NonNullable<Awaited<ReturnType<typeof findAccessible>>>;

const checkInput = (p: Loaded) => ({ ...p, photoCount: p._count.images });

export async function getPublicationState(
  user: CurrentUser,
  propertyId: string,
): Promise<PublicationState | null> {
  const p = await findAccessible(user, propertyId);
  if (!p) return null;
  return {
    status: p.status,
    listingMode: p.listingMode,
    isFeatured: p.isFeatured,
    isVerified: p.isVerified,
    verifiedAt: p.verifiedAt?.toISOString() ?? null,
    publishedAt: p.publishedAt?.toISOString() ?? null,
    requirements: publishRequirements(checkInput(p)),
    allowedNext: allowedNextStatuses(p.status, p.listingMode),
  };
}

/**
 * Moves a listing to another status. Public statuses require the publish requirements;
 * published_at is set the first time a listing goes public. Leaving the public site
 * (draft, archived) also drops the "featured" flag.
 */
export async function changePropertyStatus(
  user: CurrentUser,
  propertyId: string,
  next: PropertyStatus,
): Promise<StatusResult> {
  const p = await findAccessible(user, propertyId);
  if (!p) return NOT_FOUND;
  if (p.status === next) return { ok: true };
  if (!allowedNextStatuses(p.status, p.listingMode).includes(next)) {
    return { ok: false, error: "Perubahan status ini tidak diizinkan." };
  }
  if (isPublicStatus(next)) {
    const missing = missingPublishRequirements(checkInput(p));
    if (missing.length > 0) {
      return { ok: false, error: "Listing belum bisa ditayangkan. Lengkapi dulu:", missing };
    }
  }

  // Only update if nobody changed the status in the meantime.
  const updated = await getDb().property.updateMany({
    where: { id: p.id, status: p.status },
    data: {
      status: next,
      ...(isPublicStatus(next) && !p.publishedAt ? { publishedAt: new Date() } : {}),
      ...(isPublicStatus(next) ? {} : { isFeatured: false }),
    },
  });
  if (updated.count === 0) {
    return { ok: false, error: "Status listing baru saja berubah. Muat ulang halaman." };
  }
  return { ok: true };
}

export async function setPropertyFeatured(
  user: CurrentUser,
  propertyId: string,
  featured: boolean,
): Promise<StatusResult> {
  const p = await findAccessible(user, propertyId);
  if (!p) return NOT_FOUND;
  if (featured && (p.status === "archived" || p.status === "draft")) {
    return { ok: false, error: "Hanya listing yang tayang yang bisa diunggulkan." };
  }
  await getDb().property.update({ where: { id: p.id }, data: { isFeatured: featured } });
  return { ok: true };
}

/** "Terverifikasi" badge: admin only, since it vouches for the listing to the public. */
export async function setPropertyVerified(
  user: CurrentUser,
  propertyId: string,
  verified: boolean,
): Promise<StatusResult> {
  if (user.role !== "admin") return { ok: false, error: "Hanya admin yang bisa memverifikasi." };
  const p = await findAccessible(user, propertyId);
  if (!p) return NOT_FOUND;
  if (p.isVerified === verified) return { ok: true };
  await getDb().property.update({
    where: { id: p.id },
    data: { isVerified: verified, verifiedAt: verified ? new Date() : null },
  });
  return { ok: true };
}

/**
 * Deletes a listing for everyone (soft delete via deleted_at, FR-13). Admin only (FR-11:
 * staff can only archive). Photos, documents and internal data are kept.
 */
export async function softDeleteProperty(
  user: CurrentUser,
  propertyId: string,
): Promise<StatusResult> {
  if (user.role !== "admin")
    return { ok: false, error: "Hanya admin yang bisa menghapus listing." };
  const p = await findAccessible(user, propertyId);
  if (!p) return NOT_FOUND;
  await getDb().property.update({
    where: { id: p.id },
    data: { deletedAt: new Date(), isFeatured: false },
  });
  return { ok: true };
}
