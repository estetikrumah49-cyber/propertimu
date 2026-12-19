import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { selectClass } from "@/components/admin/form-field";
import { SubmissionStatusBadge } from "@/components/admin/submission-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { LISTING_MODE_LABELS } from "@/lib/property-status";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { getActivePropertyTypes } from "@/lib/property-types/active";
import { listSubmissions } from "@/lib/services/admin-submissions";
import { SUBMISSION_STATUSES, SUBMISSION_STATUS_LABELS } from "@/lib/submission-status";
import {
  adminSubmissionListHref,
  parseAdminSubmissionListQuery,
  type AdminSubmissionListQuery,
} from "@/lib/validators/admin-submissions";

// Admin "Titipan" list (PRD FR-18): submissions from the public Titip Properti form.

export const metadata: Metadata = { title: "Titipan" };

const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default function AdminSubmissionsPage({ searchParams }: PageProps<"/admin/titipan">) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Titipan properti</h1>
        <p className="text-sm text-muted-foreground">
          Kiriman pemilik dari form &quot;Titip Properti&quot;.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="space-y-3">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
        }
      >
        <SubmissionList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SubmissionList({
  searchParams,
}: {
  searchParams: PageProps<"/admin/titipan">["searchParams"];
}) {
  await requireUser();
  const query = parseAdminSubmissionListQuery(await searchParams);
  const list = await listSubmissions(query);

  return (
    <>
      <Filters query={query} />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {list.total} titipan ditemukan
      </p>
      {list.rows.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-background p-8 text-center">
          <p className="font-medium">Belum ada titipan yang cocok.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Titipan muncul di sini saat pemilik mengisi form di halaman Titip Properti.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border bg-background">
          <Table className="min-w-[820px]">
            <TableHeader>
              <TableRow>
                <TableHead>Pemilik</TableHead>
                <TableHead>Properti</TableHead>
                <TableHead>Perkiraan harga</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Masuk</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-normal">
                    <Link
                      href={`/admin/titipan/${row.id}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {row.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">+{row.phone}</div>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <div>
                      {PROPERTY_TYPE_REGISTRY[row.type]?.label ?? row.type} ·{" "}
                      {LISTING_MODE_LABELS[row.listingMode]}
                    </div>
                    <div className="text-xs text-muted-foreground">{row.city}</div>
                  </TableCell>
                  <TableCell>
                    {row.expectedPrice ? formatPrice(Number(row.expectedPrice)) : "–"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <SubmissionStatusBadge status={row.status} />
                      {row.convertedPropertyId && (
                        <span className="text-xs text-muted-foreground">Sudah jadi listing</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{dateTimeFormat.format(row.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <Pagination query={{ ...query, hal: list.page }} pageCount={list.pageCount} />
    </>
  );
}

async function Filters({ query }: { query: AdminSubmissionListQuery }) {
  const types = await getActivePropertyTypes();
  return (
    <form
      method="get"
      action="/admin/titipan"
      role="search"
      className="grid gap-3 rounded-xl border bg-background p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="q">Cari</Label>
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={query.q ?? ""}
          placeholder="Nama, nomor, email, atau kota"
          className="h-10"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="status">Status</Label>
        <select id="status" name="status" defaultValue={query.status ?? ""} className={selectClass}>
          <option value="">Semua status</option>
          {SUBMISSION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {SUBMISSION_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="jenis">Jenis</Label>
        <select id="jenis" name="jenis" defaultValue={query.jenis ?? ""} className={selectClass}>
          <option value="">Semua jenis</option>
          {types.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit">Terapkan</Button>
        <Button asChild variant="ghost">
          <Link href="/admin/titipan">Reset</Link>
        </Button>
      </div>
    </form>
  );
}

function Pagination({ query, pageCount }: { query: AdminSubmissionListQuery; pageCount: number }) {
  if (pageCount <= 1) return null;
  const prev = query.hal > 1 ? adminSubmissionListHref(query, { hal: query.hal - 1 }) : null;
  const next =
    query.hal < pageCount ? adminSubmissionListHref(query, { hal: query.hal + 1 }) : null;
  const link = (href: string | null, children: React.ReactNode) =>
    href ? (
      <Button asChild variant="outline">
        <Link href={href}>{children}</Link>
      </Button>
    ) : (
      <Button variant="outline" disabled>
        {children}
      </Button>
    );
  return (
    <nav aria-label="Halaman" className="flex items-center justify-between gap-2">
      {link(
        prev,
        <>
          <ChevronLeftIcon /> Sebelumnya
        </>,
      )}
      <span className="text-sm text-muted-foreground">
        Halaman {query.hal} dari {pageCount}
      </span>
      {link(
        next,
        <>
          Berikutnya <ChevronRightIcon />
        </>,
      )}
    </nav>
  );
}
