import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ClockIcon,
  EyeIcon,
  FileClockIcon,
  InboxIcon,
  MessageCircleIcon,
  PlusIcon,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { STALE_DRAFT_DAYS, TOP_VIEWED_DAYS, ageLabel } from "@/lib/dashboard";
import { LEAD_OVERDUE_HOURS } from "@/lib/lead-status";
import { PROPERTY_STATUS_LABELS } from "@/lib/property-status";
import { getDashboard } from "@/lib/services/dashboard";
import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// Admin dashboard (PRD FR-22): summary cards and a "needs action" list.

export const metadata: Metadata = { title: "Dasbor" };

const STATUS_CARDS: PropertyStatus[] = ["published", "negotiating", "draft", "sold", "rented"];
const number = new Intl.NumberFormat("id-ID");

export default function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const user = await requireUser();
  const [params, d] = await Promise.all([searchParams, getDashboard(user)]);
  const denied = params.akses === "ditolak";
  const now = new Date();
  const scopeNote = user.role === "admin" ? "Semua listing" : "Listing Anda";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Halo, {user.fullName}</h1>
          <p className="text-sm text-muted-foreground">Ringkasan hari ini.</p>
        </div>
        <Button asChild>
          <Link href="/admin/properti/baru">
            <PlusIcon /> Tambah listing
          </Link>
        </Button>
      </div>
      {denied && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          Halaman tadi khusus admin.
        </p>
      )}

      <section aria-labelledby="ringkasan" className="space-y-3">
        <h2 id="ringkasan" className="sr-only">
          Ringkasan
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            href={"/admin/leads?status=baru"}
            label="Lead baru"
            value={d.newLeads}
            icon={InboxIcon}
            highlight={d.newLeads > 0}
          />
          <StatCard
            href={"/admin/titipan?status=baru"}
            label="Titipan baru"
            value={d.newSubmissions}
            icon={MessageCircleIcon}
            highlight={d.newSubmissions > 0}
          />
          <StatCard
            href={"/admin/leads?status=baru"}
            label={`Lead > ${LEAD_OVERDUE_HOURS} jam belum dihubungi`}
            value={d.overdueLeadCount}
            icon={ClockIcon}
            warn={d.overdueLeadCount > 0}
          />
          <StatCard
            href={"/admin/properti?status=draft"}
            label={`Draf > ${STALE_DRAFT_DAYS} hari tidak diubah`}
            value={d.staleDraftCount}
            icon={FileClockIcon}
            warn={d.staleDraftCount > 0}
          />
        </div>
        <div className="rounded-xl border bg-background p-4">
          <p className="mb-3 text-sm font-medium">{scopeNote} per status</p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STATUS_CARDS.map((s) => (
              <li key={s}>
                <Link
                  href={`/admin/properti?status=${s}`}
                  className="flex min-h-11 flex-col rounded-lg border px-3 py-2 hover:border-primary hover:bg-primary/5"
                >
                  <span className="text-xl font-bold tabular-nums">
                    {number.format(d.statusCounts[s] ?? 0)}
                  </span>
                  <span className="text-xs text-muted-foreground">{PROPERTY_STATUS_LABELS[s]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="perlu-tindakan"
          className="space-y-3 rounded-xl border bg-background p-4"
        >
          <h2 id="perlu-tindakan" className="text-base font-semibold">
            Perlu tindakan
          </h2>
          {d.overdueLeads.length === 0 && d.staleDrafts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tidak ada yang tertunda. Kerja bagus!</p>
          ) : (
            <>
              {d.overdueLeads.length > 0 && (
                <div>
                  <h3 className="mb-1 text-sm font-medium">
                    Lead belum dihubungi &gt; {LEAD_OVERDUE_HOURS} jam ({d.overdueLeadCount})
                  </h3>
                  <ul className="divide-y">
                    {d.overdueLeads.map((l) => (
                      <li key={l.id}>
                        <Link
                          href={`/admin/leads/${l.id}`}
                          className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2 text-sm hover:text-primary"
                        >
                          <span className="min-w-0">
                            <span className="font-medium">{l.name}</span>
                            <span className="text-muted-foreground">
                              {" "}
                              · {l.property?.title ?? "Tanpa properti"}
                              {user.role === "admin" &&
                                ` · ${l.assignedTo?.fullName ?? "belum ditugaskan"}`}
                            </span>
                          </span>
                          <span className="text-xs whitespace-nowrap text-destructive">
                            masuk {ageLabel(l.createdAt, now)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {d.staleDrafts.length > 0 && (
                <div>
                  <h3 className="mb-1 text-sm font-medium">
                    Draf menggantung &gt; {STALE_DRAFT_DAYS} hari ({d.staleDraftCount})
                  </h3>
                  <ul className="divide-y">
                    {d.staleDrafts.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={`/admin/properti/${p.id}`}
                          className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2 text-sm hover:text-primary"
                        >
                          <span className="min-w-0 font-medium">
                            {p.title || `Draf ${p.shortId}`}
                          </span>
                          <span className="text-xs whitespace-nowrap text-muted-foreground">
                            diubah {ageLabel(p.updatedAt, now)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>

        <section
          aria-labelledby="paling-dilihat"
          className="space-y-3 rounded-xl border bg-background p-4"
        >
          <h2 id="paling-dilihat" className="text-base font-semibold">
            Paling banyak dilihat ({TOP_VIEWED_DAYS} hari terakhir)
          </h2>
          {d.topViewed.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada kunjungan tercatat dalam {TOP_VIEWED_DAYS} hari terakhir.
            </p>
          ) : (
            <ol className="divide-y">
              {d.topViewed.map((p, i) => (
                <li key={p.id}>
                  <Link
                    href={`/admin/properti/${p.id}`}
                    className="flex min-h-11 items-center gap-3 py-2 text-sm hover:text-primary"
                  >
                    <span className="w-5 text-right text-muted-foreground tabular-nums">
                      {i + 1}.
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{p.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {" "}
                        · {PROPERTY_STATUS_LABELS[p.status]}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1" title="Dilihat">
                        <EyeIcon className="size-3.5" aria-hidden /> {number.format(p.views)}
                        <span className="sr-only">kali dilihat</span>
                      </span>
                      <span className="inline-flex items-center gap-1" title="Klik WhatsApp">
                        <MessageCircleIcon className="size-3.5" aria-hidden />{" "}
                        {number.format(p.waClicks)}
                        <span className="sr-only">klik WhatsApp</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          <p className="text-xs text-muted-foreground">
            Satu pengunjung dihitung sekali per 6 jam. Statistik harian dicatat sejak 19 Des 2026.
          </p>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  href,
  label,
  value,
  icon: Icon,
  highlight,
  warn,
}: {
  href: string;
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
  warn?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-24 flex-col justify-between rounded-xl border bg-background p-4 hover:border-primary",
        highlight && "border-primary/50 bg-primary/5",
        warn && "border-destructive/40 bg-destructive/5",
      )}
    >
      <Icon
        className={cn(
          "size-5 text-muted-foreground",
          warn && "text-destructive",
          highlight && "text-primary",
        )}
      />
      <span>
        <span className="block text-2xl font-bold tabular-nums">{number.format(value)}</span>
        <span className="block text-xs text-muted-foreground">{label}</span>
      </span>
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
