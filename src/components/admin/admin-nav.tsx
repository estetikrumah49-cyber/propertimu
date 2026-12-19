"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BuildingIcon,
  HandshakeIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MenuIcon,
  SettingsIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { UserRole } from "@/lib/auth";

type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  /** Not built yet: shown greyed out so the menu shape is stable. */
  soon?: boolean;
};

// Sections follow PRD 8.2 (admin/(panel)/...) and the FR-11 role table.
const NAV_ITEMS: AdminNavItem[] = [
  { href: "/admin", label: "Dasbor", icon: LayoutDashboardIcon },
  { href: "/admin/properti", label: "Properti", icon: BuildingIcon },
  { href: "/admin/leads", label: "Leads", icon: InboxIcon },
  { href: "/admin/titipan", label: "Titipan", icon: HandshakeIcon, soon: true },
  { href: "/admin/komisi", label: "Komisi", icon: WalletIcon, adminOnly: true, soon: true },
  { href: "/admin/staff", label: "Staff", icon: UsersIcon, adminOnly: true, soon: true },
  {
    href: "/admin/pengaturan",
    label: "Pengaturan",
    icon: SettingsIcon,
    adminOnly: true,
    soon: true,
  },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** Counters shown next to menu items, keyed by href (e.g. new leads, FR-17). */
export type NavBadges = Partial<Record<string, number>>;

function NavLinks({
  role,
  badges,
  onNavigate,
}: {
  role: UserRole;
  badges: NavBadges;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || role === "admin");

  return (
    <nav aria-label="Menu admin" className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon, soon }) => {
        const base = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium";
        if (soon) {
          return (
            <span
              key={href}
              aria-disabled="true"
              className={cn(base, "cursor-not-allowed text-muted-foreground/60")}
            >
              <Icon className="size-4" />
              {label}
              <span className="ml-auto text-xs font-normal">Segera</span>
            </span>
          );
        }
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              base,
              active
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted hover:text-primary",
            )}
          >
            <Icon className="size-4" />
            {label}
            {!!badges[href] && (
              <span
                className={cn(
                  "ml-auto min-w-6 rounded-full px-1.5 text-center text-xs font-semibold tabular-nums",
                  active
                    ? "bg-primary-foreground text-primary"
                    : "bg-primary text-primary-foreground",
                )}
              >
                {badges[href]! > 99 ? "99+" : badges[href]}
                <span className="sr-only"> baru</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminSidebar({ role, badges }: { role: UserRole; badges: NavBadges }) {
  return (
    <aside className="hidden w-56 shrink-0 border-r bg-background p-3 lg:block">
      <NavLinks role={role} badges={badges} />
    </aside>
  );
}

export function AdminMobileNav({
  role,
  brandName,
  badges,
}: {
  role: UserRole;
  brandName: string;
  badges: NavBadges;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label="Buka menu admin">
          <MenuIcon className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[80%] max-w-xs">
        <SheetHeader>
          <SheetTitle>{brandName} Admin</SheetTitle>
          <SheetDescription className="sr-only">Menu admin</SheetDescription>
        </SheetHeader>
        <div className="px-3">
          <NavLinks role={role} badges={badges} onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
