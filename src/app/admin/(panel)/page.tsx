import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Dasbor" };

// Placeholder dashboard. Real cards and "needs action" list come in FR-22.
export default async function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser();
  const params = await searchParams;
  const denied = params.akses === "ditolak";

  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold tracking-tight">Halo, {user.fullName}</h1>
      {denied && (
        <p role="alert" className="text-sm text-destructive">
          Halaman tadi khusus admin.
        </p>
      )}
      <p className="text-muted-foreground">
        Ringkasan dasbor sedang disiapkan. Sementara itu, kelola listing di menu{" "}
        <Link href="/admin/properti" className="font-medium text-primary underline">
          Properti
        </Link>
        .
      </p>
    </div>
  );
}
