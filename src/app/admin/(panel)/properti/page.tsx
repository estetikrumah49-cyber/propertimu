import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  BadgeCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  StarIcon,
} from "lucide-react";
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
import { requireUser, type CurrentUser } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { LISTING_MODE_LABELS, PROPERTY_STATUS_LABELS } from "@/lib/property-status";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { getActivePropertyTypes } from "@/lib/property-types/active";
import {
  listAdminProperties,
  listStaffOptions,
  type AdminPropertyRow,
} from "@/lib/services/admin-properties";
import {
  PROPERTY_STATUSES,
  UNASSIGNED,
  adminPropertyListHref,
  parseAdminPropertyListQuery,
  type AdminPropertyListQuery,
} from "@/lib/validators/admin-property-list";
import { StatusQuickChange } from "@/components/admin/status-quick-change";
import { isPublicStatus } from "@/lib/publish-rules";
import { toggleArchivedAction, toggleFeaturedAction } from "./actions";

export const metadata: Metadata = { title: "Properti" };

export default function AdminPropertiesPage({ searchParams }: PageProps<"/admin/properti">) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Properti</h1>
          <p className="text-sm text-muted-foreground">
            Kelola semua listing yang bisa Anda akses.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/properti/baru">
            <PlusIcon />
            Tambah listing
          </Link>
        </Button>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <PropertyList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PropertyList({
  searchParams,
}: {
  searchParams: PageProps<"/admin/properti">["searchParams"];
}) {
  const user = await requireUser();
  const query = parseAdminPropertyListQuery(await searchParams);
  const [list, staff] = await Promise.all([
    listAdminProperties(user, query),
    user.role === "admin" ? listStaffOptions() : Promise.resolve([]),
  ]);
  const current = { ...query, hal: list.page };

  return (
    <>
      <Filters query={query} user={user} staff={staff} />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {list.total} listing ditemukan
      </p>
      {list.rows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="rounded-xl border bg-background">
          <PropertyTable rows={list.rows} isAdmin={user.role === "admin"} />
        </div>
      )}
      <Pagination query={current} pageCount={list.pageCount} />
    </>
  );
}

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const SORT_LABELS: Record<AdminPropertyListQuery["urut"], string> = {
  diubah: "Terakhir diubah",
  terbaru: "Terbaru dibuat",
  "harga-tertinggi": "Harga tertinggi",
  "harga-terendah": "Harga terendah",
  dilihat: "Paling banyak dilihat",
  "klik-wa": "Klik WhatsApp terbanyak",
};

async function Filters({
  query,
  user,
  staff,
}: {
  query: AdminPropertyListQuery;
  user: CurrentUser;
  staff: { id: string; fullName: string }[];
}) {
  const types = await getActivePropertyTypes();

  return (
    <form
      method="get"
      action="/admin/properti"
      role="search"
      className="grid gap-3 rounded-xl border bg-background p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7"
    >
      <div className="space-y-1.5 sm:col-span-2 lg:col-span-4 xl:col-span-2">
        <Label htmlFor="q">Cari</Label>
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={query.q ?? ""}
          placeholder="Judul, kota, kecamatan, atau kode"
          className="h-10"
        />
      </div>
      <FilterSelect id="status" label="Status" value={query.status}>
        <option value="">Semua (tanpa arsip)</option>
        {PROPERTY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {PROPERTY_STATUS_LABELS[s]}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect id="jenis" label="Jenis" value={query.jenis}>
        <option value="">Semua jenis</option>
        {types.map((t) => (
          <option key={t.code} value={t.code}>
            {t.label}
          </option>
        ))}
      </FilterSelect>
      <FilterSelect id="mode" label="Mode" value={query.mode}>
        <option value="">Jual & sewa</option>
        <option value="jual">{LISTING_MODE_LABELS.jual}</option>
        <option value="sewa">{LISTING_MODE_LABELS.sewa}</option>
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
      <FilterSelect id="urut" label="Urutkan" value={query.urut}>
        {Object.entries(SORT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </FilterSelect>
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-7">
        <Button type="submit">Terapkan</Button>
        <Button asChild variant="ghost">
          <Link href="/admin/properti">Reset</Link>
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
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} name={id} defaultValue={value ?? ""} className={selectClass}>
        {children}
      </select>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});
const countFormat = new Intl.NumberFormat("id-ID");

function PropertyTable({ rows, isAdmin }: { rows: AdminPropertyRow[]; isAdmin: boolean }) {
  const showStaff = isAdmin;
  return (
    <Table className="min-w-[960px]">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[32%]">Listing</TableHead>
          <TableHead>Jenis</TableHead>
          <TableHead>Harga</TableHead>
          <TableHead>Status</TableHead>
          {showStaff && <TableHead>Staff</TableHead>}
          <TableHead className="text-right">Dilihat</TableHead>
          <TableHead className="text-right">Klik WA</TableHead>
          <TableHead>Diubah</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="whitespace-normal">
              <div className="flex items-start gap-1.5 font-medium">
                {row.isFeatured && (
                  <StarIcon
                    className="mt-0.5 size-4 shrink-0 fill-current text-accent-foreground"
                    aria-label="Unggulan"
                  />
                )}
                <Link
                  href={`/admin/properti/${row.id}`}
                  className="hover:text-primary hover:underline"
                >
                  {row.title}
                </Link>
                {row.isVerified && (
                  <BadgeCheckIcon
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-label="Terverifikasi"
                  />
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {row.shortId} · {[row.district, row.city].filter(Boolean).join(", ")}
              </div>
            </TableCell>
            <TableCell>
              <div>{PROPERTY_TYPE_REGISTRY[row.type]?.label ?? row.type}</div>
              <div className="text-xs text-muted-foreground">
                {LISTING_MODE_LABELS[row.listingMode]}
              </div>
            </TableCell>
            <TableCell>{formatPrice(row.price, row.pricePeriod)}</TableCell>
            <TableCell>
              <StatusQuickChange
                propertyId={row.id}
                title={row.title}
                status={row.status}
                mode={row.listingMode}
                isAdmin={isAdmin}
              />
            </TableCell>
            {showStaff && (
              <TableCell className={cn(!row.assignedTo && "text-muted-foreground")}>
                {row.assignedTo?.fullName ?? "Belum ditugaskan"}
              </TableCell>
            )}
            <TableCell className="text-right tabular-nums">
              {countFormat.format(row.viewCount)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {countFormat.format(row.waClickCount)}
            </TableCell>
            <TableCell>{dateFormat.format(row.updatedAt)}</TableCell>
            <TableCell>
              <QuickActions row={row} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function QuickActions({ row }: { row: AdminPropertyRow }) {
  const archived = row.status === "archived";

  return (
    <div className="flex justify-end gap-1">
      {(isPublicStatus(row.status) || row.isFeatured) && (
        <form action={toggleFeaturedAction}>
          <input type="hidden" name="propertyId" value={row.id} />
          <input type="hidden" name="value" value={String(!row.isFeatured)} />
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            title={row.isFeatured ? "Batalkan unggulan" : "Jadikan unggulan"}
            aria-label={`${row.isFeatured ? "Batalkan unggulan" : "Jadikan unggulan"}: ${row.title}`}
          >
            <StarIcon className={cn(row.isFeatured && "fill-current text-accent-foreground")} />
          </Button>
        </form>
      )}
      <form action={toggleArchivedAction}>
        <input type="hidden" name="propertyId" value={row.id} />
        <input type="hidden" name="value" value={String(!archived)} />
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          title={archived ? "Pulihkan sebagai draf" : "Arsipkan"}
          aria-label={`${archived ? "Pulihkan sebagai draf" : "Arsipkan"}: ${row.title}`}
        >
          {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
        </Button>
      </form>
    </div>
  );
}

function Pagination({ query, pageCount }: { query: AdminPropertyListQuery; pageCount: number }) {
  if (pageCount <= 1) return null;
  const prev = query.hal > 1 ? adminPropertyListHref(query, { hal: query.hal - 1 }) : null;
  const next = query.hal < pageCount ? adminPropertyListHref(query, { hal: query.hal + 1 }) : null;

  return (
    <nav aria-label="Halaman" className="flex items-center justify-between gap-2">
      <PageLink href={prev} label="Sebelumnya" icon="prev" />
      <span className="text-sm text-muted-foreground">
        Halaman {query.hal} dari {pageCount}
      </span>
      <PageLink href={next} label="Berikutnya" icon="next" />
    </nav>
  );
}

function PageLink({
  href,
  label,
  icon,
}: {
  href: string | null;
  label: string;
  icon: "prev" | "next";
}) {
  const content = (
    <>
      {icon === "prev" && <ChevronLeftIcon />}
      {label}
      {icon === "next" && <ChevronRightIcon />}
    </>
  );
  if (!href) {
    return (
      <Button variant="outline" disabled>
        {content}
      </Button>
    );
  }
  return (
    <Button asChild variant="outline">
      <Link href={href}>{content}</Link>
    </Button>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed bg-background p-8 text-center">
      <p className="font-medium">Belum ada listing yang cocok.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Coba longgarkan filter atau kosongkan kata kunci pencarian.
      </p>
      <Button asChild variant="outline" className="mt-4">
        <Link href="/admin/properti">Hapus semua filter</Link>
      </Button>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
