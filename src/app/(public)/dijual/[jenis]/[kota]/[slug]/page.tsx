import { PropertyDetailRoute, detailMetadata } from "@/components/property/property-detail-page";

// /dijual/[jenis]/[kota]/[slug] (PRD FR-03, 10.1). The Proxy answers unknown listings with a
// 404 and outdated URLs with a 301 to the canonical path before this page renders.
export function generateMetadata({ params }: PageProps<"/dijual/[jenis]/[kota]/[slug]">) {
  return detailMetadata(params);
}

export default function DetailPage({ params }: PageProps<"/dijual/[jenis]/[kota]/[slug]">) {
  return <PropertyDetailRoute params={params} />;
}
