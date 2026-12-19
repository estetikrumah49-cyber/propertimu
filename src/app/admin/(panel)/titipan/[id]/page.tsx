import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ArrowLeftIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import { ConvertSubmissionForm, SubmissionStatusForm } from "@/components/admin/submission-actions";
import { SubmissionStatusBadge } from "@/components/admin/submission-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { buildWhatsAppUrl, formatPriceFull } from "@/lib/format";
import { LISTING_MODE_LABELS } from "@/lib/property-status";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { getSubmission } from "@/lib/services/admin-submissions";
import { getSiteSettings } from "@/lib/services/site-settings";

// "Titipan" detail (PRD FR-18): the owner's data, status, and "Jadikan listing draft".

export const metadata: Metadata = { title: "Detail titipan" };

const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default function SubmissionDetailPage({ params }: PageProps<"/admin/titipan/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href="/admin/titipan"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" /> Kembali ke daftar titipan
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SubmissionDetail params={params} />
      </Suspense>
    </div>
  );
}

async function SubmissionDetail({
  params,
}: {
  params: PageProps<"/admin/titipan/[id]">["params"];
}) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [s, settings] = await Promise.all([getSubmission(id), getSiteSettings()]);
  if (!s) notFound();

  const typeLabel = PROPERTY_TYPE_REGISTRY[s.type]?.label ?? s.type;
  const whatsappUrl = buildWhatsAppUrl(
    s.phone,
    `Halo ${s.name}, saya ${user.fullName} dari ${settings.brandName}. Terima kasih sudah menitipkan ${typeLabel.toLowerCase()} Anda di ${s.city}. Kapan kami bisa berdiskusi lebih lanjut?`,
  );
  const converted = s.convertedProperty;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0 space-y-4 rounded-xl border bg-background p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{s.name}</h1>
          <SubmissionStatusBadge status={s.status} />
        </div>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <Item label="WhatsApp">+{s.phone}</Item>
          <Item label="Email">{s.email ?? "–"}</Item>
          <Item label="Properti">
            {typeLabel} · {LISTING_MODE_LABELS[s.listingMode]}
          </Item>
          <Item label="Kota/kabupaten">{s.city}</Item>
          <Item label="Alamat singkat">{s.addressText ?? "–"}</Item>
          <Item label="Perkiraan harga">
            {s.expectedPrice ? formatPriceFull(Number(s.expectedPrice)) : "–"}
          </Item>
          <Item label="Masuk">{dateTimeFormat.format(s.createdAt)}</Item>
          <Item label="Persetujuan data">{dateTimeFormat.format(s.consentGivenAt)}</Item>
        </dl>
        <div>
          <h2 className="text-sm text-muted-foreground">Deskripsi dari pemilik</h2>
          <p className="mt-1 whitespace-pre-line">{s.description ?? "–"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#075E54] px-4 font-semibold text-white outline-none hover:bg-[#064C44] focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <MessageCircleIcon className="size-5" aria-hidden /> Buka WhatsApp
          </a>
          <a
            href={`tel:+${s.phone}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <PhoneIcon className="size-5" aria-hidden /> Telepon
          </a>
        </div>
      </section>

      <aside className="space-y-4 rounded-xl border bg-background p-5">
        <SubmissionStatusForm id={s.id} status={s.status} />
        <div className="border-t pt-4">
          {converted ? (
            <p className="text-sm">
              Sudah dijadikan listing:{" "}
              {converted.deletedAt ? (
                <span className="text-muted-foreground">
                  {converted.title} ({converted.shortId}, sudah dihapus)
                </span>
              ) : (
                <Link
                  href={`/admin/properti/${converted.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {converted.title} ({converted.shortId})
                </Link>
              )}
            </p>
          ) : (
            <ConvertSubmissionForm id={s.id} />
          )}
        </div>
      </aside>
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
