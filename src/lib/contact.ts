import { buildWhatsAppUrl, normalizePhone } from "@/lib/format";

// Listing contact (PRD FR-03, FR-04): the assigned staff member's WhatsApp number when
// set and active, otherwise the agency number. The owner's number is never used.

export function staffContactNumber(
  assigned: { phoneWa: string | null; isActive: boolean } | null,
): string | null {
  const staff = assigned?.isActive && assigned.phoneWa ? normalizePhone(assigned.phoneWa) : "";
  return /^62\d{8,13}$/.test(staff) ? staff : null;
}

/** The number a listing's WhatsApp and call buttons use. */
export function listingContactNumber(
  assigned: { phoneWa: string | null; isActive: boolean } | null,
  agencyNumber: string,
): string {
  return staffContactNumber(assigned) ?? agencyNumber;
}

/** Absolute page URL for messages; relative when the site URL is not configured. */
export function absoluteUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  return base ? `${base}${path}` : path;
}

/** wa.me link with the FR-04 message (closed listings ask for similar ones instead). */
export function listingWhatsAppUrl(
  number: string,
  title: string,
  pageUrl: string,
  closed: boolean,
): string {
  const message = closed
    ? `Halo, saya melihat properti "${title}" (${pageUrl}) sudah tidak tersedia. Apakah ada properti serupa?`
    : `Halo, saya tertarik dengan properti "${title}" (${pageUrl}). Apakah masih tersedia?`;
  return buildWhatsAppUrl(number, message);
}
