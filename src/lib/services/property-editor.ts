import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { getEnabledTypeCodes } from "@/lib/services/site-settings";
import { findRegionError } from "@/lib/regions";
import { buildPropertySlug, generateShortId } from "@/lib/slug";
import { propertyAccessScope } from "@/lib/services/admin-properties";
import {
  toPropertyFormValues,
  type PropertyFormOutput,
  type PropertyFormValues,
} from "@/lib/validators/property-form";
import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// Create/edit listing, tabs "Info Dasar" + "Lokasi" + "Spesifikasi" (PRD FR-13). Callers validate
// the input with propertyFormSchema first; this layer enforces access (FR-11) and the
// rules that need the database.

export type SaveResult =
  { ok: true; id: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type EditableProperty = {
  id: string;
  shortId: string;
  slug: string;
  status: PropertyStatus;
  values: PropertyFormValues;
};

export async function getEditableProperty(
  user: CurrentUser,
  id: string,
): Promise<EditableProperty | null> {
  const p = await getDb().property.findFirst({
    where: { AND: [{ id }, propertyAccessScope(user)] },
    select: {
      id: true,
      shortId: true,
      slug: true,
      status: true,
      title: true,
      description: true,
      listingMode: true,
      type: true,
      pricePeriod: true,
      price: true,
      priceNegotiable: true,
      assignedToId: true,
      landAreaM2: true,
      buildingAreaM2: true,
      bedrooms: true,
      bathrooms: true,
      certificate: true,
      facilities: true,
      attributes: true,
      province: true,
      city: true,
      district: true,
      addressPublic: true,
      latitude: true,
      longitude: true,
      showExactLocation: true,
    },
  });
  if (!p) return null;
  return {
    id: p.id,
    shortId: p.shortId,
    slug: p.slug,
    status: p.status,
    values: toPropertyFormValues(p),
  };
}

/** Staff that a listing can be assigned to (active profiles), for admins. */
export async function listAssignableStaff(): Promise<{ id: string; fullName: string }[]> {
  return getDb().profile.findMany({
    where: { isActive: true },
    select: { id: true, fullName: true },
    orderBy: { fullName: "asc" },
  });
}

function propertyData(data: PropertyFormOutput) {
  return {
    title: data.title,
    description: data.description,
    listingMode: data.listingMode,
    type: data.type,
    pricePeriod: data.pricePeriod,
    price: BigInt(data.price),
    priceNegotiable: data.priceNegotiable,
    landAreaM2: data.landAreaM2,
    buildingAreaM2: data.buildingAreaM2,
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    certificate: data.certificate,
    facilities: data.facilities,
    attributes: data.attributes as Prisma.InputJsonObject,
    province: data.province,
    city: data.city,
    district: data.district,
    addressPublic: data.addressPublic,
    latitude: data.latitude,
    longitude: data.longitude,
    showExactLocation: data.showExactLocation,
  };
}

async function checkAssignee(assignedToId: string | null, current: string | null) {
  if (!assignedToId || assignedToId === current) return true;
  const profile = await getDb().profile.findUnique({
    where: { id: assignedToId },
    select: { isActive: true },
  });
  return Boolean(profile?.isActive);
}

/** Region names must come from the official list (the browser only offers those). */
function regionResult(data: PropertyFormOutput): SaveResult | null {
  const error = findRegionError(data);
  if (!error) return null;
  return {
    ok: false,
    error: "Periksa kembali isian yang ditandai.",
    fieldErrors: { [error.field]: error.message },
  };
}

const typeNotActive: SaveResult = {
  ok: false,
  error: "Periksa kembali isian yang ditandai.",
  fieldErrors: { type: "Jenis properti ini tidak aktif" },
};
const badAssignee: SaveResult = {
  ok: false,
  error: "Periksa kembali isian yang ditandai.",
  fieldErrors: { assignedToId: "Staff tidak ditemukan atau tidak aktif" },
};

export async function createProperty(
  user: CurrentUser,
  data: PropertyFormOutput,
): Promise<SaveResult> {
  if (!(await getEnabledTypeCodes()).includes(data.type)) return typeNotActive;
  const badRegion = regionResult(data);
  if (badRegion) return badRegion;

  // Staff always own what they create; only admins pick the assignee (FR-11).
  const assignedToId = user.role === "admin" ? data.assignedToId : user.id;
  if (!(await checkAssignee(assignedToId, null))) return badAssignee;

  // short_id is random; retry on the rare unique collision.
  for (let attempt = 0; attempt < 5; attempt++) {
    const shortId = generateShortId();
    try {
      const created = await getDb().property.create({
        data: {
          ...propertyData(data),
          shortId,
          slug: buildPropertySlug(data.title, shortId),
          status: "draft",
          createdById: user.id,
          assignedToId,
        },
        select: { id: true },
      });
      return { ok: true, id: created.id };
    } catch (e) {
      const collision = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!collision) throw e;
    }
  }
  return { ok: false, error: "Gagal membuat kode listing. Coba simpan lagi." };
}

export async function updateProperty(
  user: CurrentUser,
  id: string,
  data: PropertyFormOutput,
): Promise<SaveResult> {
  const current = await getDb().property.findFirst({
    where: { AND: [{ id }, propertyAccessScope(user)] },
    select: { id: true, shortId: true, type: true, assignedToId: true },
  });
  if (!current) return { ok: false, error: "Listing tidak ditemukan atau Anda tidak berhak." };

  // A listing of a since-disabled type can still be edited, but not switched to one.
  if (data.type !== current.type && !(await getEnabledTypeCodes()).includes(data.type)) {
    return typeNotActive;
  }
  const badRegion = regionResult(data);
  if (badRegion) return badRegion;

  const assignedToId = user.role === "admin" ? data.assignedToId : current.assignedToId;
  if (!(await checkAssignee(assignedToId, current.assignedToId))) return badAssignee;

  await getDb().property.update({
    where: { id: current.id },
    data: {
      ...propertyData(data),
      // The short_id never changes, so old links keep resolving (PRD 10.1).
      slug: buildPropertySlug(data.title, current.shortId),
      assignedToId,
    },
  });
  return { ok: true, id: current.id };
}
