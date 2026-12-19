import type { Metadata } from "next";
import { metaDescription, pageMetadata } from "@/lib/seo";
import Link from "next/link";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BedDoubleIcon,
  Building2Icon,
  FileSearchIcon,
  HouseIcon,
  LandPlotIcon,
  MessageCircleIcon,
  type LucideIcon,
} from "lucide-react";
import { QuickSearch, type QuickSearchType } from "@/components/home/quick-search";
import { Container } from "@/components/layout/container";
import { FloatingWhatsApp } from "@/components/layout/floating-whatsapp";
import { PropertyCard } from "@/components/property/property-card";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LISTING_MODE_LABELS } from "@/lib/property-status";
import type { ListingMode, PropertyTypeCode } from "@/lib/property-types";
import { getActivePropertyTypes } from "@/lib/property-types/active";
import { listingPath } from "@/lib/public-urls";
import { getHomeData, type PublicPropertyCard } from "@/lib/services/public-properties";
import { getSiteSettings } from "@/lib/services/site-settings";

// Home page (PRD FR-01): hero with quick search, categories (active types only),
// featured and latest listings, why us, "Titip Properti" call to action, floating
// WhatsApp button. Listing data is cached and expired by admin changes (FR-16).

const TYPE_ICONS: Partial<Record<PropertyTypeCode, LucideIcon>> = {
  rumah: HouseIcon,
  kavling: LandPlotIcon,
  kontrakan: Building2Icon,
  kos: BedDoubleIcon,
  apartemen: Building2Icon,
  villa: HouseIcon,
  cluster: HouseIcon,
};

const ADVANTAGES = [
  {
    icon: BadgeCheckIcon,
    title: "Listing terverifikasi",
    body: "Listing berlencana Terverifikasi sudah dicek tim kami, mulai dari dokumen hingga kondisi properti.",
  },
  {
    icon: FileSearchIcon,
    title: "Informasi yang jelas",
    body: "Harga, luas, dan spesifikasi ditulis lengkap sesuai jenis properti, supaya Anda bisa membandingkan dengan mudah.",
  },
  {
    icon: MessageCircleIcon,
    title: "Tanya langsung via WhatsApp",
    body: "Setiap listing terhubung ke tim kami. Tanyakan ketersediaan atau atur jadwal survei kapan saja.",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return {
    ...pageMetadata({
      title: `${s.brandName}: properti dijual dan disewa`,
      description: metaDescription(`${s.heroTitle}. ${s.heroSubtitle}`),
      path: "/",
    }),
    // The home page title is the brand itself, without the "| Brand" suffix.
    title: { absolute: `${s.brandName}: properti dijual dan disewa` },
  };
}

export default async function HomePage() {
  const [data, types, settings] = await Promise.all([
    getHomeData(),
    getActivePropertyTypes(),
    getSiteSettings(),
  ]);
  const searchTypes: QuickSearchType[] = types.map((t) => ({
    code: t.code,
    label: t.label,
    modes: Object.keys(t.modes) as ListingMode[],
  }));
  const countOf = (type: string, mode: ListingMode) =>
    data.typeCounts.find((c) => c.type === type && c.mode === mode)?.count ?? 0;
  const categories = types.flatMap((t) =>
    (Object.keys(t.modes) as ListingMode[]).map((mode) => ({
      key: `${t.code}-${mode}`,
      href: listingPath(mode, t.code),
      label: `${t.label} ${LISTING_MODE_LABELS[mode].toLowerCase()}`,
      count: countOf(t.code, mode),
      Icon: TYPE_ICONS[t.code] ?? HouseIcon,
    })),
  );
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Halo ${settings.brandName}, saya ingin bertanya tentang properti.`,
  );

  return (
    <>
      <section className="bg-primary text-primary-foreground">
        <Container className="py-10 sm:py-16">
          <div className="max-w-2xl">
            <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-5xl">
              {settings.heroTitle}
            </h1>
            <p className="mt-3 text-base text-primary-foreground/85 sm:text-lg">
              {settings.heroSubtitle}
            </p>
          </div>
          <div className="mt-6 max-w-3xl sm:mt-8">
            <QuickSearch types={searchTypes} cities={data.cities} />
          </div>
        </Container>
      </section>

      <Container className="space-y-14 py-10 sm:py-14">
        <section aria-labelledby="kategori">
          <h2 id="kategori" className="text-2xl font-bold tracking-tight">
            Cari berdasarkan jenis
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map(({ key, href, label, count, Icon }) => (
              <li key={key}>
                <Link
                  href={href}
                  className="flex h-full min-h-24 flex-col justify-between gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-primary hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Icon className="size-6 text-primary" aria-hidden />
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="text-sm text-muted-foreground">
                      {count > 0 ? `${count} listing` : "Segera hadir"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {data.featured.length > 0 && (
          <ListingSection id="unggulan" title="Listing unggulan" listings={data.featured} />
        )}

        {data.latest.length > 0 ? (
          <ListingSection
            id="terbaru"
            title="Listing terbaru"
            listings={data.latest}
            moreHref={listingPath("jual")}
          />
        ) : (
          <section
            aria-labelledby="terbaru"
            className="rounded-xl border border-dashed p-8 text-center"
          >
            <h2 id="terbaru" className="text-xl font-semibold">
              Belum ada properti yang tayang
            </h2>
            <p className="mt-2 text-muted-foreground">
              Listing baru segera hadir. Hubungi kami via WhatsApp untuk kebutuhan Anda.
            </p>
          </section>
        )}

        <section aria-labelledby="keunggulan">
          <h2 id="keunggulan" className="text-2xl font-bold tracking-tight">
            Kenapa {settings.brandName}?
          </h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {ADVANTAGES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="rounded-xl bg-muted/60 p-5">
                <Icon className="size-7 text-primary" aria-hidden />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="titip"
          className="flex flex-col items-start gap-4 rounded-2xl bg-accent p-6 text-accent-foreground sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <h2 id="titip" className="text-2xl font-bold tracking-tight">
              Titip Properti Anda
            </h2>
            <p className="mt-1 max-w-xl">
              Ingin menjual atau menyewakan properti? Kirim datanya, tim kami akan menghubungi Anda
              untuk survei dan membantu memasarkannya.
            </p>
          </div>
          <Button asChild size="lg" className="shrink-0">
            <Link href="/titip-properti">
              Titip sekarang <ArrowRightIcon />
            </Link>
          </Button>
        </section>
      </Container>

      <FloatingWhatsApp href={whatsappUrl} />
    </>
  );
}

function ListingSection({
  id,
  title,
  listings,
  moreHref,
}: {
  id: string;
  title: string;
  listings: PublicPropertyCard[];
  moreHref?: string;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="flex items-end justify-between gap-4">
        <h2 id={id} className="text-2xl font-bold tracking-tight">
          {title}
        </h2>
        {moreHref && (
          <Link
            href={moreHref}
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Lihat semua <ArrowRightIcon className="size-4" />
          </Link>
        )}
      </div>
      <ul
        className={cn(
          "mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
          listings.length > 6 && "xl:grid-cols-4",
        )}
      >
        {listings.map((p) => (
          <li key={p.id} className="flex">
            <div className="flex w-full flex-col [&>article]:flex-1">
              <PropertyCard property={p} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
