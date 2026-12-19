// Display helpers for prices, areas, and phone numbers (PRD section 7).
// Prices are integer rupiah (PRD 6.3); BigInt from Prisma is accepted too.

export type PricePeriod = "sekali" | "harian" | "bulanan" | "tahunan";

type Amount = number | bigint;

const PERIOD_SUFFIX: Record<PricePeriod, string> = {
  sekali: "",
  harian: " / hari",
  bulanan: " / bulan",
  tahunan: " / tahun",
};

const UNITS = [
  { value: 1e12, label: "Triliun" },
  { value: 1e9, label: "Miliar" },
  { value: 1e6, label: "Juta" },
  { value: 1e3, label: "Ribu" },
] as const;

const idNumber = (maxFractionDigits: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: maxFractionDigits });

const toNumber = (value: Amount): number => (typeof value === "bigint" ? Number(value) : value);

/**
 * Short price label, e.g. "Rp 1,25 Miliar" or "Rp 850 Ribu / bulan".
 * Decimals are truncated (not rounded) so a price is never shown higher than it is
 * and 999.999.999 never turns into "1.000 Juta".
 */
export function formatPrice(price: Amount, period: PricePeriod = "sekali"): string {
  const amount = toNumber(price);
  const suffix = PERIOD_SUFFIX[period];
  const unit = UNITS.find((u) => Math.abs(amount) >= u.value);

  if (!unit) return `Rp ${idNumber(0).format(amount)}${suffix}`;

  const scaled = Math.trunc((amount / unit.value) * 100) / 100;
  return `Rp ${idNumber(2).format(scaled)} ${unit.label}${suffix}`;
}

/** Full price with thousand separators, e.g. "Rp 1.250.000.000". */
export function formatPriceFull(price: Amount): string {
  return `Rp ${idNumber(0).format(toNumber(price))}`;
}

/** Area in square meters, e.g. "120 m²" or "1.500 m²". */
export function formatArea(areaM2: number): string {
  return `${idNumber(2).format(areaM2)} m²`;
}

/**
 * Normalizes an Indonesian phone number to E.164 without the plus sign (PRD 6.3):
 * "0812-3456 789" -> "628123456789", "+62 812..." -> "62812...", "812..." -> "62812...".
 */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

/** wa.me link with a prefilled message (PRD FR-04). */
export function buildWhatsAppUrl(phone: string, message?: string): string {
  const base = `https://wa.me/${normalizePhone(phone)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Price per square meter, rounded to whole rupiah. Used for kavling. Null when area is unknown. */
export function pricePerM2(price: Amount, areaM2: number | null | undefined): number | null {
  if (!areaM2 || areaM2 <= 0) return null;
  return Math.round(toNumber(price) / areaM2);
}

/** "6282143632347" -> "+62 821-4363-2347" for display. */
export function formatPhoneDisplay(e164: string): string {
  const n = normalizePhone(e164);
  if (!/^62\d{8,13}$/.test(n)) return e164;
  return `+62 ${n.slice(2, 5)}-${n.slice(5, 9)}-${n.slice(9)}`;
}
