import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Signs out and returns to the login page. POST from the logout button;
// GET only when the server forces a sign-out (deactivated account).

const CONFIRM_PAGE = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Keluar</title></head><body style="font-family:system-ui,sans-serif;max-width:28rem;margin:4rem auto;padding:0 1rem">
<p>Keluar dari panel admin?</p><form method="post" action="/admin/keluar">
<button type="submit" style="min-height:44px;padding:0 1.25rem">Keluar</button></form>
<p><a href="/admin">Kembali ke panel</a></p></body></html>`;

async function signOut(request: NextRequest, reason: string) {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  const url = new URL("/admin/login", request.url);
  url.searchParams.set("alasan", reason);
  return NextResponse.redirect(url, { status: 303 });
}

export async function POST(request: NextRequest) {
  return signOut(request, "keluar");
}

export async function GET(request: NextRequest) {
  // A link or <img> on another site must not sign an admin out (logout CSRF). Such a
  // request gets a confirm button (POST) instead; a redirect could loop, because a chain
  // that started on another site stays "cross-site" for the browser.
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin" && site !== "none") {
    return new Response(CONFIRM_PAGE, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return signOut(
    request,
    request.nextUrl.searchParams.get("alasan") === "nonaktif" ? "nonaktif" : "keluar",
  );
}
