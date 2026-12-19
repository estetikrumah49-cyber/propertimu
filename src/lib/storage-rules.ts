// Bucket names, limits, and file checks (PRD 8, FR-14, FR-15, 9.1). Pure: unit-testable.

export const PROPERTY_IMAGES_BUCKET = "property-images"; // public
export const OWNER_DOCUMENTS_BUCKET = "owner-documents"; // private, signed URLs only

/** Images are compressed in the browser first (max 1600px, ~80% quality), so 5 MB is generous. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGES_PER_PROPERTY = 20;
/** Signed URLs for owner documents stay valid this long. */
export const DOCUMENT_URL_TTL_SECONDS = 60;

export const IMAGE_MIME_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;
export const DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type SniffedMime = (typeof DOCUMENT_MIME_TYPES)[number];

export const MIME_EXTENSION: Record<SniffedMime, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Detects the real file type from its first bytes; the client-sent MIME type is not trusted. */
export function sniffMime(bytes: Uint8Array): SniffedMime | null {
  const b = bytes;
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (
    b.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)
  ) {
    return "image/png";
  }
  const ascii = (start: number, end: number) => String.fromCharCode(...b.subarray(start, end));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (b.length >= 5 && ascii(0, 5) === "%PDF-") return "application/pdf";
  return null;
}

export type FileCheck = { ok: true; mime: SniffedMime } | { ok: false; error: string };

function checkFile(
  bytes: Uint8Array,
  allowed: readonly string[],
  maxBytes: number,
  kind: string,
): FileCheck {
  if (bytes.length === 0) return { ok: false, error: `${kind} kosong.` };
  if (bytes.length > maxBytes) {
    return {
      ok: false,
      error: `${kind} terlalu besar (maks. ${Math.round(maxBytes / 1024 / 1024)} MB).`,
    };
  }
  const mime = sniffMime(bytes);
  if (!mime || !allowed.includes(mime))
    return { ok: false, error: `Format ${kind.toLowerCase()} tidak didukung.` };
  return { ok: true, mime };
}

export const checkImageFile = (bytes: Uint8Array) =>
  checkFile(bytes, IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, "Foto");

export const checkDocumentFile = (bytes: Uint8Array) =>
  checkFile(bytes, DOCUMENT_MIME_TYPES, MAX_DOCUMENT_BYTES, "Dokumen");

/** Random object names (PRD 9.1), grouped per property. */
export function buildObjectPath(propertyId: string, mime: SniffedMime): string {
  return `${propertyId}/${crypto.randomUUID()}.${MIME_EXTENSION[mime]}`;
}

export function publicImageUrl(supabaseUrl: string, storagePath: string): string {
  const encoded = storagePath.split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${PROPERTY_IMAGES_BUCKET}/${encoded}`;
}

/** Site logo (PRD FR-20): small raster image only (no SVG, which can carry scripts). */
export const MAX_LOGO_BYTES = 1024 * 1024;

export const checkLogoFile = (bytes: Uint8Array) =>
  checkFile(bytes, IMAGE_MIME_TYPES, MAX_LOGO_BYTES, "Logo");

export function buildLogoPath(mime: SniffedMime): string {
  return `site/logo-${crypto.randomUUID()}.${MIME_EXTENSION[mime]}`;
}
