import Image from "next/image";
import Link from "next/link";
import { BadgeCheckIcon, ImageOffIcon, MapPinIcon, StarIcon } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { LISTING_MODE_LABELS } from "@/lib/property-status";
import type { PublicPropertyCard } from "@/lib/services/public-properties";

// Listing card for public lists (PRD FR-02): cover photo, badges, price, title,
// location and the type's short spec line.

/** `preload`: the card is the page's first visible image (LCP), so load it eagerly. */
export function PropertyCard({
  property: p,
  preload = false,
}: {
  property: PublicPropertyCard;
  preload?: boolean;
}) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50">
      <div className="relative aspect-[4/3] bg-muted">
        {p.imageUrl ? (
          <Image
            src={p.imageUrl}
            alt={p.imageAlt}
            fill
            preload={preload}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageOffIcon className="size-8" aria-hidden />
          </div>
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          {p.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
              <BadgeCheckIcon className="size-3.5" aria-hidden /> Terverifikasi
            </span>
          )}
          {p.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
              <StarIcon className="size-3.5" aria-hidden /> Unggulan
            </span>
          )}
          {p.status === "negotiating" && (
            <span className="rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground">
              Negosiasi
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {p.typeLabel} · {LISTING_MODE_LABELS[p.listingMode]}
        </p>
        <p className="text-lg font-bold text-primary">{formatPrice(p.price, p.pricePeriod)}</p>
        <h3 className="line-clamp-2 font-semibold">
          <Link href={p.href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {p.title}
          </Link>
        </h3>
        {p.location && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPinIcon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{p.location}</span>
          </p>
        )}
        {p.specs.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-x-3 gap-y-1 border-t pt-3 text-sm text-foreground/80">
            {p.specs.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
