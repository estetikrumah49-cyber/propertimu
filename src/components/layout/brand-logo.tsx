import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

/** Text wordmark placeholder until the owner provides a logo (PRD 16.1). */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-md text-lg font-bold tracking-tight text-primary",
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-lg bg-primary text-sm text-primary-foreground"
      >
        {siteConfig.brandName.charAt(0)}
      </span>
      {siteConfig.brandName}
    </Link>
  );
}
