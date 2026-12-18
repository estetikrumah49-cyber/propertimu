import { randomInt } from "node:crypto";

// URL slugs (PRD 10.1): slugified title + "-" + short_id. Lookups use the short_id at the
// end, so editing a title never breaks old links.

const SHORT_ID_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no 0/o/1/l lookalikes
export const SHORT_ID_LENGTH = 8;
const MAX_TITLE_PART = 80;

export function generateShortId(): string {
  let id = "";
  for (let i = 0; i < SHORT_ID_LENGTH; i++)
    id += SHORT_ID_ALPHABET[randomInt(SHORT_ID_ALPHABET.length)];
  return id;
}

export function slugify(text: string): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= MAX_TITLE_PART) return slug;
  const cut = slug.slice(0, MAX_TITLE_PART);
  return cut
    .slice(0, cut.lastIndexOf("-") > 40 ? cut.lastIndexOf("-") : MAX_TITLE_PART)
    .replace(/-+$/, "");
}

export function buildPropertySlug(title: string, shortId: string): string {
  const base = slugify(title);
  return base ? `${base}-${shortId}` : shortId;
}

/** Extracts the short_id from the last segment of a detail URL, or null if malformed. */
export function shortIdFromSlug(slug: string): string | null {
  const id = slug.slice(-SHORT_ID_LENGTH);
  const valid = new RegExp(`^[${SHORT_ID_ALPHABET}]{${SHORT_ID_LENGTH}}$`).test(id);
  const separated = slug.length === SHORT_ID_LENGTH || slug.at(-SHORT_ID_LENGTH - 1) === "-";
  return valid && separated ? id : null;
}
