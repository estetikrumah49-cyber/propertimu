import { AlertTriangleIcon } from "lucide-react";
import { cn } from "cn";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/lead-status";

// Lead status and "overdue" badges (PRD FR-17), shared by the list and detail pages.

const STATUS_STYLE: Record<LeadStatus, string> = {
  baru: "bg-primary text-primary-foreground",
  dihubungi: "bg-secondary text-secondary-foreground",
  survei: "bg-secondary text-secondary-foreground",
  negosiasi: "bg-accent text-accent-foreground",
  deal: "bg-foreground text-background",
  batal: "border text-muted-foreground",
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS_STYLE[status],
      )}
    >
      {LEAD_STATUS_LABELS[status]}
    </span>
  );
}

export function OverdueBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-destructive">
      <AlertTriangleIcon className="size-3.5" aria-hidden /> Belum ditindaklanjuti &gt; 24 jam
    </span>
  );
}
