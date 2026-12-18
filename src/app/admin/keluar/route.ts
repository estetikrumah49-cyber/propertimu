import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Signs out and returns to the login page. POST from the logout button;
// GET only when the server forces a sign-out (deactivated account).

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
  return signOut(
    request,
    request.nextUrl.searchParams.get("alasan") === "nonaktif" ? "nonaktif" : "keluar",
  );
}
