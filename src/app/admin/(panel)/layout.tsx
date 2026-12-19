import Link from "next/link";
import { Suspense } from "react";
import { LogOutIcon } from "lucide-react";
import { AdminMobileNav, AdminSidebar } from "@/components/admin/admin-nav";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_OUT_PATH } from "@/lib/admin-paths";
import { requireUser } from "@/lib/auth";
import { countNewSubmissions } from "@/lib/services/admin-submissions";
import { countNewLeads } from "@/lib/services/leads";
import { getSiteSettings } from "@/lib/services/site-settings";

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
  const [newLeads, newSubmissions, settings] = await Promise.all([
    countNewLeads(user),
    countNewSubmissions(),
    getSiteSettings(),
  ]);
  const badges = { "/admin/leads": newLeads, "/admin/titipan": newSubmissions };

  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:shadow"
      >
        Langsung ke konten
      </a>
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="flex h-14 w-full items-center justify-between gap-2 px-2 sm:px-4">
          <div className="flex items-center gap-1">
            <AdminMobileNav role={user.role} brandName={settings.brandName} badges={badges} />
            <Link href="/admin" className="px-2 font-bold text-primary">
              {settings.brandName} <span className="font-normal text-muted-foreground">Admin</span>
            </Link>
          </div>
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
      <div className="flex flex-1">
        <AdminSidebar role={user.role} badges={badges} />
        <main id="konten" className="w-full min-w-0 flex-1 px-4 py-6 lg:px-6">
          {children}
        </main>
      </div>
    </>
  );
}

function PanelSkeleton() {
  return (
    <div className="w-full space-y-4 px-4 py-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
