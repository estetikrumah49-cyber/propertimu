import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeftIcon } from "lucide-react";
import { PropertyForm } from "@/components/admin/property-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getEnabledTypeCodes } from "@/lib/services/site-settings";
import { listProvinceOptions } from "@/lib/regions";
import { listAssignableStaff } from "@/lib/services/property-editor";
import { emptyPropertyForm } from "@/lib/validators/property-form";

export const metadata: Metadata = { title: "Tambah listing" };

export default function NewPropertyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link
        href="/admin/properti"
        className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ChevronLeftIcon className="size-4" /> Daftar properti
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tambah listing</h1>
        <p className="text-sm text-muted-foreground">
          Listing baru disimpan sebagai draf dan belum tampil di situs.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[480px] w-full" />}>
        <NewPropertyForm />
      </Suspense>
    </div>
  );
}

async function NewPropertyForm() {
  const user = await requireUser();
  const typeCodes = await getEnabledTypeCodes();
  const staff = user.role === "admin" ? await listAssignableStaff() : null;
  const first = typeCodes[0];
  if (!first) return <p>Belum ada jenis properti yang aktif.</p>;

  return (
    <PropertyForm
      propertyId={null}
      initialValues={emptyPropertyForm(first)}
      typeCodes={typeCodes}
      staff={staff}
      provinces={listProvinceOptions()}
      submitLabel="Simpan draf"
    />
  );
}
