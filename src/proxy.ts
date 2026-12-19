import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATH, SET_PASSWORD_PATH } from "@/lib/admin-paths";
import { resolvePropertyTypes } from "@/lib/property-types";
import { propertyPath } from "@/lib/public-urls";
import { citySlug } from "@/lib/regions/city-slugs";
import { decideSearchRoute, searchParamsToRecord } from "@/lib/search-routing";
import { enabledTypeCodesForProxy } from "@/lib/services/enabled-types-proxy";
import { findPublicListingRoute } from "@/lib/services/listing-lookup";
import { shortIdFromSlug } from "@/lib/slug";
import { authCookieOptions, supabasePublicConfig } from "@/lib/supabase/cookie-options";

// 1. Public listing URLs (PRD 10.1, FR-02): real 404s for unknown types/cities and 307
//    redirects from the filter form to the canonical path, before rendering starts
//    (with Cache Components a streamed page cannot change its status code anymore).
// 2. Guards /admin/* (PRD FR-10) and refreshes the Supabase session cookie. This is the
//    first layer only: every admin page and server action checks again on the server.

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin")) return adminProxy(request);
  return listingProxy(request);
}

/** Path with no route, so Next renders the not-found page with status 404. */
const NOT_FOUND_PATH = "/404";

const notFoundResponse = (request: NextRequest) =>
  NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 });

async function listingProxy(request: NextRequest) {
  let segments: string[];
  try {
    segments = request.nextUrl.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return notFoundResponse(request);
  }
  const types = resolvePropertyTypes(await enabledTypeCodesForProxy());
  if (segments.length === 4) return detailProxy(request, segments[3]!, types);
  const decision = decideSearchRoute(
    segments,
    searchParamsToRecord(request.nextUrl.searchParams),
    types,
  );
  if (decision.kind === "not-found") return notFoundResponse(request);
  if (decision.kind === "redirect") {
    return NextResponse.redirect(new URL(decision.location, request.url), 307);
  }
  return NextResponse.next();
}

/**
 * Detail page: the short_id at the end of the slug identifies the listing (PRD 10.1).
 * Unknown or non-public listings get a real 404; an outdated slug, type or city gets a
 * 301 to the canonical URL. One indexed lookup per detail request.
 */
async function detailProxy(
  request: NextRequest,
  slug: string,
  types: ReturnType<typeof resolvePropertyTypes>,
) {
  const shortId = shortIdFromSlug(slug);
  if (!shortId) return notFoundResponse(request);
  const info = await findPublicListingRoute(shortId);
  if (!info || !types.some((t) => t.code === info.type)) return notFoundResponse(request);
  const canonical = propertyPath({
    listingMode: info.listingMode,
    type: info.type,
    citySlug: citySlug(info.city),
    slug: info.slug,
  });
  if (request.nextUrl.pathname !== canonical) {
    const target = request.nextUrl.clone();
    target.pathname = canonical;
    return NextResponse.redirect(target, 301);
  }
  return NextResponse.next();
}

async function adminProxy(request: NextRequest) {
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

  // The password page works with or without a session (the email link brings its own).
  if (pathname === SET_PASSWORD_PATH) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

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
  matcher: ["/admin", "/admin/:path*", "/dijual", "/dijual/:path*", "/disewa", "/disewa/:path*"],
};
