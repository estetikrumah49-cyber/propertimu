import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UserPlusIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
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
import { listTeam } from "@/lib/services/staff";
import { STAFF_ROLE_LABELS } from "@/lib/validators/staff";

// Team list (PRD FR-21), admin only.

export const metadata: Metadata = { title: "Staff" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});

export default function StaffPage({ searchParams }: PageProps<"/admin/staff">) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Staff</h1>
          <p className="text-sm text-muted-foreground">
            Anggota tim yang bisa masuk ke panel. Khusus admin.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/staff/baru">
            <UserPlusIcon /> Tambah anggota
          </Link>
        </Button>
      </div>
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <Team searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Team({ searchParams }: { searchParams: PageProps<"/admin/staff">["searchParams"] }) {
  const user = await requireRole("admin");
  const [team, params] = await Promise.all([listTeam(user), searchParams]);
  return (
    <>
      {params.diundang && (
        <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          Undangan terkirim. Anggota baru perlu membuka email dan membuat password sebelum bisa
          masuk.
        </p>
      )}
      <div className="rounded-xl border bg-background">
        <Table className="min-w-[760px]">
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>Peran</TableHead>
              <TableHead className="text-right">Listing</TableHead>
              <TableHead className="text-right">Lead</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {team.map((m) => (
              <TableRow key={m.id} className={cn(!m.isActive && "text-muted-foreground")}>
                <TableCell>
                  <Link
                    href={`/admin/staff/${m.id}`}
                    className="font-medium hover:text-primary hover:underline"
                  >
                    {m.fullName}
                  </Link>
                  {m.id === user.id && (
                    <span className="ml-1 text-xs text-muted-foreground">(Anda)</span>
                  )}
                  <div className="text-xs text-muted-foreground">{m.auth?.email ?? "—"}</div>
                </TableCell>
                <TableCell className="tabular-nums">{m.phoneWa ? `+${m.phoneWa}` : "—"}</TableCell>
                <TableCell>{STAFF_ROLE_LABELS[m.role]}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {m._count.assignedProperties}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {m._count.assignedInquiries}
                </TableCell>
                <TableCell>
                  <StatusBadge
                    active={m.isActive}
                    invited={m.auth?.invited ?? false}
                    lastSignIn={m.auth?.lastSignIn ?? null}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

function StatusBadge({
  active,
  invited,
  lastSignIn,
}: {
  active: boolean;
  invited: boolean;
  lastSignIn: string | null;
}) {
  const label = !active ? "Nonaktif" : invited ? "Belum masuk" : "Aktif";
  return (
    <div>
      <span
        className={cn(
          "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
          !active
            ? "bg-muted text-muted-foreground"
            : invited
              ? "bg-accent text-accent-foreground"
              : "bg-primary/10 text-primary",
        )}
      >
        {label}
      </span>
      {active && lastSignIn && (
        <div className="mt-0.5 text-xs text-muted-foreground">
          Terakhir masuk {dateFormat.format(new Date(lastSignIn))}
        </div>
      )}
    </div>
  );
}
