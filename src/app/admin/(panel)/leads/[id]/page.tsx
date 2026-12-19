import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, ExternalLinkIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import { LeadStatusBadge, OverdueBadge } from "@/components/admin/lead-badges";
import { LeadAssignForm, LeadNoteForm, LeadStatusForm } from "@/components/admin/lead-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { buildWhatsAppUrl } from "@/lib/format";
import { isLeadOverdue, leadOpeningMessage } from "@/lib/lead-status";
import { getLead, listAssignableProfiles } from "@/lib/services/leads";
import { getSiteSettings } from "@/lib/services/site-settings";
import { z } from "zod";

// Lead detail (PRD FR-17): contact, related listing, message, activity log, status,
// assignment and an opening WhatsApp message. Scope is checked in getLead (FR-11).

export const metadata: Metadata = { title: "Detail lead" };

const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default function LeadDetailPage({ params }: PageProps<"/admin/leads/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href="/admin/leads"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" /> Kembali ke daftar leads
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <LeadDetail params={params} />
      </Suspense>
    </div>
  );
}

async function LeadDetail({ params }: { params: PageProps<"/admin/leads/[id]">["params"] }) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [lead, people, settings] = await Promise.all([
    getLead(user, id),
    user.role === "admin" ? listAssignableProfiles() : Promise.resolve([]),
    getSiteSettings(),
  ]);
  if (!lead) notFound();

  const whatsappUrl = buildWhatsAppUrl(
    lead.phone,
    leadOpeningMessage({
      leadName: lead.name,
      staffName: user.fullName,
      brandName: settings.brandName,
      propertyTitle: lead.property?.title ?? null,
    }),
  );

  return (
    // On phones the inner column dissolves (display: contents) so the status card can sit
    // between the contact details and the activity log.
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 max-lg:contents lg:space-y-6">
        <section className="min-w-0 space-y-4 rounded-xl border bg-background p-5 max-lg:order-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{lead.name}</h1>
            <LeadStatusBadge status={lead.status} />
            {isLeadOverdue(lead.status, lead.createdAt, new Date()) && <OverdueBadge />}
          </div>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <Item label="WhatsApp">+{lead.phone}</Item>
            <Item label="Email">{lead.email ?? "–"}</Item>
            <Item label="Masuk">{dateTimeFormat.format(lead.createdAt)}</Item>
            <Item label="Persetujuan data">{dateTimeFormat.format(lead.consentGivenAt)}</Item>
            <Item label="Properti" wide>
              {lead.property ? (
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link
                    href={`/admin/properti/${lead.property.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {lead.property.title} ({lead.property.shortId})
                  </Link>
                  {lead.property.publicHref && (
                    <a
                      href={lead.property.publicHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
                    >
                      Halaman publik <ExternalLinkIcon className="size-3.5" />
                    </a>
                  )}
                  {lead.property.deleted && (
                    <span className="text-muted-foreground">(listing sudah dihapus)</span>
                  )}
                </span>
              ) : (
                "Properti sudah dihapus"
              )}
            </Item>
          </dl>
          <div>
            <h2 className="text-sm font-medium text-muted-foreground">Pesan</h2>
            <p className="mt-1 whitespace-pre-line">{lead.message}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#128C7E] px-4 font-semibold text-white outline-none hover:bg-[#0f7a6d] focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <MessageCircleIcon className="size-5" aria-hidden /> Buka WhatsApp
            </a>
            <a
              href={`tel:+${lead.phone}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <PhoneIcon className="size-5" aria-hidden /> Telepon
            </a>
          </div>
        </section>

        <section
          aria-labelledby="aktivitas"
          className="min-w-0 space-y-4 rounded-xl border bg-background p-5 max-lg:order-3"
        >
          <h2 id="aktivitas" className="text-lg font-semibold">
            Catatan aktivitas
          </h2>
          {lead.notes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada catatan.</p>
          ) : (
            <ol className="space-y-3 border-l pl-4">
              {lead.notes.map((n) => (
                <li key={n.id} className="relative">
                  <span
                    className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-primary"
                    aria-hidden
                  />
                  <p className="text-xs text-muted-foreground">
                    {n.author?.fullName ?? "Pengguna dihapus"} ·{" "}
                    {dateTimeFormat.format(n.createdAt)}
                  </p>
                  <p className="text-sm whitespace-pre-line">{n.body}</p>
                </li>
              ))}
            </ol>
          )}
          <LeadNoteForm leadId={lead.id} />
        </section>
      </div>

      <aside className="space-y-4 max-lg:order-2">
        <div className="space-y-4 rounded-xl border bg-background p-5">
          <LeadStatusForm leadId={lead.id} status={lead.status} />
          <div className="space-y-2 border-t pt-4">
            <p className="text-sm">
              <span className="text-muted-foreground">Ditangani: </span>
              {lead.assignedTo?.fullName ?? "Belum ditugaskan"}
            </p>
            <LeadAssignForm
              leadId={lead.id}
              assignedToId={lead.assignedToId}
              currentUserId={user.id}
              isAdmin={user.role === "admin"}
              people={people}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}

function Item({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
