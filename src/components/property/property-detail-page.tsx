import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  BadgeCheckIcon,
  CheckIcon,
  ChevronRightIcon,
  InfoIcon,
  MapPinIcon,
  StarIcon,
} from "lucide-react";
import { Container } from "@/components/layout/container";
import { LazyPublicMap, ShareButtons } from "@/components/property/detail-client";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyGallery } from "@/components/property/property-gallery";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice, formatPriceFull } from "@/lib/format";
import { LISTING_MODE_LABELS } from "@/lib/property-status";
import { listingPath } from "@/lib/public-urls";
import {
  getPublicPropertyDetail,
  getRelatedProperties,
  type PublicPropertyDetail,
} from "@/lib/services/public-properties";
import { shortIdFromSlug } from "@/lib/slug";
import { InquiryForm } from "@/components/property/inquiry-form";
import { absoluteUrl, listingWhatsAppUrl } from "@/lib/contact";
import { getSiteSettings } from "@/lib/services/site-settings";
import type { Metadata } from "next";
import {
  breadcrumbJsonLd,
  jsonLdString,
  listingJsonLd,
  metaDescription,
  pageMetadata,
} from "@/lib/seo";
import {
  ContactButtons,
  StickyContactBar,
  ViewTracker,
} from "@/components/property/contact-actions";

// Public detail page (PRD FR-03). The Proxy already answered unknown listings with a 404
// and outdated URLs with a 301 (PRD 10.1); the checks here are the second layer.
// Only public fields reach this page (PRD 9.2): no owner, internal or commission data.
// Contacts go to the assigned staff member or the agency (FR-04); the inquiry form
// (FR-05) is hidden on sold/rented listings.

type RouteParams = Promise<{ jenis: string; kota: string; slug: string }>;

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "Asia/Jakarta",
});

async function loadDetail(params: RouteParams) {
  const { slug } = await params;
  const shortId = shortIdFromSlug(slug);
  return shortId ? getPublicPropertyDetail(shortId) : null;
}

export async function detailMetadata(params: RouteParams): Promise<Metadata> {
  const p = await loadDetail(params);
  if (!p) return { title: "Properti tidak ditemukan", robots: { index: false } };
  const where = [p.district, p.cityLabel].filter(Boolean).join(", ");
  const price = formatPrice(p.price, p.pricePeriod);
  const lead = `${p.typeLabel} ${LISTING_MODE_LABELS[p.listingMode].toLowerCase()} di ${where}, ${price}.`;
  const cover = p.images[0];
  return pageMetadata({
    title: p.title,
    description: metaDescription(`${lead} ${p.description}`),
    path: p.href,
    image: cover ? { url: cover.url, alt: cover.alt || p.title } : null,
    type: "article",
  });
}

function crumbs(p: PublicPropertyDetail) {
  return [
    { href: "/", label: "Beranda" },
    { href: listingPath(p.listingMode), label: LISTING_MODE_LABELS[p.listingMode] },
    { href: listingPath(p.listingMode, p.type), label: p.typeLabel },
    { href: listingPath(p.listingMode, p.type, p.citySlug), label: p.cityLabel },
  ];
}

function DetailJsonLd({
  p,
  brandName,
  closed,
}: {
  p: PublicPropertyDetail;
  brandName: string;
  closed: boolean;
}) {
  const data = [
    listingJsonLd({
      title: p.title,
      description: p.description,
      path: p.href,
      images: p.images.map((i) => i.url),
      price: p.price,
      pricePeriod: p.pricePeriod,
      listingMode: p.listingMode,
      closed,
      district: p.district,
      city: p.cityLabel,
      province: p.province,
      publishedAt: p.publishedAt,
      brandName,
    }),
    breadcrumbJsonLd([
      ...crumbs(p).map((c) => ({ name: c.label, path: c.href })),
      { name: p.title, path: p.href },
    ]),
  ];
  return (
    <script
      type="application/ld+json"
      // JSON-LD must be inline; jsonLdString escapes "<" so text cannot close the tag.
      dangerouslySetInnerHTML={{ __html: jsonLdString(data) }}
    />
  );
}

export function PropertyDetailRoute({ params }: { params: RouteParams }) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PropertyDetail params={params} />
    </Suspense>
  );
}

async function PropertyDetail({ params }: { params: RouteParams }) {
  const [p, settings] = await Promise.all([loadDetail(params), getSiteSettings()]);
  if (!p) notFound();
  const contactNumber = p.contactNumber ?? settings.whatsappNumber;
  const closed = p.status === "sold" || p.status === "rented";
  const similarHref = listingPath(p.listingMode, p.type, p.citySlug);
  const locationLine = [p.district, p.cityLabel, p.province].filter(Boolean).join(", ");
  const contact = {
    propertyId: p.id,
    phone: contactNumber,
    whatsappUrl: listingWhatsAppUrl(contactNumber, p.title, absoluteUrl(p.href), closed),
  };

  return (
    <Container className="pt-5 pb-28 sm:pt-8 lg:pb-8">
      <ViewTracker propertyId={p.id} />
      <DetailJsonLd p={p} brandName={settings.brandName} closed={closed} />
      <StickyContactBar {...contact} />
      <Breadcrumbs p={p} />

      {closed && (
        <div
          role="status"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:bg-amber-950/30 dark:text-amber-100"
        >
          <p className="flex items-center gap-2 font-medium">
            <InfoIcon className="size-5 shrink-0" aria-hidden />
            {p.status === "sold" ? "Properti ini sudah terjual." : "Properti ini sudah tersewa."}
          </p>
          <Button asChild>
            <Link href={similarHref}>Lihat properti serupa</Link>
          </Button>
        </div>
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <PropertyGallery photos={p.images} title={p.title} />
        </div>

        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="space-y-4 rounded-xl border bg-card p-5 lg:sticky lg:top-20">
            <div className="flex flex-wrap gap-1.5">
              {p.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                  <BadgeCheckIcon className="size-3.5" aria-hidden /> Terverifikasi
                </span>
              )}
              {p.isFeatured && !closed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                  <StarIcon className="size-3.5" aria-hidden /> Unggulan
                </span>
              )}
              {p.status === "negotiating" && (
                <span className="rounded-full border px-2 py-0.5 text-xs font-medium">
                  Sedang negosiasi
                </span>
              )}
              {closed && (
                <span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background">
                  {p.status === "sold" ? "Terjual" : "Tersewa"}
                </span>
              )}
            </div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {p.typeLabel} · {LISTING_MODE_LABELS[p.listingMode]}
            </p>
            <h1 className="text-xl leading-snug font-bold tracking-tight sm:text-2xl">{p.title}</h1>
            <div>
              <p className="text-2xl font-bold text-primary">
                {formatPrice(p.price, p.pricePeriod)}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatPriceFull(p.price)}
                {p.priceNegotiable && " · bisa nego"}
              </p>
            </div>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPinIcon className="size-4 shrink-0" aria-hidden />
              {[p.district, p.cityLabel].filter(Boolean).join(", ")}
            </p>
            {p.chips.length > 0 && (
              <ul className="flex flex-wrap gap-x-3 gap-y-1 border-t pt-3 text-sm">
                {p.chips.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            )}
            <ContactButtons {...contact} />
            {!closed && (
              <Button asChild variant="secondary" className="w-full">
                <a href="#tanya">Kirim pertanyaan lewat form</a>
              </Button>
            )}
            <ShareButtons title={p.title} />
            <p className="border-t pt-3 text-xs text-muted-foreground">
              Kode listing <span className="font-mono">{p.shortId}</span>
              {p.publishedAt && ` · tayang sejak ${dateFormat.format(new Date(p.publishedAt))}`}
            </p>
          </div>
        </aside>

        <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-2">
          {p.specs.length > 0 && (
            <section aria-labelledby="spesifikasi">
              <h2 id="spesifikasi" className="text-xl font-bold tracking-tight">
                Spesifikasi
              </h2>
              <dl className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                {p.specs.map((s) => (
                  <div key={s.label} className="flex justify-between gap-4 border-b py-2.5 text-sm">
                    <dt className="text-muted-foreground">{s.label}</dt>
                    <dd className="text-right font-medium">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {p.description && (
            <section aria-labelledby="deskripsi">
              <h2 id="deskripsi" className="text-xl font-bold tracking-tight">
                Deskripsi
              </h2>
              {/* Plain text only (PRD 9.1): line breaks kept, no HTML rendered. */}
              <p className="mt-3 leading-relaxed whitespace-pre-line text-foreground/90">
                {p.description}
              </p>
            </section>
          )}

          {p.facilities.length > 0 && (
            <section aria-labelledby="fasilitas">
              <h2 id="fasilitas" className="text-xl font-bold tracking-tight">
                Fasilitas
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {p.facilities.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="lokasi">
            <h2 id="lokasi" className="text-xl font-bold tracking-tight">
              Lokasi
            </h2>
            <p className="mt-2 flex items-start gap-1.5 text-sm">
              <MapPinIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span>
                {p.addressPublic && <span className="block font-medium">{p.addressPublic}</span>}
                {locationLine}
              </span>
            </p>
            {p.location ? (
              <div className="mt-3 space-y-2">
                <LazyPublicMap {...p.location} />
                {!p.location.exact && (
                  <p className="text-xs text-muted-foreground">
                    Lingkaran menunjukkan perkiraan area (±500 m). Lokasi persis diinformasikan saat
                    survei.
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Peta lokasi belum tersedia.</p>
            )}
          </section>

          {!closed && (
            <section id="tanya" aria-labelledby="tanya-judul" className="scroll-mt-20">
              <h2 id="tanya-judul" className="text-xl font-bold tracking-tight">
                Tanya Properti Ini
              </h2>
              <p className="mt-1 mb-4 text-sm text-muted-foreground">
                Tinggalkan pesan, tim kami akan menghubungi Anda melalui WhatsApp.
              </p>
              <InquiryForm propertyId={p.id} whatsappUrl={contact.whatsappUrl} />
            </section>
          )}
        </div>
      </div>

      <Suspense fallback={null}>
        <Related p={p} similarHref={similarHref} />
      </Suspense>
    </Container>
  );
}

function Breadcrumbs({ p }: { p: PublicPropertyDetail }) {
  const items = crumbs(p);
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {items.map((item) => (
          <li key={item.href} className="flex items-center gap-1">
            <Link href={item.href} className="hover:text-primary hover:underline">
              {item.label}
            </Link>
            <ChevronRightIcon className="size-3.5" aria-hidden />
          </li>
        ))}
        <li aria-current="page" className="max-w-[16rem] truncate text-foreground">
          {p.title}
        </li>
      </ol>
    </nav>
  );
}

async function Related({ p, similarHref }: { p: PublicPropertyDetail; similarHref: string }) {
  const related = await getRelatedProperties(p.id, p.listingMode, p.type, p.city);
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="terkait" className="mt-12">
      <div className="flex items-end justify-between gap-4">
        <h2 id="terkait" className="text-xl font-bold tracking-tight">
          {p.typeLabel} lain di {p.cityLabel}
        </h2>
        <Link
          href={similarHref}
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline"
        >
          Lihat semua
        </Link>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((r) => (
          <li key={r.id} className="flex [&>article]:flex-1">
            <PropertyCard property={r} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <Container className="py-5 sm:py-8" aria-busy="true">
      <span className="sr-only">Memuat detail properti…</span>
      <Skeleton className="h-5 w-64" />
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        <Skeleton className="aspect-[4/3] w-full rounded-xl sm:aspect-[16/9]" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    </Container>
  );
}
