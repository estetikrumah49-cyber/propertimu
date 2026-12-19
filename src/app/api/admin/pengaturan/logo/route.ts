import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { SITE_SETTINGS_TAG } from "@/lib/cache-tags";
import { replaceLogo } from "@/lib/services/site-settings";
import { MAX_LOGO_BYTES } from "@/lib/storage-rules";

// Logo upload (PRD FR-20), admin only. Type and size are checked from the bytes.

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return json({ ok: false, error: "Sesi berakhir. Silakan masuk lagi." }, 401);
  if (user.role !== "admin") return json({ ok: false, error: "Khusus admin." }, 403);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_LOGO_BYTES + 64 * 1024) {
    return json({ ok: false, error: "Logo terlalu besar (maks. 1 MB)." }, 413);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "Unggahan tidak valid." }, 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json({ ok: false, error: "Unggahan tidak valid." }, 400);

  const result = await replaceLogo(user, new Uint8Array(await file.arrayBuffer()));
  if (result.ok) {
    revalidateTag(SITE_SETTINGS_TAG, { expire: 0 });
    revalidatePath("/", "layout");
  }
  return json(result, result.ok ? 200 : 400);
}
