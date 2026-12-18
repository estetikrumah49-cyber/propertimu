// Admin route constants and redirect sanitizing. No server-only imports, so it is unit-testable.

export const LOGIN_PATH = "/admin/login";
/** Route handler that clears the session (logout button, deactivated accounts). */
export const SIGN_OUT_PATH = "/admin/keluar";

/** Only allow redirects back into the admin area (no open redirects). */
export function safeAdminPath(next: unknown): string {
  if (typeof next !== "string") return "/admin";
  if (next !== "/admin" && !next.startsWith("/admin/")) return "/admin";
  if (next.startsWith("//") || next.includes("\\") || next.includes("..")) return "/admin";
  if (next.startsWith(LOGIN_PATH) || next.startsWith(SIGN_OUT_PATH)) return "/admin";
  return next;
}
