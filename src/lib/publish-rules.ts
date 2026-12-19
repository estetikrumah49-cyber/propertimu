import type { ListingMode } from "@/lib/property-types";
import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// Listing status flow and publish requirements (PRD FR-13, FR-16). Pure: unit-testable
// and shared by the admin UI and the server.

/** Statuses visible on the public site (sold/rented stay visible with a badge, FR-03). */
export const PUBLIC_STATUSES: readonly PropertyStatus[] = [
  "published",
  "negotiating",
  "sold",
  "rented",
];

export const isPublicStatus = (s: PropertyStatus) => PUBLIC_STATUSES.includes(s);

/** The closing status that fits the listing mode. */
export const closedStatusFor = (mode: ListingMode): PropertyStatus =>
  mode === "jual" ? "sold" : "rented";

/** Statuses a listing may move to from its current one (FR-16). */
export function allowedNextStatuses(current: PropertyStatus, mode: ListingMode): PropertyStatus[] {
  const closed = closedStatusFor(mode);
  switch (current) {
    case "draft":
      return ["published", "archived"];
    case "published":
      return ["negotiating", closed, "draft", "archived"];
    case "negotiating":
      return ["published", closed, "draft", "archived"];
    case "sold":
    case "rented":
      // A deal can fall through: reopen the listing.
      return ["published", "negotiating", "archived"];
    case "archived":
      return ["draft"];
  }
}

/** Button text for moving to a status, in natural Indonesian. */
export const STATUS_ACTION_LABELS: Record<PropertyStatus, string> = {
  draft: "Kembalikan ke draf",
  published: "Tayangkan",
  negotiating: "Tandai negosiasi",
  sold: "Tandai terjual",
  rented: "Tandai tersewa",
  archived: "Arsipkan",
};

export type PublishCheckInput = {
  title: string;
  type: string | null;
  listingMode: string | null;
  price: bigint | number;
  city: string;
  photoCount: number;
  latitude: unknown;
  longitude: unknown;
};

export type PublishRequirement = { key: string; label: string; met: boolean };

/** Every publish requirement with whether it is met (FR-13). */
export function publishRequirements(p: PublishCheckInput): PublishRequirement[] {
  return [
    { key: "title", label: "Judul", met: p.title.trim().length > 0 },
    { key: "type", label: "Jenis properti", met: Boolean(p.type) },
    { key: "listingMode", label: "Mode (dijual/disewa)", met: Boolean(p.listingMode) },
    { key: "price", label: "Harga", met: Number(p.price) > 0 },
    { key: "city", label: "Kota/kabupaten", met: p.city.trim().length > 0 },
    { key: "photo", label: "Minimal 1 foto", met: p.photoCount > 0 },
    {
      key: "coordinates",
      label: "Titik lokasi di peta",
      met: p.latitude != null && p.longitude != null,
    },
  ];
}

/** Labels of the requirements that are still missing; empty means ready to publish. */
export function missingPublishRequirements(p: PublishCheckInput): string[] {
  return publishRequirements(p)
    .filter((r) => !r.met)
    .map((r) => r.label);
}
