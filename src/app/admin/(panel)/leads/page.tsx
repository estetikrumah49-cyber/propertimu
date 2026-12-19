import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { LeadStatusBadge, OverdueBadge } from "@/components/admin/lead-badges";
import { cn } from "cn";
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
import { selectClass } from "@/components/admin/form-field";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, isLeadOverdue } from "@/lib/lead-status";
import {
  listAssignableProfiles,
  listLeadPropertyOptions,
  listLeads,
  type AdminLeadRow,
} from "@/lib/services/leads";
import {
  UNASSIGNED,
  adminLeadListHref,
  parseAdminLeadListQuery,
  type AdminLeadListQuery,
} from "@/lib/validators/admin-leads";

// Admin leads list (PRD FR-17): filters by status, property and staff, plus search.

export const metadata: Metadata = { title: "Leads" };

export default function AdminLeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
        <p className="text-sm text-muted-foreground">
          Pesan masuk dari form &quot;Tanya Properti Ini&quot;.
        </p>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <LeadList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LeadList({
  searchParams,
}: {
  searchParams: PageProps<"/admin/leads">["searchParams"];
}) {
  const user = await requireUser();
  const query = parseAdminLeadListQuery(await searchParams);
  const [list, properties, staff] = await Promise.all([
    listLeads(user, query),
    listLeadPropertyOptions(user),
    user.role === "admin" ? listAssignableProfiles() : Promise.resolve([]),
  ]);
  const now = new Date();

  return (
    <>
      <Filters query={query} user={user} properties={properties} staff={staff} />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {list.total} lead ditemukan
      </p>
      {list.rows.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-background p-8 text-center">
          <p className="font-medium">Belum ada lead yang cocok.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Lead muncul di sini saat pengunjung mengirim form di halaman properti.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border bg-background">
          <LeadTable rows={list.rows} now={now} showStaff={user.role === "admin"} />
        </div>
      )}
      <Pagination query={{ ...query, hal: list.page }} pageCount={list.pageCount} />
    </>
  );
}

function Filters({
  query,
  user,
  properties,
  staff,
}: {
  query: AdminLeadListQuery;
  user: CurrentUser;
  properties: { id: string; title: string; shortId: string }[];
  staff: { id: string; fullName: string }[];
}) {
  return (
    <form
      method="get"
      action="/admin/leads"
      role="search"
      className="grid gap-3 rounded-xl border bg-background p-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="q">Cari</Label>
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={query.q ?? ""}
          placeholder="Nama, nomor, email, atau isi pesan"
          className="h-10"
        />
      </div>
      <FilterSelect id="status" label="Status" value={query.status}>
        <option value="">Semua status</option>
        {LEAD_STATUSES.map((s) => (
          <option key={s} value={s}>
            {LEAD_STATUS_LABELS[s]}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect id="properti" label="Properti" value={query.properti}>
        <option value="">Semua properti</option>
        {properties.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} ({p.shortId})
          </option>
        ))}
      </FilterSelect>
      {user.role === "admin" && (
        <FilterSelect id="staff" label="Staff" value={query.staff}>
          <option value="">Semua staff</option>
          <option value={UNASSIGNED}>Belum ditugaskan</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName}
            </option>
          ))}
        </FilterSelect>
      )}
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
        <Button type="submit">Terapkan</Button>
        <Button asChild variant="ghost">
          <Link href="/admin/leads">Reset</Link>
        </Button>
      </div>
    </form>
  );
}

function FilterSelect({
  id,
  label,
  value,
  children,
}: {
  id: string;
  label: string;
  value: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} name={id} defaultValue={value ?? ""} className={selectClass}>
        {children}
      </select>
    </div>
  );
}

const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function LeadTable({
  rows,
  now,
  showStaff,
}: {
  rows: AdminLeadRow[];
  now: Date;
  showStaff: boolean;
}) {
  return (
    <Table className="min-w-[860px]">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[26%]">Nama</TableHead>
          <TableHead className="w-[30%]">Properti &amp; pesan</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Staff</TableHead>
          <TableHead>Masuk</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="whitespace-normal">
              <Link
                href={`/admin/leads/${row.id}`}
                className="font-medium hover:text-primary hover:underline"
              >
                {row.name}
              </Link>
              <div className="text-xs text-muted-foreground">+{row.phone}</div>
            </TableCell>
            <TableCell className="whitespace-normal">
              <div className="text-sm">{row.property?.title ?? "Properti sudah dihapus"}</div>
              <div className="line-clamp-1 text-xs text-muted-foreground">{row.message}</div>
            </TableCell>
            <TableCell className="whitespace-normal">
              <div className="flex flex-col items-start gap-1">
                <LeadStatusBadge status={row.status} />
                {isLeadOverdue(row.status, row.createdAt, now) && <OverdueBadge />}
              </div>
            </TableCell>
            <TableCell className={cn(!row.assignedTo && "text-muted-foreground")}>
              {row.assignedTo?.fullName ??
                (showStaff ? "Belum ditugaskan" : "Belum ada (bisa diambil)")}
            </TableCell>
            <TableCell className="text-sm">{dateTimeFormat.format(row.createdAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Pagination({ query, pageCount }: { query: AdminLeadListQuery; pageCount: number }) {
  if (pageCount <= 1) return null;
  const prev = query.hal > 1 ? adminLeadListHref(query, { hal: query.hal - 1 }) : null;
  const next = query.hal < pageCount ? adminLeadListHref(query, { hal: query.hal + 1 }) : null;
  return (
    <nav aria-label="Halaman" className="flex items-center justify-between gap-2">
      {prev ? (
        <Button asChild variant="outline">
          <Link href={prev}>
            <ChevronLeftIcon /> Sebelumnya
          </Link>
        </Button>
      ) : (
        <Button variant="outline" disabled>
          <ChevronLeftIcon /> Sebelumnya
        </Button>
      )}
      <span className="text-sm text-muted-foreground">
        Halaman {query.hal} dari {pageCount}
      </span>
      {next ? (
        <Button asChild variant="outline">
          <Link href={next}>
            Berikutnya <ChevronRightIcon />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" disabled>
          Berikutnya <ChevronRightIcon />
        </Button>
      )}
    </nav>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
