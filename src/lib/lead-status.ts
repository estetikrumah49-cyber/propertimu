// Lead statuses and rules (PRD FR-17). Pure, so pages, actions and tests share them.

export const LEAD_STATUSES = ["baru", "dihubungi", "survei", "negosiasi", "deal", "batal"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  baru: "Baru",
  dihubungi: "Dihubungi",
  survei: "Survei",
  negosiasi: "Negosiasi",
  deal: "Deal",
  batal: "Batal",
};

/** A new lead nobody has acted on for this long gets the "overdue" flag. */
export const LEAD_OVERDUE_HOURS = 24;

export function isLeadOverdue(status: LeadStatus, createdAt: Date, now: Date): boolean {
  return status === "baru" && now.getTime() - createdAt.getTime() > LEAD_OVERDUE_HOURS * 3600_000;
}

/** Opening message for "Buka WhatsApp" on the lead page. */
export function leadOpeningMessage(input: {
  leadName: string;
  staffName: string;
  brandName: string;
  propertyTitle: string | null;
}): string {
  const about = input.propertyTitle
    ? ` Terima kasih sudah menanyakan properti "${input.propertyTitle}".`
    : " Terima kasih sudah menghubungi kami.";
  return `Halo ${input.leadName}, saya ${input.staffName} dari ${input.brandName}.${about} Ada yang bisa saya bantu?`;
}
