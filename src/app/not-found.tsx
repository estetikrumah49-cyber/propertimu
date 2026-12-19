import type { Metadata } from "next";
import { ErrorContent } from "@/components/content/error-content";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

// 404 for every route (PRD FR-08), also the target of the Proxy's real 404s for
// unknown listings, types and cities.

// Next adds "noindex" to not-found responses itself.
export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="flex flex-1 flex-col">
        <ErrorContent
          code="404"
          title="Halaman tidak ditemukan"
          message="Properti atau halaman yang Anda cari mungkin sudah terjual, tersewa, dihapus, atau alamatnya berubah. Coba cari properti lain."
        />
      </main>
      <SiteFooter />
    </>
  );
}
