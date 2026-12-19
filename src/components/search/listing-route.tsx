import { Suspense } from "react";
import {
  ListingSearchPage,
  ListingSearchSkeleton,
  searchMetadata,
} from "@/components/search/listing-search-page";

// Page + metadata for the six listing routes (/dijual, /dijual/[jenis],
// /dijual/[jenis]/[kota] and the /disewa equivalents). Static "dijual"/"disewa" folders
// instead of a dynamic [mode] segment, so any other first segment is a real 404.

type RouteProps = {
  params: Promise<{ jenis?: string; kota?: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function listingRoute(mode: "dijual" | "disewa") {
  const segments = (params: RouteProps["params"]) => params.then((p) => ({ mode, ...p }));

  function ListingRoutePage({ params, searchParams }: RouteProps) {
    return (
      <Suspense fallback={<ListingSearchSkeleton />}>
        <ListingSearchPage segments={segments(params)} searchParams={searchParams} />
      </Suspense>
    );
  }

  return {
    Page: ListingRoutePage,
    generateMetadata: ({ params, searchParams }: RouteProps) =>
      searchMetadata(segments(params), searchParams),
  };
}
