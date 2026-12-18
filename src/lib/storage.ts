import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  DOCUMENT_URL_TTL_SECONDS,
  OWNER_DOCUMENTS_BUCKET,
  PROPERTY_IMAGES_BUCKET,
  buildObjectPath,
  checkDocumentFile,
  checkImageFile,
  publicImageUrl,
} from "@/lib/storage-rules";

// Supabase Storage helpers (PRD FR-14, FR-15). Server only: callers must check the
// user's permission (requireUser/requireRole) before calling these.

export type UploadResult = { ok: true; path: string } | { ok: false; error: string };

async function upload(bucket: string, path: string, bytes: Uint8Array, contentType: string) {
  const { error } = await createSupabaseAdminClient()
    .storage.from(bucket)
    .upload(path, bytes, { contentType, upsert: false, cacheControl: "31536000" });
  return error;
}

export async function uploadPropertyImage(
  propertyId: string,
  bytes: Uint8Array,
): Promise<UploadResult> {
  const check = checkImageFile(bytes);
  if (!check.ok) return check;
  const path = buildObjectPath(propertyId, check.mime);
  const error = await upload(PROPERTY_IMAGES_BUCKET, path, bytes, check.mime);
  return error ? { ok: false, error: "Gagal mengunggah foto. Coba lagi." } : { ok: true, path };
}

export async function uploadOwnerDocument(
  propertyId: string,
  bytes: Uint8Array,
): Promise<UploadResult> {
  const check = checkDocumentFile(bytes);
  if (!check.ok) return check;
  const path = buildObjectPath(propertyId, check.mime);
  const error = await upload(OWNER_DOCUMENTS_BUCKET, path, bytes, check.mime);
  return error ? { ok: false, error: "Gagal mengunggah dokumen. Coba lagi." } : { ok: true, path };
}

async function remove(bucket: string, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await createSupabaseAdminClient().storage.from(bucket).remove(paths);
  if (error) throw new Error(`Storage delete failed: ${error.message}`);
}

export const deletePropertyImages = (paths: string[]) => remove(PROPERTY_IMAGES_BUCKET, paths);
export const deleteOwnerDocuments = (paths: string[]) => remove(OWNER_DOCUMENTS_BUCKET, paths);

/** Short-lived link to a private owner document (PRD 9.2). */
export async function createDocumentSignedUrl(
  path: string,
  downloadName?: string,
): Promise<string> {
  const { data, error } = await createSupabaseAdminClient()
    .storage.from(OWNER_DOCUMENTS_BUCKET)
    .createSignedUrl(
      path,
      DOCUMENT_URL_TTL_SECONDS,
      downloadName ? { download: downloadName } : undefined,
    );
  if (error || !data) throw new Error("Could not create a signed URL for the document.");
  return data.signedUrl;
}

export function getPropertyImageUrl(storagePath: string): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return publicImageUrl(url, storagePath);
}
