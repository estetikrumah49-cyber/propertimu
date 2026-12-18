import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { propertyAccessScope } from "@/lib/services/admin-properties";
import { deletePropertyImages, getPropertyImageUrl, uploadPropertyImage } from "@/lib/storage";
import { MAX_IMAGES_PER_PROPERTY } from "@/lib/storage-rules";

// Listing photos (PRD FR-14): upload, order, cover, alt text, delete. Every call checks
// that the user may edit the listing (FR-11). The cover is properties.cover_image_id;
// when it is missing, the first photo in order becomes the cover.

export type PhotoView = {
  id: string;
  url: string;
  altText: string;
  width: number | null;
  height: number | null;
  isCover: boolean;
};

export type PhotoResult = { ok: true; photos: PhotoView[] } | { ok: false; error: string };

const notFound: PhotoResult = {
  ok: false,
  error: "Listing tidak ditemukan atau Anda tidak berhak.",
};

async function findAccessible(user: CurrentUser, propertyId: string) {
  return getDb().property.findFirst({
    where: { AND: [{ id: propertyId }, propertyAccessScope(user)] },
    select: { id: true, coverImageId: true },
  });
}

async function loadPhotos(propertyId: string): Promise<PhotoView[]> {
  const property = await getDb().property.findUniqueOrThrow({
    where: { id: propertyId },
    select: {
      coverImageId: true,
      images: {
        select: { id: true, storagePath: true, altText: true, width: true, height: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
    },
  });
  return property.images.map((img) => ({
    id: img.id,
    url: getPropertyImageUrl(img.storagePath),
    altText: img.altText ?? "",
    width: img.width,
    height: img.height,
    isCover: img.id === property.coverImageId,
  }));
}

/** Makes sure a listing with photos always has a cover (first photo by order). */
async function ensureCover(propertyId: string) {
  const property = await getDb().property.findUniqueOrThrow({
    where: { id: propertyId },
    select: { coverImageId: true },
  });
  if (property.coverImageId) return;
  const first = await getDb().propertyImage.findFirst({
    where: { propertyId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (first) {
    await getDb().property.update({ where: { id: propertyId }, data: { coverImageId: first.id } });
  }
}

export async function listPhotos(
  user: CurrentUser,
  propertyId: string,
): Promise<PhotoView[] | null> {
  const property = await findAccessible(user, propertyId);
  return property ? loadPhotos(property.id) : null;
}

export async function addPhoto(
  user: CurrentUser,
  propertyId: string,
  bytes: Uint8Array,
  dims: { width: number; height: number },
): Promise<PhotoResult> {
  const property = await findAccessible(user, propertyId);
  if (!property) return notFound;

  const db = getDb();
  const count = await db.propertyImage.count({ where: { propertyId } });
  if (count >= MAX_IMAGES_PER_PROPERTY) {
    return { ok: false, error: `Maksimal ${MAX_IMAGES_PER_PROPERTY} foto per listing.` };
  }

  // Type and size are checked from the bytes inside uploadPropertyImage (PRD 9.1).
  const uploaded = await uploadPropertyImage(propertyId, bytes);
  if (!uploaded.ok) return uploaded;

  try {
    const last = await db.propertyImage.aggregate({
      where: { propertyId },
      _max: { sortOrder: true },
    });
    await db.propertyImage.create({
      data: {
        propertyId,
        storagePath: uploaded.path,
        sortOrder: (last._max.sortOrder ?? -1) + 1,
        width: dims.width,
        height: dims.height,
      },
    });
  } catch (e) {
    // Do not leave an orphaned object in the bucket.
    await deletePropertyImages([uploaded.path]).catch(() => undefined);
    throw e;
  }

  await ensureCover(propertyId);
  return { ok: true, photos: await loadPhotos(propertyId) };
}

export async function deletePhoto(
  user: CurrentUser,
  propertyId: string,
  photoId: string,
): Promise<PhotoResult> {
  const property = await findAccessible(user, propertyId);
  if (!property) return notFound;

  const image = await getDb().propertyImage.findFirst({
    where: { id: photoId, propertyId },
    select: { id: true, storagePath: true },
  });
  if (!image) return { ok: true, photos: await loadPhotos(propertyId) };

  // cover_image_id is ON DELETE SET NULL, so removing the cover just clears it.
  await getDb().propertyImage.delete({ where: { id: image.id } });
  await deletePropertyImages([image.storagePath]).catch(() => {
    // The row is gone; a leftover object is harmless and can be cleaned up later.
  });
  await ensureCover(propertyId);
  return { ok: true, photos: await loadPhotos(propertyId) };
}

export async function reorderPhotos(
  user: CurrentUser,
  propertyId: string,
  photoIds: string[],
): Promise<PhotoResult> {
  const property = await findAccessible(user, propertyId);
  if (!property) return notFound;

  const db = getDb();
  const existing = await db.propertyImage.findMany({
    where: { propertyId },
    select: { id: true },
  });
  const known = new Set(existing.map((i) => i.id));
  if (photoIds.length !== known.size || photoIds.some((id) => !known.has(id))) {
    return { ok: false, error: "Daftar foto sudah berubah. Muat ulang halaman lalu coba lagi." };
  }

  await db.$transaction(
    photoIds.map((id, index) =>
      db.propertyImage.update({ where: { id }, data: { sortOrder: index } }),
    ),
  );
  return { ok: true, photos: await loadPhotos(propertyId) };
}

export async function setCoverPhoto(
  user: CurrentUser,
  propertyId: string,
  photoId: string,
): Promise<PhotoResult> {
  const property = await findAccessible(user, propertyId);
  if (!property) return notFound;
  const image = await getDb().propertyImage.findFirst({
    where: { id: photoId, propertyId },
    select: { id: true },
  });
  if (!image) return { ok: false, error: "Foto tidak ditemukan." };
  await getDb().property.update({ where: { id: propertyId }, data: { coverImageId: image.id } });
  return { ok: true, photos: await loadPhotos(propertyId) };
}

export async function updatePhotoAltText(
  user: CurrentUser,
  propertyId: string,
  photoId: string,
  altText: string,
): Promise<PhotoResult> {
  const property = await findAccessible(user, propertyId);
  if (!property) return notFound;
  const result = await getDb().propertyImage.updateMany({
    where: { id: photoId, propertyId },
    data: { altText: altText || null },
  });
  if (result.count === 0) return { ok: false, error: "Foto tidak ditemukan." };
  return { ok: true, photos: await loadPhotos(propertyId) };
}
