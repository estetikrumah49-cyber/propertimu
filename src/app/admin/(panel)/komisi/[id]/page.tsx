import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ArrowLeftIcon, Trash2Icon } from "lucide-react";
import { deleteCommissionAction } from "@/app/admin/(panel)/komisi/actions";
import { CommissionForm } from "@/components/admin/commission-form";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth";
import { toWibIsoDate } from "@/lib/commission";
import { commissionDefaults, getCommission } from "@/lib/services/commissions";

// Edit a commission (PRD FR-19), admin only.

export const metadata: Metadata = { title: "Ubah komisi" };

export default function EditCommissionPage({ params }: PageProps<"/admin/komisi/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href="/admin/komisi"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" /> Kembali ke komisi
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Ubah komisi</h1>
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-2xl" />}>
        <EditCommission params={params} />
      </Suspense>
    </div>
  );
}

async function EditCommission({ params }: { params: PageProps<"/admin/komisi/[id]">["params"] }) {
  const user = await requireRole("admin");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const c = await getCommission(user, id);
  if (!c) notFound();
  const defaults = await commissionDefaults(user, c.property.id);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-background p-5">
        <CommissionForm
          leads={defaults?.leads ?? (c.inquiry ? [c.inquiry] : [])}
          initial={{
            commissionId: c.id,
            propertyId: c.property.id,
            propertyLabel: `${c.property.title} (${c.property.shortId})`,
            inquiryId: c.inquiry?.id ?? "",
            dealPrice: c.dealPrice.toString(),
            commissionPercent: String(c.commissionPercent.toNumber()).replace(".", ","),
            commissionAmount: c.commissionAmount.toString(),
            closedAt: toWibIsoDate(c.closedAt),
            status: c.status,
            notes: c.notes ?? "",
          }}
        />
      </div>
      <form action={deleteCommissionAction} className="max-w-2xl">
        <input type="hidden" name="commissionId" value={c.id} />
        <ConfirmSubmit message="Hapus catatan komisi ini?" className="text-destructive">
          <Trash2Icon /> Hapus catatan komisi
        </ConfirmSubmit>
      </form>
    </div>
  );
}
