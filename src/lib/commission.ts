// Commission rules (PRD FR-19). Pure, shared by the form, the server and tests.
// Money is BigInt rupiah. Dates are calendar days in Asia/Jakarta (UTC+7, no DST).

export const COMMISSION_STATUSES = ["pending", "dibayar"] as const;
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];
export const COMMISSION_STATUS_LABELS: Record<CommissionStatus, string> = {
  pending: "Belum dibayar",
  dibayar: "Dibayar",
};

/** dealPrice × percent / 100, rounded half up to whole rupiah, in exact integer math. */
export function computeCommissionAmount(dealPrice: bigint, percent: number): bigint {
  const basisPoints = BigInt(Math.round(percent * 100)); // 2,5 % -> 250
  return (dealPrice * basisPoints + BigInt(5000)) / BigInt(10000);
}

/** "2,5" / "2.5" / "2,5%" -> 2.5; null when empty; NaN when not a valid 0–100 value. */
export function parsePercent(raw: string): number | null {
  const s = raw.trim().replace(/%$/, "").trim().replace(",", ".");
  if (s === "") return null;
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return Number.NaN;
  const n = Number(s);
  return n >= 0 && n <= 100 ? n : Number.NaN;
}

const WIB_OFFSET_MS = 7 * 3600_000;

/** "2026-12-19" -> the instant 2026-12-19 00:00 WIB, or null for an impossible date. */
export function wibDate(raw: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const d = new Date(`${raw}T00:00:00+07:00`);
  return Number.isNaN(d.getTime()) || toWibIsoDate(d) !== raw ? null : d;
}

/** Calendar day in WIB as "YYYY-MM-DD". */
export function toWibIsoDate(d: Date): string {
  return new Date(d.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** [start, end) of the WIB month and year containing `now`, for the summary cards. */
export function commissionPeriods(now: Date) {
  const local = new Date(now.getTime() + WIB_OFFSET_MS);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const at = (year: number, month: number) => new Date(Date.UTC(year, month, 1) - WIB_OFFSET_MS);
  return {
    month: { start: at(y, m), end: at(y, m + 1) },
    year: { start: at(y, 0), end: at(y + 1, 0) },
  };
}

export type CommissionCsvRow = {
  closedAt: Date;
  propertyCode: string;
  propertyTitle: string;
  leadName: string | null;
  dealPrice: bigint;
  commissionPercent: number;
  commissionAmount: bigint;
  status: CommissionStatus;
  notes: string | null;
};

/**
 * CSV for spreadsheets set to Indonesian: ";" separator, comma decimals, UTF-8 BOM so
 * Excel reads the accents correctly. Every text field is quoted; a leading = + - @ is
 * prefixed with ' so a spreadsheet never runs it as a formula.
 */
export function buildCommissionCsv(rows: CommissionCsvRow[]): string {
  const text = (v: string | null) => {
    const s = v ?? "";
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = [
    "Tanggal closing",
    "Kode listing",
    "Properti",
    "Lead",
    "Harga deal",
    "Komisi (%)",
    "Nominal komisi",
    "Status",
    "Catatan",
  ];
  const lines = rows.map((r) =>
    [
      toWibIsoDate(r.closedAt),
      text(r.propertyCode),
      text(r.propertyTitle),
      text(r.leadName),
      r.dealPrice.toString(),
      String(r.commissionPercent).replace(".", ","),
      r.commissionAmount.toString(),
      text(COMMISSION_STATUS_LABELS[r.status]),
      text(r.notes),
    ].join(";"),
  );
  return `\uFEFF${[header.map(text).join(";"), ...lines].join("\r\n")}\r\n`;
}
