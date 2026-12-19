import type { Metadata } from "next";
import { hasQuery, pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon, SearchXIcon } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PropertyCard } from "@/components/property/property-card";
import { FilterPanel } from "@/components/search/filter-panel";
import { SortSelect } from "@/components/search/sort-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PRICE_PERIOD_LABELS,
  CERTIFICATES,
  CERTIFICATE_LABELS,
} from "@/lib/validators/property-form";
import { LISTING_MODE_LABELS } from "@/lib/property-status";
import {
  filterFields,
  typesForMode,
  type ListingMode,
  type PropertyTypeDefinition,
} from "@/lib/property-types";
import { getActivePropertyTypes } from "@/lib/property-types/active";
import { MODE_SEGMENTS, listingPath } from "@/lib/public-urls";
import { cityDisplayName, cityFromSlug } from "@/lib/regions";
import {
  getSearchFacets,
  searchPublicProperties,
  type SearchFacets,
} from "@/lib/services/public-properties";
import { decideSearchRoute, type Params } from "@/lib/search-routing";
import { cn } from "@/lib/utils";
import {
  PUBLIC_PAGE_SIZE,
  PUBLIC_SORTS,
  PUBLIC_SORT_LABELS,
  RENT_PERIODS,
  YES,
  activeFilterCount,
  parsePublicSearchQuery,
  publicSearchHref,
  type PublicSearchQuery,
} from "@/lib/validators/public-search";

// Public listing pages (PRD FR-02): /dijual, /dijual/[jenis], /dijual/[jenis]/[kota] and
// the same for /disewa. Server-rendered; every filter lives in the URL. The filter form
// is a plain GET form (works without JavaScript); when it changes type or city the page
// redirects to the canonical path of PRD 10.1.

type Segments = { mode: string; jenis?: string; kota?: string };

const MODE_BY_SEGMENT: Record<string, ListingMode> = { dijual: "jual", disewa: "sewa" };

type Resolved = {
  mode: ListingMode;
  def?: PropertyTypeDefinition;
  city?: { name: string; slug: string };
  basePath: string;
  query: PublicSearchQuery;
};

/**
 * Second check after the Proxy (which already answered 404s and form redirects with
 * proper status codes): validates the path and parses the query.
 */
function resolveSearch(
  segments: Segments,
  params: Params,
  activeTypes: PropertyTypeDefinition[],
): Resolved {
  const path = [segments.mode, segments.jenis, segments.kota].filter(
    (s): s is string => s !== undefined,
  );
  const decision = decideSearchRoute(path, params, activeTypes);
  if (decision.kind === "not-found") notFound();
  if (decision.kind === "redirect") redirect(decision.location);
  const { mode, def, city } = decision;
  const query = parsePublicSearchQuery(params, def);
  if (!city) query.kec = undefined;
  query.kota = def ? undefined : city?.slug;
  return { mode, def, city, basePath: listingPath(mode, def?.code, segments.kota), query };
}

export function searchTitle(mode: ListingMode, def?: PropertyTypeDefinition, cityName?: string) {
  const what = def
    ? `${def.label} ${LISTING_MODE_LABELS[mode].toLowerCase()}`
    : `Properti ${LISTING_MODE_LABELS[mode].toLowerCase()}`;
  return cityName ? `${what} di ${cityDisplayName(cityName)}` : what;
}

export async function ListingSearchPage({
  segments,
  searchParams,
}: {
  segments: Promise<Segments>;
  searchParams: Promise<Params>;
}) {
  const [seg, params, activeTypes] = await Promise.all([
    segments,
    searchParams,
    getActivePropertyTypes(),
  ]);
  const { mode, def, city, basePath, query } = resolveSearch(seg, params, activeTypes);

  const [result, facets] = await Promise.all([
    searchPublicProperties({
      mode,
      type: def?.code,
      city: city?.name,
      district: query.kec,
      q: query.q,
      priceMin: query.hmin,
      priceMax: query.hmax,
      landMin: query.lt,
      buildingMin: query.lb,
      bedroomsMin: query.kt,
      bathroomsMin: query.km,
      certificate: query.sertifikat,
      period: mode === "sewa" ? query.periode : undefined,
      attrs: query.attrs,
      sort: query.urut,
      page: query.hal,
      pageSize: PUBLIC_PAGE_SIZE,
    }),
    getSearchFacets(mode, def?.code, city?.name),
  ]);

  const title = searchTitle(mode, def, city?.name);
  const otherMode: ListingMode = mode === "jual" ? "sewa" : "jual";
  const filtersActive = activeFilterCount(query) > 0;

  return (
    <Container className="py-6 sm:py-8">
      <nav aria-label="Jenis transaksi" className="flex gap-2">
        {(["jual", "sewa"] as const).map((m) => (
          <Link
            key={m}
            href={listingPath(m)}
            aria-current={m === mode ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium",
              m === mode ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {LISTING_MODE_LABELS[m]}
          </Link>
        ))}
      </nav>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
        {result.total > 0 ? `${result.total} properti ditemukan` : "Tidak ada hasil"}
      </p>

      <div className="mt-5 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside>
          <FilterPanel activeCount={activeFilterCount(query)}>
            <SearchFilters
              types={typesForMode(activeTypes, mode)}
              mode={mode}
              def={def}
              city={city}
              query={query}
              facets={facets}
            />
          </FilterPanel>
        </aside>

        <section aria-labelledby="hasil-pencarian" className="min-w-0">
          <h2 id="hasil-pencarian" className="sr-only">
            Hasil pencarian
          </h2>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {typesForMode(activeTypes, mode).map((t) => (
                <Link
                  key={t.code}
                  href={
                    t.code === def?.code ? listingPath(mode) : listingPath(mode, t.code, city?.slug)
                  }
                  aria-current={t.code === def?.code ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-9 items-center rounded-full border px-3 text-sm",
                    t.code === def?.code
                      ? "border-primary bg-primary/10 text-primary"
                      : "hover:bg-muted",
                  )}
                >
                  {t.label}
                </Link>
              ))}
            </div>
            <SortSelect
              value={query.urut}
              options={PUBLIC_SORTS.map((s) => ({
                value: s,
                label: PUBLIC_SORT_LABELS[s],
                href: publicSearchHref(basePath, query, { urut: s, hal: 1 }),
              }))}
            />
          </div>

          {result.items.length > 0 ? (
            <>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map((p, i) => (
                  <li key={p.id} className="flex [&>article]:flex-1">
                    <PropertyCard property={p} preload={i === 0} />
                  </li>
                ))}
              </ul>
              <Pagination
                page={result.page}
                pageCount={result.pageCount}
                href={(hal) => publicSearchHref(basePath, query, { hal })}
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <SearchXIcon className="mx-auto size-10 text-muted-foreground" aria-hidden />
              <h2 className="mt-3 text-lg font-semibold">Belum ada properti yang cocok</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                Coba longgarkan filter: perlebar rentang harga, hapus beberapa pilihan, atau cari di
                kota lain.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {filtersActive && (
                  <Button asChild variant="outline">
                    <Link href={listingPath(mode, def?.code, city?.slug)}>Hapus semua filter</Link>
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link href={listingPath(otherMode)}>
                    Lihat properti {LISTING_MODE_LABELS[otherMode].toLowerCase()}
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Container>
  );
}

const fieldClass =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-sm";

const MIN_COUNTS = [1, 2, 3, 4, 5];

function SearchFilters({
  mode,
  def,
  city,
  query,
  facets,
  types,
}: {
  types: PropertyTypeDefinition[];
  mode: ListingMode;
  def?: PropertyTypeDefinition;
  city?: { name: string; slug: string };
  query: PublicSearchQuery;
  facets: SearchFacets;
}) {
  const c = def?.commonFields;
  const show = {
    rooms: !c || c.bedrooms,
    bathrooms: !c || c.bathrooms,
    land: !c || c.landArea,
    building: !c || c.buildingArea,
    certificate: mode === "jual" && (!c || c.certificate),
  };
  const periods = RENT_PERIODS.filter((p) =>
    (def ? [def] : types).some((t) => t.modes.sewa?.includes(p)),
  );
  // Keep a city that has no listings right now selectable, so the form shows it.
  const cities =
    city && !facets.cities.some((f) => f.slug === city.slug)
      ? [{ slug: city.slug, name: cityDisplayName(city.name) }, ...facets.cities]
      : facets.cities;

  return (
    <form
      action={`/${MODE_SEGMENTS[mode]}`}
      method="get"
      className="space-y-4 rounded-xl border p-4"
    >
      <input type="hidden" name="urut" value={query.urut === "terbaru" ? "" : query.urut} />
      <input type="hidden" name="asal" value={city?.slug ?? ""} />
      <FilterField id="f-q" label="Kata kunci">
        <Input
          id="f-q"
          name="q"
          type="search"
          defaultValue={query.q}
          placeholder="Mis. dekat stasiun"
          maxLength={80}
          className="h-10"
        />
      </FilterField>
      <FilterField id="f-jenis" label="Jenis properti">
        <select id="f-jenis" name="jenis" defaultValue={def?.code ?? ""} className={fieldClass}>
          <option value="">Semua jenis</option>
          {types.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </select>
      </FilterField>
      <FilterField id="f-kota" label="Kota/kabupaten">
        <select id="f-kota" name="kota" defaultValue={city?.slug ?? ""} className={fieldClass}>
          <option value="">Semua lokasi</option>
          {cities.map((ct) => (
            <option key={ct.slug} value={ct.slug}>
              {ct.name}
            </option>
          ))}
        </select>
      </FilterField>
      {city && facets.districts.length > 0 && (
        <FilterField id="f-kec" label="Kecamatan">
          <select id="f-kec" name="kec" defaultValue={query.kec ?? ""} className={fieldClass}>
            <option value="">Semua kecamatan</option>
            {facets.districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </FilterField>
      )}
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Harga (Rp)</legend>
        <div className="grid grid-cols-2 gap-2">
          <Input
            name="hmin"
            inputMode="numeric"
            aria-label="Harga minimum"
            placeholder="Min"
            defaultValue={query.hmin}
            className="h-10"
          />
          <Input
            name="hmax"
            inputMode="numeric"
            aria-label="Harga maksimum"
            placeholder="Maks"
            defaultValue={query.hmax}
            className="h-10"
          />
        </div>
      </fieldset>
      {mode === "sewa" && periods.length > 1 && (
        <FilterField id="f-periode" label="Periode sewa">
          <select
            id="f-periode"
            name="periode"
            defaultValue={query.periode ?? ""}
            className={fieldClass}
          >
            <option value="">Semua periode</option>
            {periods.map((p) => (
              <option key={p} value={p}>
                {PRICE_PERIOD_LABELS[p]}
              </option>
            ))}
          </select>
        </FilterField>
      )}
      {(show.rooms || show.bathrooms) && (
        <div className="grid grid-cols-2 gap-2">
          {show.rooms && <MinSelect id="f-kt" name="kt" label="Kamar tidur" value={query.kt} />}
          {show.bathrooms && <MinSelect id="f-km" name="km" label="Kamar mandi" value={query.km} />}
        </div>
      )}
      {(show.land || show.building) && (
        <div className="grid grid-cols-2 gap-2">
          {show.land && (
            <FilterField id="f-lt" label="Luas tanah min.">
              <Input
                id="f-lt"
                name="lt"
                inputMode="numeric"
                placeholder="m²"
                defaultValue={query.lt}
                className="h-10"
              />
            </FilterField>
          )}
          {show.building && (
            <FilterField id="f-lb" label="Luas bangunan min.">
              <Input
                id="f-lb"
                name="lb"
                inputMode="numeric"
                placeholder="m²"
                defaultValue={query.lb}
                className="h-10"
              />
            </FilterField>
          )}
        </div>
      )}
      {show.certificate && (
        <FilterField id="f-sertifikat" label="Sertifikat">
          <select
            id="f-sertifikat"
            name="sertifikat"
            defaultValue={query.sertifikat ?? ""}
            className={fieldClass}
          >
            <option value="">Semua sertifikat</option>
            {CERTIFICATES.map((s) => (
              <option key={s} value={s}>
                {CERTIFICATE_LABELS[s]}
              </option>
            ))}
          </select>
        </FilterField>
      )}
      {def && <TypeFilters def={def} query={query} />}
      <div className="flex gap-2 pt-1">
        <Button type="submit" className="flex-1">
          Terapkan
        </Button>
        <Button asChild variant="ghost">
          <Link href={listingPath(mode, def?.code, city?.slug)}>Reset</Link>
        </Button>
      </div>
    </form>
  );
}

function TypeFilters({ def, query }: { def: PropertyTypeDefinition; query: PublicSearchQuery }) {
  return filterFields(def).map((field) => {
    const id = `f-${field.key}`;
    if (field.kind === "boolean") {
      return (
        <label key={field.key} className="flex min-h-10 items-center gap-2 text-sm">
          <input
            type="checkbox"
            name={field.key}
            value={YES}
            defaultChecked={query.attrs[field.key] === true}
            className="size-4 accent-primary"
          />
          {field.filterLabel}
        </label>
      );
    }
    if (field.kind !== "select") return null;
    return (
      <FilterField key={field.key} id={id} label={field.filterLabel}>
        <select
          id={id}
          name={field.key}
          defaultValue={(query.attrs[field.key] as string | undefined) ?? ""}
          className={fieldClass}
        >
          <option value="">Semua</option>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </FilterField>
    );
  });
}

function FilterField({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function MinSelect({
  id,
  name,
  label,
  value,
}: {
  id: string;
  name: string;
  label: string;
  value?: number;
}) {
  return (
    <FilterField id={id} label={label}>
      <select id={id} name={name} defaultValue={value ? String(value) : ""} className={fieldClass}>
        <option value="">Semua</option>
        {MIN_COUNTS.map((n) => (
          <option key={n} value={n}>
            {n}+
          </option>
        ))}
      </select>
    </FilterField>
  );
}

function Pagination({
  page,
  pageCount,
  href,
}: {
  page: number;
  pageCount: number;
  href: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1,
  );
  const linkClass =
    "inline-flex size-11 items-center justify-center rounded-lg border text-sm hover:bg-muted";
  return (
    <nav aria-label="Halaman" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 && (
        <Link
          href={href(page - 1)}
          className={linkClass}
          aria-label="Halaman sebelumnya"
          rel="prev"
        >
          <ChevronLeftIcon className="size-4" />
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - pages[i - 1]! > 1 && <span className="px-1 text-muted-foreground">…</span>}
          <Link
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              linkClass,
              p === page && "border-primary bg-primary text-primary-foreground hover:bg-primary",
            )}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < pageCount && (
        <Link
          href={href(page + 1)}
          className={linkClass}
          aria-label="Halaman berikutnya"
          rel="next"
        >
          <ChevronRightIcon className="size-4" />
        </Link>
      )}
    </nav>
  );
}

export function ListingSearchSkeleton() {
  return (
    <Container className="py-6 sm:py-8" aria-busy="true">
      <span className="sr-only">Memuat daftar properti…</span>
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-4 h-8 w-72" />
      <div className="mt-5 grid gap-6 lg:grid-cols-[280px_1fr]">
        <Skeleton className="h-11 lg:h-[560px]" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-xl border">
              <Skeleton className="aspect-[4/3] rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-36" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}

/** Page title for a listing page; unknown segments fall back to a generic title. */
export async function searchMetadata(
  segments: Promise<Segments>,
  searchParams: Promise<Params>,
): Promise<Metadata> {
  const [seg, params] = await Promise.all([segments, searchParams]);
  const mode = MODE_BY_SEGMENT[seg.mode];
  if (!mode) return { title: "Halaman tidak ditemukan", robots: { index: false } };
  const def = typesForMode(await getActivePropertyTypes(), mode).find((t) => t.code === seg.jenis);
  const city = seg.kota ? (cityFromSlug(seg.kota) ?? undefined) : undefined;
  const title = searchTitle(mode, def, city);
  return pageMetadata({
    title,
    description: `${title}: daftar terbaru lengkap dengan harga, lokasi, foto, dan spesifikasi. Tanya langsung via WhatsApp.`,
    path: listingPath(mode, def?.code, def && city ? seg.kota : undefined),
    noindex: hasQuery(params),
  });
}
