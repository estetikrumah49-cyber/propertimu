import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePublicListing } from "@/lib/revalidate";
import { addPhoto } from "@/lib/services/property-photos";
import { MAX_IMAGE_BYTES } from "@/lib/storage-rules";
import { photoDimensionsSchema } from "@/lib/validators/property-photos";

// Photo upload for the admin listing form (PRD FR-14). A route handler instead of a
// server action so the browser can report upload progress (XMLHttpRequest). One
// already-compressed file per request; type and size are re-checked from the bytes.

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

export async function POST(request: Request, ctx: RouteContext<"/api/admin/properti/[id]/foto">) {
  const user = await getCurrentUser();
  if (!user) return json({ ok: false, error: "Sesi berakhir. Silakan masuk lagi." }, 401);

  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) {
    return json({ ok: false, error: "Listing tidak ditemukan." }, 404);
  }

  // Reject oversized bodies before buffering them (multipart overhead allowed).
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_IMAGE_BYTES + 64 * 1024) {
    return json({ ok: false, error: "Foto terlalu besar setelah dikompres (maks. 5 MB)." }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "Unggahan tidak valid." }, 400);
  }
  const file = form.get("file");
  const dims = photoDimensionsSchema.safeParse({
    width: form.get("width"),
    height: form.get("height"),
  });
  if (!(file instanceof File) || !dims.success) {
    return json({ ok: false, error: "Unggahan tidak valid." }, 400);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await addPhoto(user, id, bytes, dims.data);
  if (result.ok) revalidatePublicListing(id);
  return json(result, result.ok ? 200 : 400);
}
