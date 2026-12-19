// Server error logging without personal data (PRD 9.1). Prisma validation errors quote
// the query arguments (names, phone numbers, messages), so only the error class, its
// code and the first line of the message are logged, with digit runs masked.

export function errorSummary(error: unknown): string {
  if (!(error instanceof Error)) return typeof error;
  const code = (error as { code?: unknown }).code;
  const firstLine = (error.message.split("\n").find((l) => l.trim()) ?? "").trim();
  const masked = firstLine.replace(/\d{4,}/g, "####").slice(0, 160);
  return [error.name, typeof code === "string" ? code : null, masked].filter(Boolean).join(" ");
}

export function logServerError(context: string, error: unknown): void {
  console.error(`${context}: ${errorSummary(error)}`);
}
