import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/static-page";
import { pageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/services/site-settings";

// /syarat-ketentuan (PRD FR-07). Draft; must be reviewed by a legal consultant.
// Fees and commission terms are deliberately not stated (agreed in writing, PRD 16.4).

export const metadata: Metadata = pageMetadata({
  title: "Syarat & Ketentuan",
  description: "Ketentuan penggunaan situs, informasi listing, dan layanan titip properti.",
  path: "/syarat-ketentuan",
});

export default async function TermsPage() {
  const { brandName } = await getSiteSettings();
  return (
    <StaticPage title="Syarat & Ketentuan" updated="19 Desember 2026" draftNotice>
      <p>
        Dengan menggunakan situs {brandName}, Anda menyetujui ketentuan berikut. Jika tidak setuju,
        mohon tidak menggunakan situs ini.
      </p>

      <h2>Informasi listing</h2>
      <ul>
        <li>
          Informasi properti (harga, luas, spesifikasi, foto, ketersediaan) disusun berdasarkan data
          dari pemilik dan dapat berubah sewaktu-waktu tanpa pemberitahuan.
        </li>
        <li>
          Lencana <strong>Terverifikasi</strong> berarti tim kami sudah memeriksa listing tersebut,
          tetapi tidak menggantikan pemeriksaan dokumen dan kondisi properti oleh Anda sebelum
          bertransaksi.
        </li>
        <li>Lokasi pada peta dapat berupa perkiraan area untuk melindungi privasi pemilik.</li>
      </ul>

      <h2>Transaksi</h2>
      <p>
        Situs ini tidak memproses pembayaran. Setiap transaksi jual-beli atau sewa dilakukan
        langsung dengan pendampingan tim kami dan dituangkan dalam perjanjian tertulis terpisah.
        Jangan mentransfer uang ke pihak yang mengaku dari {brandName} tanpa konfirmasi lewat kontak
        resmi di halaman{" "}
        <Link href="/kontak" className="text-primary underline">
          Kontak
        </Link>
        .
      </p>

      <h2>Titip properti</h2>
      <p>
        Mengisi form Titip Properti tidak otomatis membuat properti Anda tayang. Tim kami akan
        menghubungi Anda, dan ketentuan pemasaran (termasuk biaya atau komisi) disepakati secara
        tertulis sebelum listing ditayangkan.
      </p>

      <h2>Penggunaan situs</h2>
      <ul>
        <li>
          Dilarang mengirim data palsu, spam, atau konten yang melanggar hukum melalui form di situs
          ini.
        </li>
        <li>
          Foto dan teks di situs ini tidak boleh disalin untuk kepentingan komersial tanpa izin.
        </li>
      </ul>

      <h2>Batasan tanggung jawab</h2>
      <p>
        Kami berusaha menjaga informasi tetap akurat, tetapi tidak bertanggung jawab atas kerugian
        yang timbul dari keputusan yang diambil hanya berdasarkan informasi di situs tanpa
        pemeriksaan lebih lanjut.
      </p>

      <h2>Hukum yang berlaku</h2>
      <p>Ketentuan ini tunduk pada hukum Republik Indonesia.</p>
    </StaticPage>
  );
}
