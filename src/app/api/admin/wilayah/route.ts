import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { listDistricts } from "@/lib/regions";

// Districts of one city for the listing form's location tab (PRD FR-13). The full list is
// too large to send with the page, so the form asks for one city at a time.

const querySchema = z.object({
  provinsi: z.string().trim().min(1).max(100),
  kota: z.string().trim().min(1).max(100),
});

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi berakhir. Silakan masuk lagi." }, { status: 401 });
  }

  const parsed = querySchema.safeParse({
    provinsi: request.nextUrl.searchParams.get("provinsi"),
    kota: request.nextUrl.searchParams.get("kota"),
  });
  const districts = parsed.success ? listDistricts(parsed.data.provinsi, parsed.data.kota) : null;
  if (!districts) {
    return NextResponse.json({ error: "Kota/kabupaten tidak ditemukan." }, { status: 404 });
  }

  // The official list changes rarely; let the browser reuse it for a day.
  return NextResponse.json(
    { districts },
    { headers: { "Cache-Control": "private, max-age=86400" } },
  );
}
