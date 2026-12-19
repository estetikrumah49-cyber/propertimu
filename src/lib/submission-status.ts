// Owner submission statuses (PRD FR-18). Pure, shared by pages, actions and tests.

export const SUBMISSION_STATUSES = [
  "baru",
  "dihubungi",
  "disurvei",
  "diterima",
  "ditolak",
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  baru: "Baru",
  dihubungi: "Dihubungi",
  disurvei: "Disurvei",
  diterima: "Diterima",
  ditolak: "Ditolak",
};
