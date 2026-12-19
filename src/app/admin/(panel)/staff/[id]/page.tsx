import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ArrowLeftIcon } from "lucide-react";
import { StaffAccountActions, StaffForm } from "@/components/admin/staff-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth";
import { getTeamMember } from "@/lib/services/staff";

export const metadata: Metadata = { title: "Ubah anggota" };

export default function EditStaffPage({ params }: PageProps<"/admin/staff/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href="/admin/staff"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" /> Kembali ke staff
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-xl" />}>
        <EditStaff params={params} />
      </Suspense>
    </div>
  );
}

async function EditStaff({ params }: { params: PageProps<"/admin/staff/[id]">["params"] }) {
  const user = await requireRole("admin");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const m = await getTeamMember(user, id);
  if (!m) notFound();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{m.fullName}</h1>
      <div className="rounded-xl border bg-background p-5">
        <StaffForm
          key={`${m.id}-${m.role}-${m.phoneWa}-${m.fullName}`}
          mode="edit"
          staffId={m.id}
          initial={{ fullName: m.fullName, email: m.email, phoneWa: m.phoneWa ?? "", role: m.role }}
        />
      </div>
      <StaffAccountActions staffId={m.id} isActive={m.isActive} isSelf={m.id === user.id} />
    </div>
  );
}
