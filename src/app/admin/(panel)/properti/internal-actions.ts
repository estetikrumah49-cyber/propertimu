"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  confirmDocumentUpload,
  createOwnerForProperty,
  deleteDocument,
  getDocumentLink,
  linkOwner,
  requestDocumentUpload,
  saveAgreement,
  searchOwners,
  updateLinkedOwner,
  type DocumentView,
  type OwnerOption,
  type OwnerView,
  type Result,
} from "@/lib/services/property-internal";
import {
  agreementFormSchema,
  documentConfirmSchema,
  documentRefSchema,
  documentUploadRequestSchema,
  ownerFormSchema,
  ownerSearchSchema,
} from "@/lib/validators/property-internal";

// "Data Internal" tab (PRD FR-15). Each action re-checks the session; the service layer
// checks access to the listing (FR-11). Inputs are validated here with Zod (PRD 9.1).

export type FormResult<T = undefined> =
  Result<T> | { ok: false; error: string; fieldErrors: Record<string, string> };

const INVALID_LISTING = { ok: false, error: "Listing tidak ditemukan." } as const;
const uuid = z.uuid();

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}

export async function searchOwnersAction(
  propertyId: string,
  query: string,
): Promise<Result<OwnerOption[]>> {
  const user = await requireUser();
  if (!uuid.safeParse(propertyId).success) return INVALID_LISTING;
  return searchOwners(user, propertyId, ownerSearchSchema.parse(query));
}

export async function linkOwnerAction(
  propertyId: string,
  ownerId: string | null,
): Promise<Result<OwnerView | null>> {
  const user = await requireUser();
  if (!uuid.safeParse(propertyId).success) return INVALID_LISTING;
  if (ownerId !== null && !uuid.safeParse(ownerId).success) {
    return { ok: false, error: "Pemilik tidak ditemukan." };
  }
  return linkOwner(user, propertyId, ownerId);
}

/** `ownerId` null creates a new owner and links it; otherwise edits the linked owner. */
export async function saveOwnerAction(
  propertyId: string,
  ownerId: string | null,
  values: unknown,
): Promise<FormResult<OwnerView>> {
  const user = await requireUser();
  if (!uuid.safeParse(propertyId).success) return INVALID_LISTING;
  if (ownerId !== null && !uuid.safeParse(ownerId).success) {
    return { ok: false, error: "Pemilik tidak ditemukan." };
  }
  const parsed = ownerFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian yang ditandai.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }
  return ownerId
    ? updateLinkedOwner(user, propertyId, ownerId, parsed.data)
    : createOwnerForProperty(user, propertyId, parsed.data);
}

export async function saveAgreementAction(
  propertyId: string,
  values: unknown,
): Promise<FormResult> {
  const user = await requireUser();
  if (!uuid.safeParse(propertyId).success) return INVALID_LISTING;
  const parsed = agreementFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian yang ditandai.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }
  return saveAgreement(user, propertyId, parsed.data);
}

export async function requestDocumentUploadAction(
  input: unknown,
): Promise<Result<{ path: string; uploadUrl: string }>> {
  const user = await requireUser();
  const parsed = documentUploadRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Unggahan tidak valid." };
  }
  return requestDocumentUpload(user, parsed.data.propertyId, parsed.data.fileName);
}

export async function confirmDocumentUploadAction(input: unknown): Promise<Result<DocumentView[]>> {
  const user = await requireUser();
  const parsed = documentConfirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Unggahan tidak valid." };
  const { propertyId, ...rest } = parsed.data;
  return confirmDocumentUpload(user, propertyId, rest);
}

export async function getDocumentLinkAction(
  propertyId: string,
  documentId: string,
  download: boolean,
): Promise<Result<string>> {
  const user = await requireUser();
  const parsed = documentRefSchema.safeParse({ propertyId, documentId });
  if (!parsed.success) return { ok: false, error: "Dokumen tidak ditemukan." };
  return getDocumentLink(user, parsed.data.propertyId, parsed.data.documentId, download === true);
}

export async function deleteDocumentAction(
  propertyId: string,
  documentId: string,
): Promise<Result<DocumentView[]>> {
  const user = await requireUser();
  const parsed = documentRefSchema.safeParse({ propertyId, documentId });
  if (!parsed.success) return { ok: false, error: "Dokumen tidak ditemukan." };
  return deleteDocument(user, parsed.data.propertyId, parsed.data.documentId);
}
