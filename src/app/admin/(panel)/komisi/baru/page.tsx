import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { ArrowLeftIcon } from "lucide-react";
import { CommissionForm } from "@/components/admin/commission-form";
import { selectClass } from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth";
import { toWibIsoDate } from "@/lib/commission";
import { PROPERTY_STATUS_LABELS } from "@/lib/property-status";
import { commissionDefaults, commissionPropertyOptions } from "@/lib/services/commissions";

// New commission (PRD FR-19). Step 1 picks the listing (GET ?properti=…); step 2 is
// the form prefilled from it: listing price, agreed percent, today's date.

export const metadata: Metadata = { title: "Catat komisi" };

export default function NewCommissionPage({ searchParams }: PageProps<"/admin/komisi/baru">) {
  return (
    <div className="space-y-4">
      <Link
        href="/admin/komisi"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" /> Kembali ke komisi
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Catat komisi</h1>
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-2xl" />}>
        <NewCommission searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewCommission({
  searchParams,
}: {
  searchParams: PageProps<"/admin/komisi/baru">["searchParams"];
}) {
  const user = await requireRole("admin");
  const raw = (await searchParams).properti;
  const propertyId = z.uuid().safeParse(Array.isArray(raw) ? raw[0] : raw);
  const options = await commissionPropertyOptions(user);
  const defaults = propertyId.success ? await commissionDefaults(user, propertyId.data) : null;
  const selected = defaults && options.find((o) => o.id === defaults.propertyId);

  return (
    <div className="space-y-6">
      <form
        method="get"
        className="flex max-w-2xl flex-wrap items-end gap-2 rounded-xl border bg-background p-4"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="properti">{selected ? "Ganti properti" : "Pilih properti"}</Label>
          <select
            id="properti"
            name="properti"
            defaultValue={selected?.id ?? ""}
            className={selectClass}
            required
          >
            <option value="" disabled>
              Pilih listing…
            </option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title} ({o.shortId}) · {PROPERTY_STATUS_LABELS[o.status]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">
          Lanjut
        </Button>
      </form>

      {defaults && selected && (
        <div className="rounded-xl border bg-background p-5">
          <CommissionForm
            key={selected.id}
            leads={defaults.leads}
            initial={{
              commissionId: null,
              propertyId: selected.id,
              propertyLabel: `${selected.title} (${selected.shortId})`,
              inquiryId: defaults.leads.find((l) => l.status === "deal")?.id ?? "",
              dealPrice: defaults.dealPrice > BigInt(0) ? defaults.dealPrice.toString() : "",
              commissionPercent:
                defaults.commissionPercent !== null
                  ? String(defaults.commissionPercent).replace(".", ",")
                  : "",
              commissionAmount: "",
              closedAt: toWibIsoDate(new Date()),
              status: "pending",
              notes: "",
            }}
          />
        </div>
      )}
    </div>
  );
}
