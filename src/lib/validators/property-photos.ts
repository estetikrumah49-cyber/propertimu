import { z } from "zod";
import { MAX_IMAGES_PER_PROPERTY } from "@/lib/storage-rules";

// Inputs of the photo manager (PRD FR-14), validated on the server.

export const MAX_ALT_TEXT = 150;
/** Original file limit before browser compression (FR-14). */
export const MAX_ORIGINAL_IMAGE_BYTES = 10 * 1024 * 1024;
/** Longest side after browser compression (FR-14). */
export const MAX_IMAGE_SIDE = 1600;

/** Width/height reported by the browser after compression. Only used for layout hints. */
export const photoDimensionsSchema = z.object({
  width: z.coerce.number().int().min(1).max(10_000),
  height: z.coerce.number().int().min(1).max(10_000),
});

export const photoRefSchema = z.object({ propertyId: z.uuid(), photoId: z.uuid() });

export const reorderPhotosSchema = z.object({
  propertyId: z.uuid(),
  photoIds: z
    .array(z.uuid())
    .min(1)
    .max(MAX_IMAGES_PER_PROPERTY)
    .refine((ids) => new Set(ids).size === ids.length, "Urutan foto tidak valid"),
});

export const altTextSchema = photoRefSchema.extend({
  altText: z.string().trim().max(MAX_ALT_TEXT, `Teks alternatif maksimal ${MAX_ALT_TEXT} karakter`),
});

/** Fits width x height inside a square of `max` px, keeping the aspect ratio. Never upscales. */
export function fitWithin(width: number, height: number, max = MAX_IMAGE_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Moves the item at `from` to `to`, returning a new array. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from < 0 || from >= next.length || to < 0 || to >= next.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}
