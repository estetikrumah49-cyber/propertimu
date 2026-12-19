import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { propertyAccessScope } from "@/lib/services/admin-properties";
import {
  createDocumentSignedUrl,
  createDocumentUploadUrl,
  deleteOwnerDocuments,
  readOwnerDocument,
} from "@/lib/storage";
import { MIME_EXTENSION, checkDocumentFile } from "@/lib/storage-rules";
import { formatIdNumber } from "@/lib/validators/property-form";
import {
  MAX_DOCUMENTS_PER_PROPERTY,
  documentExtension,
  type AgreementFormOutput,
  type AgreementFormValues,
  type OwnerDocType,
  type OwnerFormOutput,
} from "@/lib/validators/property-internal";

// "Data Internal" tab (PRD FR-15): owner, agreement details (property_internal) and
// private owner documents. Internal data only: nothing here may be used by a public
// page or endpoint (PRD 9.2). Every call checks that the user may open the listing
// (FR-11: staff see internal data of the listings they can access).

export type OwnerView = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  notes: string;
  /** Listings (not deleted) linked to this owner, including the current one. */
  propertyCount: number;
};

export type OwnerOption = { id: string; fullName: string; phone: string };

export type DocumentView = {
  id: string;
  docType: OwnerDocType;
  fileName: string;
  uploadedBy: string | null;
  createdAt: string;
  /** Staff may only delete what they uploaded; admins may delete anything. */
  canDelete: boolean;
};

export type InternalData = {
  owner: OwnerView | null;
  agreement: AgreementFormValues;
  documents: DocumentView[];
};

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const NOT_FOUND = { ok: false, error: "Listing tidak ditemukan atau Anda tidak berhak." } as const;

async function findAccessible(user: CurrentUser, propertyId: string) {
  return getDb().property.findFirst({
    where: { AND: [{ id: propertyId }, propertyAccessScope(user)] },
    select: { id: true, ownerId: true },
  });
}

/** Owners a user may pick: admins all, staff only owners of listings they can access. */
function ownerScope(user: CurrentUser): Prisma.OwnerWhereInput {
  if (user.role === "admin") return {};
  return { properties: { some: propertyAccessScope(user) } };
}

const ownerSelect = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  notes: true,
  _count: { select: { properties: { where: { deletedAt: null } } } },
} satisfies Prisma.OwnerSelect;

function toOwnerView(o: Prisma.OwnerGetPayload<{ select: typeof ownerSelect }>): OwnerView {
  return {
    id: o.id,
    fullName: o.fullName,
    phone: o.phone,
    email: o.email ?? "",
    notes: o.notes ?? "",
    propertyCount: o._count.properties,
  };
}

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

async function loadOwner(ownerId: string | null): Promise<OwnerView | null> {
  if (!ownerId) return null;
  const owner = await getDb().owner.findUnique({ where: { id: ownerId }, select: ownerSelect });
  return owner ? toOwnerView(owner) : null;
}

async function loadDocuments(user: CurrentUser, propertyId: string): Promise<DocumentView[]> {
  const docs = await getDb().ownerDocument.findMany({
    where: { propertyId },
    select: {
      id: true,
      docType: true,
      fileName: true,
      createdAt: true,
      uploadedById: true,
      uploadedBy: { select: { fullName: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  return docs.map((d) => ({
    id: d.id,
    docType: d.docType,
    fileName: d.fileName,
    uploadedBy: d.uploadedBy?.fullName ?? null,
    createdAt: d.createdAt.toISOString(),
    canDelete: user.role === "admin" || d.uploadedById === user.id,
  }));
}

export async function getInternalData(
  user: CurrentUser,
  propertyId: string,
): Promise<InternalData | null> {
  const property = await findAccessible(user, propertyId);
  if (!property) return null;
  const [owner, internal, documents] = await Promise.all([
    loadOwner(property.ownerId),
    getDb().propertyInternal.findUnique({ where: { propertyId } }),
    loadDocuments(user, propertyId),
  ]);
  return {
    owner,
    documents,
    agreement: {
      addressFull: internal?.addressFull ?? "",
      minPrice: internal?.minPrice?.toString() ?? "",
      commissionPercent:
        internal?.commissionPercent == null
          ? ""
          : formatIdNumber(internal.commissionPercent.toNumber()),
      agreementType: internal?.agreementType ?? "",
      agreementStart: isoDate(internal?.agreementStart ?? null),
      agreementEnd: isoDate(internal?.agreementEnd ?? null),
      internalNotes: internal?.internalNotes ?? "",
    },
  };
}

// --- Owner ---------------------------------------------------------------------------

export async function searchOwners(
  user: CurrentUser,
  propertyId: string,
  query: string,
): Promise<Result<OwnerOption[]>> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  const digits = query.replace(/\D/g, "");
  const match: Prisma.OwnerWhereInput[] = [];
  if (query) match.push({ fullName: { contains: query, mode: "insensitive" } });
  // "0812..." is stored as "62812...": search on the part after the leading 0/62.
  if (digits.length >= 3) match.push({ phone: { contains: digits.replace(/^(62|0)/, "") } });
  const owners = await getDb().owner.findMany({
    where: { AND: [ownerScope(user), match.length ? { OR: match } : {}] },
    select: { id: true, fullName: true, phone: true },
    orderBy: query ? { fullName: "asc" } : { updatedAt: "desc" },
    take: 10,
  });
  return { ok: true, data: owners };
}

export async function linkOwner(
  user: CurrentUser,
  propertyId: string,
  ownerId: string | null,
): Promise<Result<OwnerView | null>> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  if (ownerId) {
    const allowed = await getDb().owner.findFirst({
      where: { AND: [{ id: ownerId }, ownerScope(user)] },
      select: { id: true },
    });
    if (!allowed) return { ok: false, error: "Pemilik tidak ditemukan." };
  }
  await getDb().property.update({ where: { id: propertyId }, data: { ownerId } });
  return { ok: true, data: await loadOwner(ownerId) };
}

export async function createOwnerForProperty(
  user: CurrentUser,
  propertyId: string,
  input: OwnerFormOutput,
): Promise<Result<OwnerView>> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  const db = getDb();
  const owner = await db.$transaction(async (tx) => {
    const created = await tx.owner.create({ data: input, select: { id: true } });
    await tx.property.update({ where: { id: propertyId }, data: { ownerId: created.id } });
    return tx.owner.findUniqueOrThrow({ where: { id: created.id }, select: ownerSelect });
  });
  return { ok: true, data: toOwnerView(owner) };
}

/** Edits the owner linked to this listing (the change shows on all their listings). */
export async function updateLinkedOwner(
  user: CurrentUser,
  propertyId: string,
  ownerId: string,
  input: OwnerFormOutput,
): Promise<Result<OwnerView>> {
  const property = await findAccessible(user, propertyId);
  if (!property) return NOT_FOUND;
  if (property.ownerId !== ownerId) {
    return { ok: false, error: "Pemilik listing sudah berubah. Muat ulang halaman." };
  }
  const owner = await getDb().owner.update({
    where: { id: ownerId },
    data: input,
    select: ownerSelect,
  });
  return { ok: true, data: toOwnerView(owner) };
}

// --- Agreement -----------------------------------------------------------------------

export async function saveAgreement(
  user: CurrentUser,
  propertyId: string,
  input: AgreementFormOutput,
): Promise<Result> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  await getDb().propertyInternal.upsert({
    where: { propertyId },
    create: { propertyId, ...input },
    update: input,
  });
  return { ok: true, data: undefined };
}

// --- Documents -----------------------------------------------------------------------

/** Step 1: hands out a one-time URL so the browser can upload straight to the bucket. */
export async function requestDocumentUpload(
  user: CurrentUser,
  propertyId: string,
  fileName: string,
): Promise<Result<{ path: string; uploadUrl: string }>> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  const ext = documentExtension(fileName);
  if (!ext)
    return { ok: false, error: "Format dokumen tidak didukung. Gunakan PDF, JPG, PNG, atau WebP." };
  const count = await getDb().ownerDocument.count({ where: { propertyId } });
  if (count >= MAX_DOCUMENTS_PER_PROPERTY) {
    return { ok: false, error: `Maksimal ${MAX_DOCUMENTS_PER_PROPERTY} dokumen per listing.` };
  }
  const path = `${propertyId}/${crypto.randomUUID()}.${ext}`;
  return { ok: true, data: { path, uploadUrl: await createDocumentUploadUrl(path) } };
}

/**
 * Step 2: checks what actually landed in the bucket (size and type from the bytes,
 * PRD 9.1) and records it. Anything that fails the check is deleted again.
 */
export async function confirmDocumentUpload(
  user: CurrentUser,
  propertyId: string,
  input: { path: string; docType: OwnerDocType; fileName: string },
): Promise<Result<DocumentView[]>> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  const db = getDb();
  if (
    await db.ownerDocument.findFirst({ where: { storagePath: input.path }, select: { id: true } })
  ) {
    return { ok: true, data: await loadDocuments(user, propertyId) };
  }

  const bytes = await readOwnerDocument(input.path);
  if (!bytes) return { ok: false, error: "Unggahan tidak ditemukan. Coba unggah lagi." };
  const check = checkDocumentFile(bytes);
  const pathExt = input.path.split(".").pop();
  if (!check.ok || MIME_EXTENSION[check.mime] !== pathExt) {
    await deleteOwnerDocuments([input.path]).catch(() => undefined);
    return {
      ok: false,
      error: check.ok ? "Isi file tidak sesuai dengan ekstensinya." : check.error,
    };
  }

  try {
    await db.ownerDocument.create({
      data: {
        propertyId,
        docType: input.docType,
        storagePath: input.path,
        fileName: input.fileName,
        uploadedById: user.id,
      },
    });
  } catch (e) {
    await deleteOwnerDocuments([input.path]).catch(() => undefined);
    throw e;
  }
  return { ok: true, data: await loadDocuments(user, propertyId) };
}

/** Short-lived signed URL (PRD 9.2) to view or download one document. */
export async function getDocumentLink(
  user: CurrentUser,
  propertyId: string,
  documentId: string,
  download: boolean,
): Promise<Result<string>> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  const doc = await getDb().ownerDocument.findFirst({
    where: { id: documentId, propertyId },
    select: { storagePath: true, fileName: true },
  });
  if (!doc) return { ok: false, error: "Dokumen tidak ditemukan." };
  const url = await createDocumentSignedUrl(doc.storagePath, download ? doc.fileName : undefined);
  return { ok: true, data: url };
}

export async function deleteDocument(
  user: CurrentUser,
  propertyId: string,
  documentId: string,
): Promise<Result<DocumentView[]>> {
  if (!(await findAccessible(user, propertyId))) return NOT_FOUND;
  const doc = await getDb().ownerDocument.findFirst({
    where: { id: documentId, propertyId },
    select: { id: true, storagePath: true, uploadedById: true },
  });
  if (!doc) return { ok: true, data: await loadDocuments(user, propertyId) };
  if (user.role !== "admin" && doc.uploadedById !== user.id) {
    return { ok: false, error: "Hanya admin atau pengunggahnya yang bisa menghapus dokumen ini." };
  }
  await getDb().ownerDocument.delete({ where: { id: doc.id } });
  await deleteOwnerDocuments([doc.storagePath]).catch(() => {
    // The row is gone; a leftover private object is unreachable and can be cleaned later.
  });
  return { ok: true, data: await loadDocuments(user, propertyId) };
}
