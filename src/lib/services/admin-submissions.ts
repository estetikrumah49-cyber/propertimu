import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { getEnabledTypeCodes } from "@/lib/services/site-settings";
import { formatPriceFull } from "@/lib/format";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { cityDisplayName, matchCity } from "@/lib/regions";
import { buildPropertySlug, generateShortId } from "@/lib/slug";
import type { SubmissionStatus } from "@/lib/submission-status";
import {
  ADMIN_SUBMISSION_PAGE_SIZE,
  type AdminSubmissionListQuery,
} from "@/lib/validators/admin-submissions";

// Admin "Titipan" (PRD FR-18). Every signed-in team member (admin and staff) can see
// and handle submissions: they are not assigned to anyone yet, and the data is what the
// owner sent to the agency. Converting one creates a draft listing + owner (FR-18).

const listSelect = {
  id: true,
  name: true,
  phone: true,
  type: true,
  listingMode: true,
  city: true,
  expectedPrice: true,
  status: true,
  createdAt: true,
  convertedPropertyId: true,
} satisfies Prisma.OwnerSubmissionSelect;

export type AdminSubmissionRow = Prisma.OwnerSubmissionGetPayload<{ select: typeof listSelect }>;

export async function listSubmissions(query: AdminSubmissionListQuery) {
  const db = getDb();
  const and: Prisma.OwnerSubmissionWhereInput[] = [];
  if (query.status) and.push({ status: query.status });
  if (query.jenis) and.push({ type: query.jenis });
  if (query.q) {
    const digits = query.q.replace(/\D/g, "");
    const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
    and.push({
      OR: [
        { name: { contains: query.q, mode: "insensitive" } },
        { city: { contains: query.q, mode: "insensitive" } },
        { email: { contains: query.q, mode: "insensitive" } },
        ...(phone.length >= 4 ? [{ phone: { contains: phone } }] : []),
      ],
    });
  }
  const where = { AND: and };
  const total = await db.ownerSubmission.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_SUBMISSION_PAGE_SIZE));
  const page = Math.min(query.hal, pageCount);
  const rows = await db.ownerSubmission.findMany({
    where,
    select: listSelect,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * ADMIN_SUBMISSION_PAGE_SIZE,
    take: ADMIN_SUBMISSION_PAGE_SIZE,
  });
  return { rows, total, page, pageCount };
}

export async function countNewSubmissions(): Promise<number> {
  return getDb().ownerSubmission.count({ where: { status: "baru" } });
}

export async function getSubmission(id: string) {
  return getDb().ownerSubmission.findUnique({
    where: { id },
    select: {
      ...listSelect,
      email: true,
      addressText: true,
      description: true,
      consentGivenAt: true,
      convertedProperty: { select: { id: true, title: true, shortId: true, deletedAt: true } },
    },
  });
}

export type SubmissionActionResult =
  { ok: true; propertyId?: string } | { ok: false; error: string };

export async function changeSubmissionStatus(
  id: string,
  status: SubmissionStatus,
): Promise<SubmissionActionResult> {
  const { count } = await getDb().ownerSubmission.updateMany({ where: { id }, data: { status } });
  return count ? { ok: true } : { ok: false, error: "Titipan tidak ditemukan." };
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "Asia/Jakarta",
});

/** Internal notes for the new listing: everything the owner wrote, kept off public pages. */
function internalNotes(s: {
  createdAt: Date;
  city: string;
  addressText: string | null;
  expectedPrice: bigint | null;
  description: string | null;
}): string {
  return [
    `Dari form Titip Properti (${dateFormat.format(s.createdAt)}).`,
    `Kota (isian pemilik): ${s.city}`,
    s.addressText && `Alamat (isian pemilik): ${s.addressText}`,
    s.expectedPrice && `Perkiraan harga pemilik: ${formatPriceFull(Number(s.expectedPrice))}`,
    s.description && `Deskripsi pemilik:\n${s.description}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * "Jadikan listing draft" (FR-18): one transaction creates the owner, a draft listing
 * (with the owner's text in the internal notes, never in the public description) and
 * marks the submission accepted. Converting twice is refused.
 */
export async function convertSubmissionToDraft(
  user: CurrentUser,
  id: string,
): Promise<SubmissionActionResult> {
  const db = getDb();
  const s = await db.ownerSubmission.findUnique({ where: { id } });
  if (!s) return { ok: false, error: "Titipan tidak ditemukan." };
  if (s.convertedPropertyId) return { ok: false, error: "Titipan ini sudah dijadikan listing." };
  const def = PROPERTY_TYPE_REGISTRY[s.type];
  if (!def || !(await getEnabledTypeCodes()).includes(s.type)) {
    return { ok: false, error: "Jenis properti ini sedang tidak aktif." };
  }
  const periods = def.modes[s.listingMode];
  if (!periods?.[0])
    return { ok: false, error: "Jenis properti ini tidak mendukung mode tersebut." };

  const region = matchCity(s.city);
  const title = `${def.label} ${s.listingMode === "jual" ? "dijual" : "disewakan"} di ${
    region ? cityDisplayName(region.city) : s.city
  }`;

  for (let attempt = 0; attempt < 5; attempt++) {
    const shortId = generateShortId();
    try {
      const propertyId = await db.$transaction(async (tx) => {
        const owner = await tx.owner.create({
          data: { fullName: s.name, phone: s.phone, email: s.email },
          select: { id: true },
        });
        const property = await tx.property.create({
          data: {
            shortId,
            slug: buildPropertySlug(title, shortId),
            title,
            description: "",
            listingMode: s.listingMode,
            type: s.type,
            status: "draft",
            price: s.expectedPrice ?? BigInt(0),
            pricePeriod: periods[0]!,
            province: region?.province ?? "",
            city: region?.city ?? "",
            district: "",
            ownerId: owner.id,
            createdById: user.id,
            // Staff own what they create; admins assign later (FR-11).
            assignedToId: user.role === "admin" ? null : user.id,
            internal: { create: { addressFull: s.addressText, internalNotes: internalNotes(s) } },
          },
          select: { id: true },
        });
        // Guard against a double click or two people converting at once.
        const { count } = await tx.ownerSubmission.updateMany({
          where: { id: s.id, convertedPropertyId: null },
          data: { convertedPropertyId: property.id, status: "diterima" },
        });
        if (count === 0) throw new AlreadyConverted();
        return property.id;
      });
      return { ok: true, propertyId };
    } catch (e) {
      if (e instanceof AlreadyConverted) {
        return { ok: false, error: "Titipan ini sudah dijadikan listing." };
      }
      const collision = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!collision) throw e;
    }
  }
  return { ok: false, error: "Gagal membuat kode listing. Coba lagi." };
}

class AlreadyConverted extends Error {}
