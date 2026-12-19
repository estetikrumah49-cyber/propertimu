import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { LEAD_OVERDUE_HOURS } from "@/lib/lead-status";
import { TOP_VIEWED_DAYS, staleDraftCutoff, windowStartDay } from "@/lib/dashboard";
import { propertyAccessScope } from "@/lib/services/admin-properties";
import { leadAccessScope } from "@/lib/services/leads";
import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// Admin dashboard data (PRD FR-22). Scoped like the lists it links to (FR-11): admins
// see everything, staff see their own listings and leads (plus unassigned leads).

const LIST_LIMIT = 8;

export async function getDashboard(user: CurrentUser, now = new Date()) {
  const db = getDb();
  const scope = propertyAccessScope(user);
  const leadScope = leadAccessScope(user);
  const since = windowStartDay(now, TOP_VIEWED_DAYS);
  const overdueBefore = new Date(now.getTime() - LEAD_OVERDUE_HOURS * 3600_000);

  const statusGroups = db.property.groupBy({ by: ["status"], where: scope, _count: true });
  const newLeads = db.inquiry.count({ where: { AND: [leadScope, { status: "baru" }] } });
  const newSubmissions = db.ownerSubmission.count({ where: { status: "baru" } });

  const topStats = db.listingDailyStat.groupBy({
    by: ["propertyId"],
    where: { day: { gte: since }, property: scope },
    _sum: { views: true, waClicks: true },
    orderBy: { _sum: { views: "desc" } },
    take: 5,
  });

  const overdueLeads = db.inquiry.findMany({
    where: { AND: [leadScope, { status: "baru", createdAt: { lt: overdueBefore } }] },
    select: {
      id: true,
      name: true,
      createdAt: true,
      property: { select: { title: true } },
      assignedTo: { select: { fullName: true } },
    },
    orderBy: { createdAt: "asc" },
    take: LIST_LIMIT,
  });
  const overdueLeadCount = db.inquiry.count({
    where: { AND: [leadScope, { status: "baru", createdAt: { lt: overdueBefore } }] },
  });

  const staleWhere: Prisma.PropertyWhereInput = {
    AND: [scope, { status: "draft", updatedAt: { lt: staleDraftCutoff(now) } }],
  };
  const staleDrafts = db.property.findMany({
    where: staleWhere,
    select: { id: true, title: true, shortId: true, updatedAt: true },
    orderBy: { updatedAt: "asc" },
    take: LIST_LIMIT,
  });
  const staleDraftCount = db.property.count({ where: staleWhere });

  const [groups, leads, submissions, top, overdue, overdueCount, drafts, draftCount] =
    await Promise.all([
      statusGroups,
      newLeads,
      newSubmissions,
      topStats,
      overdueLeads,
      overdueLeadCount,
      staleDrafts,
      staleDraftCount,
    ]);

  const titles = await db.property.findMany({
    where: { id: { in: top.map((t) => t.propertyId) } },
    select: { id: true, title: true, shortId: true, status: true },
  });
  const byId = new Map(titles.map((t) => [t.id, t]));

  const statusCounts = Object.fromEntries(groups.map((g) => [g.status, g._count])) as Partial<
    Record<PropertyStatus, number>
  >;

  return {
    statusCounts,
    newLeads: leads,
    newSubmissions: submissions,
    topViewed: top.flatMap((t) => {
      const p = byId.get(t.propertyId);
      return p ? [{ ...p, views: t._sum.views ?? 0, waClicks: t._sum.waClicks ?? 0 }] : [];
    }),
    overdueLeads: overdue,
    overdueLeadCount: overdueCount,
    staleDrafts: drafts,
    staleDraftCount: draftCount,
  };
}
