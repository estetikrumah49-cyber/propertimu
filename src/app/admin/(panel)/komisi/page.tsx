import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DownloadIcon, PlusIcon } from "lucide-react";
import { cn } from "cn";
import { selectClass } from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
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
import { requireRole } from "@/lib/auth";
import { COMMISSION_STATUSES, COMMISSION_STATUS_LABELS } from "@/lib/commission";
import { formatPriceFull } from "@/lib/format";
import { commissionSummary, commissionYears, listCommissions } from "@/lib/services/commissions";
import { commissionListSchema } from "@/lib/validators/commission";

// Commissions (PRD FR-19), admin only: summary, list with filters, CSV export.

export const metadata: Metadata = { title: "Komisi" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});
const monthFormat = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export default function CommissionsPage({ searchParams }: PageProps<"/admin/komisi">) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Komisi</h1>
          <p className="text-sm text-muted-foreground">
            Catatan komisi per transaksi. Khusus admin.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/komisi/baru">
            <PlusIcon /> Catat komisi
          </Link>
        </Button>
      </div>
      <Suspense
        fallback={
          <div className="space-y-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
        }
      >
        <Commissions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Commissions({
  searchParams,
}: {
  searchParams: PageProps<"/admin/komisi">["searchParams"];
}) {
  const user = await requireRole("admin");
  const params = await searchParams;
  const query = commissionListSchema.parse(params);
  const now = new Date();
  const [summary, years, rows] = await Promise.all([
    commissionSummary(user, now),
    commissionYears(user),
    listCommissions(user, query),
  ]);
  const exportParams = new URLSearchParams();
  if (query.status) exportParams.set("status", query.status);
  if (query.tahun) exportParams.set("tahun", String(query.tahun));
  const exportHref = `/admin/komisi/ekspor${exportParams.size ? `?${exportParams}` : ""}`;

  return (
    <>
      {params.tersimpan && (
        <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          Catatan komisi disimpan.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label={`Bulan ini (${monthFormat.format(now)})`} value={summary.month} />
        <SummaryCard label={`Tahun ${now.getFullYear()}`} value={summary.year} />
        <SummaryCard label="Belum dibayar" value={summary.unpaid} highlight />
      </div>

      <form
        method="get"
        action="/admin/komisi"
        className="flex flex-wrap items-end gap-3 rounded-xl border bg-background p-4"
      >
        <div className="w-44 space-y-1.5">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            name="status"
            defaultValue={query.status ?? ""}
            className={selectClass}
          >
            <option value="">Semua</option>
            {COMMISSION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {COMMISSION_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="w-36 space-y-1.5">
          <Label htmlFor="tahun">Tahun closing</Label>
          <select id="tahun" name="tahun" defaultValue={query.tahun ?? ""} className={selectClass}>
            <option value="">Semua</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Terapkan</Button>
        <Button asChild variant="ghost">
          <Link href="/admin/komisi">Reset</Link>
        </Button>
        <Button asChild variant="outline" className="ml-auto">
          <a href={exportHref} download>
            <DownloadIcon /> Ekspor CSV
          </a>
        </Button>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-background p-8 text-center">
          <p className="font-medium">Belum ada catatan komisi.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Catat komisi saat listing terjual atau tersewa.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border bg-background">
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow>
                <TableHead>Closing</TableHead>
                <TableHead className="w-[30%]">Properti</TableHead>
                <TableHead className="text-right">Harga deal</TableHead>
                <TableHead className="text-right">%</TableHead>
                <TableHead className="text-right">Komisi</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Link
                      href={`/admin/komisi/${r.id}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {dateFormat.format(r.closedAt)}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <div>{r.property.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.property.shortId}
                      {r.inquiry && ` · lead: ${r.inquiry.name}`}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatPriceFull(Number(r.dealPrice))}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {String(r.commissionPercent.toNumber()).replace(".", ",")}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatPriceFull(Number(r.commissionAmount))}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                        r.status === "dibayar"
                          ? "bg-foreground text-background"
                          : "bg-accent text-accent-foreground",
                      )}
                    >
                      {COMMISSION_STATUS_LABELS[r.status]}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {rows.length === 500 && (
        <p className="text-sm text-muted-foreground">
          Menampilkan 500 catatan terbaru. Gunakan filter atau ekspor CSV untuk semua data.
        </p>
      )}
    </>
  );
}

function SummaryCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: { total: bigint; count: number };
  highlight?: boolean;
}) {
  return (
    <div className={cn("rounded-xl border bg-background p-4", highlight && "border-accent")}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">{formatPriceFull(Number(value.total))}</p>
      <p className="text-xs text-muted-foreground">{value.count} transaksi</p>
    </div>
  );
}
