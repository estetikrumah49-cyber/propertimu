import { cn } from "cn";
import { SUBMISSION_STATUS_LABELS, type SubmissionStatus } from "@/lib/submission-status";

// Status badge for owner submissions (PRD FR-18).

const STYLE: Record<SubmissionStatus, string> = {
  baru: "bg-primary text-primary-foreground",
  dihubungi: "bg-secondary text-secondary-foreground",
  disurvei: "bg-accent text-accent-foreground",
  diterima: "bg-foreground text-background",
  ditolak: "border text-muted-foreground",
};

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        STYLE[status],
      )}
    >
      {SUBMISSION_STATUS_LABELS[status]}
    </span>
  );
}
