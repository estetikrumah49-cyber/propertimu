import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Uploaded logo (PRD FR-20), or a text wordmark when there is none. */
export function BrandLogo({
  name,
  logoUrl,
  className,
}: {
  name: string;
  logoUrl: string | null;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-md text-lg font-bold tracking-tight text-primary",
        className,
      )}
    >
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt={name}
          width={160}
          height={40}
          className="h-9 w-auto max-w-40 object-contain"
          priority
        />
      ) : (
        <>
          <span
            aria-hidden
            className="grid size-8 place-items-center rounded-lg bg-primary text-sm text-primary-foreground"
          >
            {name.charAt(0)}
          </span>
          {name}
        </>
      )}
    </Link>
  );
}
