import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/lead-status";
import { propertyPath } from "@/lib/public-urls";
import { isPublicStatus } from "@/lib/publish-rules";
import { citySlug } from "@/lib/regions/city-slugs";
import {
  ADMIN_LEAD_PAGE_SIZE,
  UNASSIGNED,
  type AdminLeadListQuery,
} from "@/lib/validators/admin-leads";

// Admin leads (PRD FR-17). Access follows FR-11: admins see every lead, staff the leads
// assigned to them plus the unassigned ones. Status and assignment changes are written
// to the activity log as notes, so the history shows who did what and when.

export function leadAccessScope(user: CurrentUser): Prisma.InquiryWhereInput {
  if (user.role === "admin") return {};
  return { OR: [{ assignedToId: user.id }, { assignedToId: null }] };
}

const listSelect = {
  id: true,
  name: true,
  phone: true,
  status: true,
  message: true,
  createdAt: true,
  property: { select: { id: true, title: true, shortId: true } },
  assignedTo: { select: { fullName: true } },
} satisfies Prisma.InquirySelect;

export type AdminLeadRow = Prisma.InquiryGetPayload<{ select: typeof listSelect }>;

export async function listLeads(user: CurrentUser, query: AdminLeadListQuery) {
  const db = getDb();
  const and: Prisma.InquiryWhereInput[] = [leadAccessScope(user)];
  if (query.status) and.push({ status: query.status });
  if (query.properti) and.push({ propertyId: query.properti });
  if (query.staff && user.role === "admin") {
    and.push({ assignedToId: query.staff === UNASSIGNED ? null : query.staff });
  }
  if (query.q) {
    const digits = query.q.replace(/\D/g, "");
    const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
    and.push({
      OR: [
        { name: { contains: query.q, mode: "insensitive" } },
        { email: { contains: query.q, mode: "insensitive" } },
        { message: { contains: query.q, mode: "insensitive" } },
        ...(phone.length >= 4 ? [{ phone: { contains: phone } }] : []),
      ],
    });
  }
  const where = { AND: and };
  const total = await db.inquiry.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_LEAD_PAGE_SIZE));
  const page = Math.min(query.hal, pageCount);
  const rows = await db.inquiry.findMany({
    where,
    select: listSelect,
    orderBy: [{ createdAt: "desc" }],
    skip: (page - 1) * ADMIN_LEAD_PAGE_SIZE,
    take: ADMIN_LEAD_PAGE_SIZE,
  });
  return { rows, total, page, pageCount };
}

/** Listings that have leads the user can see, for the property filter. */
export async function listLeadPropertyOptions(user: CurrentUser) {
  return getDb().property.findMany({
    where: { inquiries: { some: leadAccessScope(user) } },
    select: { id: true, title: true, shortId: true },
    orderBy: { title: "asc" },
  });
}

/** Number of leads in status "baru" the user can see (menu badge, FR-17). */
export async function countNewLeads(user: CurrentUser): Promise<number> {
  return getDb().inquiry.count({ where: { AND: [leadAccessScope(user), { status: "baru" }] } });
}

/** People a lead can be assigned to (active admins and staff). */
export async function listAssignableProfiles() {
  return getDb().profile.findMany({
    where: { isActive: true },
    select: { id: true, fullName: true, role: true },
    orderBy: { fullName: "asc" },
  });
}

export async function getLead(user: CurrentUser, id: string) {
  const lead = await getDb().inquiry.findFirst({
    where: { AND: [{ id }, leadAccessScope(user)] },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      message: true,
      status: true,
      createdAt: true,
      consentGivenAt: true,
      sourceUrl: true,
      assignedToId: true,
      assignedTo: { select: { fullName: true } },
      property: {
        select: {
          id: true,
          title: true,
          shortId: true,
          slug: true,
          status: true,
          listingMode: true,
          type: true,
          city: true,
          deletedAt: true,
        },
      },
      notes: {
        select: { id: true, body: true, createdAt: true, author: { select: { fullName: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!lead) return null;
  const p = lead.property;
  return {
    ...lead,
    property: p
      ? {
          id: p.id,
          title: p.title,
          shortId: p.shortId,
          deleted: p.deletedAt !== null,
          publicHref:
            !p.deletedAt && isPublicStatus(p.status)
              ? propertyPath({
                  listingMode: p.listingMode,
                  type: p.type,
                  citySlug: citySlug(p.city),
                  slug: p.slug,
                })
              : null,
        }
      : null,
  };
}

export type LeadActionResult = { ok: true } | { ok: false; error: string };

const NOT_FOUND: LeadActionResult = {
  ok: false,
  error: "Lead tidak ditemukan atau bukan milik Anda.",
};

async function findInScope(user: CurrentUser, leadId: string) {
  return getDb().inquiry.findFirst({
    where: { AND: [{ id: leadId }, leadAccessScope(user)] },
    select: { id: true, status: true, assignedToId: true },
  });
}

export async function changeLeadStatus(
  user: CurrentUser,
  leadId: string,
  status: LeadStatus,
): Promise<LeadActionResult> {
  const lead = await findInScope(user, leadId);
  if (!lead) return NOT_FOUND;
  if (lead.status === status) return { ok: true };
  const db = getDb();
  await db.$transaction([
    db.inquiry.update({
      where: { id: leadId },
      // Staff who act on an unassigned lead take it over, so others see who handles it.
      data: { status, ...(lead.assignedToId ? {} : { assignedToId: user.id }) },
    }),
    db.inquiryNote.create({
      data: {
        inquiryId: leadId,
        authorId: user.id,
        body:
          `Status diubah: ${LEAD_STATUS_LABELS[lead.status]} → ${LEAD_STATUS_LABELS[status]}.` +
          (lead.assignedToId ? "" : ` Ditangani oleh ${user.fullName}.`),
      },
    }),
  ]);
  return { ok: true };
}

export async function addLeadNote(
  user: CurrentUser,
  leadId: string,
  body: string,
): Promise<LeadActionResult> {
  const lead = await findInScope(user, leadId);
  if (!lead) return NOT_FOUND;
  await getDb().inquiryNote.create({ data: { inquiryId: leadId, authorId: user.id, body } });
  return { ok: true };
}

/**
 * Admins assign to anyone active or release the lead. Staff can only take an
 * unassigned lead or release their own (FR-11: they never hand leads to others).
 */
export async function assignLead(
  user: CurrentUser,
  leadId: string,
  assignee: string,
): Promise<LeadActionResult> {
  const lead = await findInScope(user, leadId);
  if (!lead) return NOT_FOUND;
  const target = assignee === UNASSIGNED ? null : assignee;
  if (target === lead.assignedToId) return { ok: true };

  if (user.role !== "admin") {
    const taking = target === user.id && lead.assignedToId === null;
    const releasing = target === null && lead.assignedToId === user.id;
    if (!taking && !releasing) {
      return {
        ok: false,
        error: "Staff hanya bisa mengambil lead kosong atau melepas lead sendiri.",
      };
    }
  }

  const db = getDb();
  const profile = target
    ? await db.profile.findFirst({
        where: { id: target, isActive: true },
        select: { fullName: true },
      })
    : null;
  if (target && !profile) return { ok: false, error: "Staff tidak ditemukan atau tidak aktif." };

  await db.$transaction([
    db.inquiry.update({ where: { id: leadId }, data: { assignedToId: target } }),
    db.inquiryNote.create({
      data: {
        inquiryId: leadId,
        authorId: user.id,
        body: profile ? `Ditugaskan ke ${profile.fullName}.` : "Penugasan dilepas.",
      },
    }),
  ]);
  return { ok: true };
}
