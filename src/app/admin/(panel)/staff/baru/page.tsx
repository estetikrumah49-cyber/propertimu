import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { StaffForm } from "@/components/admin/staff-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Tambah anggota" };

export default function NewStaffPage() {
  return (
    <div className="space-y-4">
      <BackLink />
      <h1 className="text-2xl font-bold tracking-tight">Tambah anggota tim</h1>
      <Suspense fallback={<Skeleton className="h-80 w-full max-w-xl" />}>
        <NewStaff />
      </Suspense>
    </div>
  );
}

async function NewStaff() {
  await requireRole("admin");
  return (
    <div className="rounded-xl border bg-background p-5">
      <StaffForm mode="create" initial={{ fullName: "", email: "", phoneWa: "", role: "staff" }} />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/admin/staff"
      className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
    >
      <ArrowLeftIcon className="size-4" /> Kembali ke staff
    </Link>
  );
}
