import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// Indonesian labels for listing statuses (PRD FR-16), shared by admin and public UI.

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  draft: "Draf",
  published: "Tayang",
  negotiating: "Negosiasi",
  sold: "Terjual",
  rented: "Tersewa",
  archived: "Diarsipkan",
};

export const LISTING_MODE_LABELS = { jual: "Dijual", sewa: "Disewa" } as const;
