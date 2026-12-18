"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { setPropertyArchived, setPropertyFeatured } from "@/lib/services/admin-properties";
import { createProperty, updateProperty, type SaveResult } from "@/lib/services/property-editor";
import {
  deletePhoto,
  reorderPhotos,
  setCoverPhoto,
  updatePhotoAltText,
  type PhotoResult,
} from "@/lib/services/property-photos";
import { propertyFormSchema } from "@/lib/validators/property-form";
import {
  altTextSchema,
  photoRefSchema,
  reorderPhotosSchema,
} from "@/lib/validators/property-photos";

// Quick actions on the admin listing table (PRD FR-12). Every action re-checks the
// session and the user's access to the listing on the server (FR-10, FR-11).

const quickActionSchema = z.object({
  propertyId: z.uuid(),
  value: z.enum(["true", "false"]).transform((v) => v === "true"),
});

function parse(formData: FormData) {
  return quickActionSchema.safeParse({
    propertyId: formData.get("propertyId"),
    value: formData.get("value"),
  });
}

/**
 * Saves tabs "Info Dasar" + "Spesifikasi" (FR-13). `propertyId` null creates a draft.
 * The raw form values are validated again here with the same schema as the browser.
 */
export async function savePropertyAction(
  propertyId: string | null,
  values: unknown,
): Promise<SaveResult> {
  const user = await requireUser();
  const id = propertyId === null ? null : z.uuid().safeParse(propertyId);
  if (id && !id.success) return { ok: false, error: "Listing tidak ditemukan." };

  const parsed = propertyFormSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Periksa kembali isian yang ditandai.", fieldErrors };
  }

  const result = id
    ? await updateProperty(user, id.data, parsed.data)
    : await createProperty(user, parsed.data);
  if (result.ok) revalidatePath("/admin/properti");
  return result;
}

export async function toggleFeaturedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return;
  await setPropertyFeatured(user, parsed.data.propertyId, parsed.data.value);
  refresh();
}

export async function toggleArchivedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return;
  await setPropertyArchived(user, parsed.data.propertyId, parsed.data.value);
  refresh();
}

// Photo manager actions (FR-14). Upload goes through the route handler
// /api/admin/properti/[id]/foto so the browser can show progress.

export async function deletePhotoAction(propertyId: string, photoId: string): Promise<PhotoResult> {
  const user = await requireUser();
  const parsed = photoRefSchema.safeParse({ propertyId, photoId });
  if (!parsed.success) return { ok: false, error: "Foto tidak ditemukan." };
  return deletePhoto(user, parsed.data.propertyId, parsed.data.photoId);
}

export async function setCoverPhotoAction(
  propertyId: string,
  photoId: string,
): Promise<PhotoResult> {
  const user = await requireUser();
  const parsed = photoRefSchema.safeParse({ propertyId, photoId });
  if (!parsed.success) return { ok: false, error: "Foto tidak ditemukan." };
  return setCoverPhoto(user, parsed.data.propertyId, parsed.data.photoId);
}

export async function reorderPhotosAction(
  propertyId: string,
  photoIds: string[],
): Promise<PhotoResult> {
  const user = await requireUser();
  const parsed = reorderPhotosSchema.safeParse({ propertyId, photoIds });
  if (!parsed.success) return { ok: false, error: "Urutan foto tidak valid." };
  return reorderPhotos(user, parsed.data.propertyId, parsed.data.photoIds);
}

export async function updatePhotoAltTextAction(
  propertyId: string,
  photoId: string,
  altText: string,
): Promise<PhotoResult> {
  const user = await requireUser();
  const parsed = altTextSchema.safeParse({ propertyId, photoId, altText });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Teks tidak valid." };
  }
  return updatePhotoAltText(user, parsed.data.propertyId, parsed.data.photoId, parsed.data.altText);
}
