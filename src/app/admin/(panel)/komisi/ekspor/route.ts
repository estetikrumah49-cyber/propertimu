import { buildCommissionCsv, toWibIsoDate } from "@/lib/commission";
import { getCurrentUser } from "@/lib/auth";
import { commissionCsvRows } from "@/lib/services/commissions";
import { commissionListSchema } from "@/lib/validators/commission";

// GET /admin/komisi/ekspor (PRD FR-19): CSV of the commissions matching the list
// filters. Admin only; the response is never cached.

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Forbidden", { status: 403 });

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const query = commissionListSchema.parse(params);
  const csv = buildCommissionCsv(await commissionCsvRows(user, query));
  const name = `komisi-${query.tahun ?? "semua"}-${toWibIsoDate(new Date())}.csv`;
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "private, no-store",
    },
  });
}
