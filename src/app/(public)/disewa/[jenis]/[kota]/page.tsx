import { listingRoute } from "@/components/search/listing-route";

// /disewa/[jenis]/[kota] (PRD FR-02, 10.1). Invalid segments are answered with a 404 by the Proxy.
const route = listingRoute("disewa");
export const generateMetadata = route.generateMetadata;
export default route.Page;
