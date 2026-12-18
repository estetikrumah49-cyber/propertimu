import Link from "next/link";
import { Suspense } from "react";
import { LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_OUT_PATH } from "@/lib/admin-paths";
import { requireUser } from "@/lib/auth";
import { siteConfig } from "@/lib/site-config";

// Every page in the panel renders inside AdminShell, which checks the session on the
// server before any child renders (the proxy is only the first layer, PRD FR-10).

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <>
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 w-full max-w-[1400px] items-center justify-between gap-4 px-4">
          <Link href="/admin" className="font-bold text-primary">
            {siteConfig.brandName} <span className="font-normal text-muted-foreground">Admin</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted-foreground sm:inline">
              {user.fullName} · {user.role === "admin" ? "Admin" : "Staff"}
            </span>
            <form action={SIGN_OUT_PATH} method="post">
              <Button type="submit" variant="outline" size="sm">
                <LogOutIcon />
                Keluar
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6">{children}</main>
    </>
  );
}

function PanelSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-4 px-4 py-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
