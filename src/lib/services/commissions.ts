import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { commissionPeriods, type CommissionCsvRow } from "@/lib/commission";
import type { CommissionFormOutput, CommissionListQuery } from "@/lib/validators/commission";

// Commissions (PRD FR-19), admin only (FR-11). Every function re-checks the role, so a
// caller that forgets the page guard still cannot read or change commission data.

function assertAdmin(user: CurrentUser) {
  if (user.role !== "admin") throw new Error("Commissions are admin-only");
}

const rowSelect = {
  id: true,
  dealPrice: true,
  commissionPercent: true,
  commissionAmount: true,
  closedAt: true,
  status: true,
  notes: true,
  property: { select: { id: true, title: true, shortId: true, listingMode: true } },
  inquiry: { select: { id: true, name: true } },
} satisfies Prisma.CommissionSelect;

export type CommissionRow = Prisma.CommissionGetPayload<{ select: typeof rowSelect }>;

function listWhere(query: CommissionListQuery): Prisma.CommissionWhereInput {
  const where: Prisma.CommissionWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.tahun) {
    where.closedAt = {
      gte: new Date(`${query.tahun}-01-01T00:00:00+07:00`),
      lt: new Date(`${query.tahun + 1}-01-01T00:00:00+07:00`),
    };
  }
  return where;
}

/** Newest first. The page shows up to 500 rows; the CSV export passes no limit. */
export async function listCommissions(
  user: CurrentUser,
  query: CommissionListQuery,
  take: number | undefined = 500,
) {
  assertAdmin(user);
  return getDb().commission.findMany({
    where: listWhere(query),
    select: rowSelect,
    orderBy: [{ closedAt: "desc" }, { createdAt: "desc" }],
    take,
  });
}

/** Totals for this month, this year (by closing date, WIB) and everything still unpaid. */
export async function commissionSummary(user: CurrentUser, now = new Date()) {
  assertAdmin(user);
  const db = getDb();
  const { month, year } = commissionPeriods(now);
  const sum = (where: Prisma.CommissionWhereInput) =>
    db.commission.aggregate({ where, _sum: { commissionAmount: true }, _count: true });
  const [m, y, unpaid] = await Promise.all([
    sum({ closedAt: { gte: month.start, lt: month.end } }),
    sum({ closedAt: { gte: year.start, lt: year.end } }),
    sum({ status: "pending" }),
  ]);
  const pick = (r: typeof m) => ({ total: r._sum.commissionAmount ?? BigInt(0), count: r._count });
  return { month: pick(m), year: pick(y), unpaid: pick(unpaid) };
}

/** Years that have commissions, newest first, for the year filter. */
export async function commissionYears(user: CurrentUser): Promise<number[]> {
  assertAdmin(user);
  const rows = await getDb().$queryRaw<{ y: number }[]>`
    SELECT DISTINCT EXTRACT(YEAR FROM closed_at AT TIME ZONE 'Asia/Jakarta')::int AS y
    FROM commissions ORDER BY y DESC`;
  return rows.map((r) => Number(r.y));
}

export async function getCommission(user: CurrentUser, id: string) {
  assertAdmin(user);
  return getDb().commission.findUnique({ where: { id }, select: rowSelect });
}

/** Listings a commission can be recorded for (any non-deleted listing). */
export async function commissionPropertyOptions(user: CurrentUser) {
  assertAdmin(user);
  return getDb().property.findMany({
    where: { deletedAt: null },
    select: { id: true, title: true, shortId: true, status: true },
    orderBy: [{ updatedAt: "desc" }],
    take: 500,
  });
}

/** Defaults for a new commission on a listing: its price, agreed %, and its leads. */
export async function commissionDefaults(user: CurrentUser, propertyId: string) {
  assertAdmin(user);
  const p = await getDb().property.findFirst({
    where: { id: propertyId, deletedAt: null },
    select: {
      id: true,
      price: true,
      internal: { select: { commissionPercent: true } },
      inquiries: { select: { id: true, name: true, status: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!p) return null;
  return {
    propertyId: p.id,
    dealPrice: p.price,
    commissionPercent: p.internal?.commissionPercent?.toNumber() ?? null,
    leads: p.inquiries,
  };
}

export type CommissionSaveResult = { ok: true; id: string } | { ok: false; error: string };

async function checkLinks(data: CommissionFormOutput): Promise<string | null> {
  const db = getDb();
  const property = await db.property.findFirst({
    where: { id: data.propertyId, deletedAt: null },
    select: { id: true },
  });
  if (!property) return "Properti tidak ditemukan.";
  if (data.inquiryId) {
    const lead = await db.inquiry.findFirst({
      where: { id: data.inquiryId, propertyId: data.propertyId },
      select: { id: true },
    });
    if (!lead) return "Lead tidak terkait dengan properti ini.";
  }
  return null;
}

const toData = (d: CommissionFormOutput) => ({
  propertyId: d.propertyId,
  inquiryId: d.inquiryId,
  dealPrice: d.dealPrice,
  commissionPercent: d.commissionPercent,
  commissionAmount: d.commissionAmount,
  closedAt: d.closedAt,
  status: d.status,
  notes: d.notes,
});

export async function createCommission(
  user: CurrentUser,
  data: CommissionFormOutput,
): Promise<CommissionSaveResult> {
  assertAdmin(user);
  const error = await checkLinks(data);
  if (error) return { ok: false, error };
  const created = await getDb().commission.create({ data: toData(data), select: { id: true } });
  return { ok: true, id: created.id };
}

export async function updateCommission(
  user: CurrentUser,
  id: string,
  data: CommissionFormOutput,
): Promise<CommissionSaveResult> {
  assertAdmin(user);
  const error = await checkLinks(data);
  if (error) return { ok: false, error };
  const { count } = await getDb().commission.updateMany({ where: { id }, data: toData(data) });
  return count ? { ok: true, id } : { ok: false, error: "Catatan komisi tidak ditemukan." };
}

export async function deleteCommission(user: CurrentUser, id: string): Promise<boolean> {
  assertAdmin(user);
  const { count } = await getDb().commission.deleteMany({ where: { id } });
  return count > 0;
}

export async function commissionCsvRows(
  user: CurrentUser,
  query: CommissionListQuery,
): Promise<CommissionCsvRow[]> {
  const rows = await listCommissions(user, query, undefined);
  return rows.map((r) => ({
    closedAt: r.closedAt,
    propertyCode: r.property.shortId,
    propertyTitle: r.property.title,
    leadName: r.inquiry?.name ?? null,
    dealPrice: r.dealPrice,
    commissionPercent: r.commissionPercent.toNumber(),
    commissionAmount: r.commissionAmount,
    status: r.status,
    notes: r.notes,
  }));
}
