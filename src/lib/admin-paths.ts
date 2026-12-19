// Admin route constants and redirect sanitizing. No server-only imports, so it is unit-testable.

export const LOGIN_PATH = "/admin/login";
/** Route handler that clears the session (logout button, deactivated accounts). */
export const SIGN_OUT_PATH = "/admin/keluar";
/** Landing page of invitation and password-reset emails; reachable without a session. */
export const SET_PASSWORD_PATH = "/admin/atur-password";

/** Only allow redirects back into the admin area (no open redirects). */
export function safeAdminPath(next: unknown): string {
  if (typeof next !== "string") return "/admin";
  if (next !== "/admin" && !next.startsWith("/admin/")) return "/admin";
  if (next.startsWith("//") || next.includes("\\") || next.includes("..")) return "/admin";
  if ([LOGIN_PATH, SIGN_OUT_PATH, SET_PASSWORD_PATH].some((p) => next.startsWith(p)))
    return "/admin";
  return next;
}
