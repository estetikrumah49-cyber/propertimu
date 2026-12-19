import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeftIcon } from "lucide-react";
import { z } from "zod";
import { PropertyForm } from "@/components/admin/property-form";
import { PropertyInternal } from "@/components/admin/property-internal";
import { PropertyPhotos } from "@/components/admin/property-photos";
import { PropertyPublication } from "@/components/admin/property-publication";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getEnabledTypeCodes } from "@/lib/services/site-settings";
import { PROPERTY_STATUS_LABELS } from "@/lib/property-status";
import { listProvinceOptions } from "@/lib/regions";
import { getEditableProperty, listAssignableStaff } from "@/lib/services/property-editor";
import { getInternalData } from "@/lib/services/property-internal";
import { listPhotos } from "@/lib/services/property-photos";
import { getPublicationState } from "@/lib/services/property-status";

export const metadata: Metadata = { title: "Ubah listing" };

export default function EditPropertyPage({
  params,
  searchParams,
}: PageProps<"/admin/properti/[id]">) {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link
        href="/admin/properti"
        className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ChevronLeftIcon className="size-4" /> Daftar properti
      </Link>
      <Suspense fallback={<Skeleton className="h-[560px] w-full" />}>
        <EditProperty params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditProperty({
  params,
  searchParams,
}: Pick<PageProps<"/admin/properti/[id]">, "params" | "searchParams">) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [property, photos, internal, publication, staff, query] = await Promise.all([
    getEditableProperty(user, id),
    listPhotos(user, id),
    getInternalData(user, id),
    getPublicationState(user, id),
    user.role === "admin" ? listAssignableStaff() : Promise.resolve(null),
    searchParams,
  ]);
  // Staff without access get the same 404 as a missing listing (no existence leak).
  if (!property || !photos || !internal || !publication) notFound();

  const typeCodes = await getEnabledTypeCodes();
  if (!typeCodes.includes(property.values.type as (typeof typeCodes)[number])) {
    typeCodes.push(property.values.type as (typeof typeCodes)[number]);
  }

  return (
    <>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Ubah listing</h1>
          <Badge variant="outline">{PROPERTY_STATUS_LABELS[property.status]}</Badge>
        </div>
        <p className="text-sm break-all text-muted-foreground">
          Kode <span className="font-mono">{property.shortId}</span> · slug{" "}
          <span className="font-mono">{property.slug}</span>
        </p>
      </div>
      {query.baru === "1" && (
        <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          Draf tersimpan. Lengkapi foto, lokasi, dan data internal, lalu tayangkan di tab Publikasi.
        </p>
      )}
      <PropertyForm
        propertyId={property.id}
        initialValues={property.values}
        typeCodes={typeCodes}
        staff={staff}
        provinces={listProvinceOptions()}
        submitLabel={property.status === "draft" ? "Simpan draf" : "Simpan perubahan"}
        photos={<PropertyPhotos propertyId={property.id} initialPhotos={photos} />}
        internal={<PropertyInternal propertyId={property.id} initial={internal} />}
        publication={
          <PropertyPublication
            propertyId={property.id}
            state={publication}
            isAdmin={user.role === "admin"}
          />
        }
      />
    </>
  );
}
