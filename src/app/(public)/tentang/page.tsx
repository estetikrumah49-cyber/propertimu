import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/static-page";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/services/site-settings";

// /tentang (PRD FR-07). Only states what the site actually does; business facts the
// owner has not provided yet (founding year, team size, office) are left out (PRD 16.4).

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings();
  return pageMetadata({
    title: "Tentang Kami",
    description: `${brandName} membantu Anda membeli, menyewa, dan menitipkan rumah, tanah, kontrakan, dan kos dengan informasi yang jelas.`,
    path: "/tentang",
  });
}

export default async function AboutPage() {
  const { brandName } = await getSiteSettings();
  return (
    <StaticPage
      title={`Tentang ${brandName}`}
      intro="Agensi properti yang mengutamakan informasi jelas dan tanggapan cepat."
      draftNotice
    >
      <p>
        {brandName} adalah agensi properti yang membantu Anda mencari rumah, tanah, kontrakan, dan
        kos untuk dibeli atau disewa, serta membantu pemilik memasarkan propertinya.
      </p>
      <h2>Yang kami lakukan</h2>
      <ul>
        <li>Menampilkan listing dengan harga, luas, foto, dan spesifikasi yang ditulis lengkap.</li>
        <li>Memberi tanda Terverifikasi pada listing yang sudah dicek tim kami.</li>
        <li>Menjawab pertanyaan dan mengatur jadwal survei lewat WhatsApp.</li>
        <li>Membantu pemilik menitipkan properti untuk dipasarkan.</li>
      </ul>
      <h2>Privasi pemilik</h2>
      <p>
        Kontak pemilik tidak pernah kami tampilkan. Calon pembeli atau penyewa selalu terhubung
        dengan tim kami, dan lokasi persis properti hanya ditampilkan bila pemilik setuju.
      </p>
      <div className="flex flex-wrap gap-2 pt-2">
        <Button asChild>
          <Link href="/dijual">Lihat properti dijual</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/titip-properti">Titip properti</Link>
        </Button>
      </div>
    </StaticPage>
  );
}
