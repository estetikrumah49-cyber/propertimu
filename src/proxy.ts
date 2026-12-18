import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATH } from "@/lib/admin-paths";
import { authCookieOptions, supabasePublicConfig } from "@/lib/supabase/cookie-options";

// Guards /admin/* (PRD FR-10) and refreshes the Supabase session cookie.
// This is the first layer only: every admin page and server action checks again on the server.


export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabasePublicConfig();

  const supabase = createServerClient(url, key, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [header, value] of Object.entries(headers)) response.headers.set(header, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;
  const onLogin = pathname === LOGIN_PATH;

  if (!signedIn && !onLogin) {
    const target = request.nextUrl.clone();
    target.pathname = LOGIN_PATH;
    target.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return withCookies(NextResponse.redirect(target), response);
  }

  if (signedIn && onLogin) {
    const target = request.nextUrl.clone();
    target.pathname = "/admin";
    target.search = "";
    return withCookies(NextResponse.redirect(target), response);
  }

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

/** Keep refreshed session cookies when we answer with a redirect instead. */
function withCookies(redirect: NextResponse, from: NextResponse) {
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
