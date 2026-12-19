import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/content/static-page";
import { pageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/services/site-settings";

// /kebijakan-privasi (PRD FR-07, 9.3). Draft that describes what the site actually
// collects and why; must be reviewed by a legal consultant (UU No. 27 Tahun 2022 PDP).

export const metadata: Metadata = pageMetadata({
  title: "Kebijakan Privasi",
  description:
    "Data apa yang kami kumpulkan lewat situs ini, untuk apa, dan bagaimana Anda bisa meminta data Anda diubah atau dihapus.",
  path: "/kebijakan-privasi",
});

export default async function PrivacyPage() {
  const s = await getSiteSettings();
  return (
    <StaticPage title="Kebijakan Privasi" updated="19 Desember 2026" draftNotice>
      <p>
        Halaman ini menjelaskan data pribadi yang dikumpulkan {s.brandName} melalui situs ini,
        tujuan penggunaannya, dan hak Anda atas data tersebut sesuai Undang-Undang No. 27 Tahun 2022
        tentang Pelindungan Data Pribadi.
      </p>

      <h2>Data yang kami kumpulkan</h2>
      <ul>
        <li>
          <strong>Form &quot;Tanya Properti Ini&quot;:</strong> nama, nomor WhatsApp, email
          (opsional), pesan, halaman properti yang Anda tanyakan, dan waktu Anda memberi
          persetujuan.
        </li>
        <li>
          <strong>Form &quot;Titip Properti&quot;:</strong> nama, nomor telepon, email (opsional),
          jenis dan lokasi properti, alamat, perkiraan harga, deskripsi, dan waktu Anda memberi
          persetujuan.
        </li>
        <li>
          <strong>Data teknis:</strong> alamat IP Anda diubah menjadi kode acak satu arah (hash)
          untuk mencegah spam dan menghitung jumlah kunjungan listing. Alamat IP aslinya tidak kami
          simpan.
        </li>
      </ul>

      <h2>Untuk apa data digunakan</h2>
      <ul>
        <li>
          Menghubungi Anda untuk menjawab pertanyaan, mengatur survei, atau menindaklanjuti titipan
          properti.
        </li>
        <li>Mencegah penyalahgunaan form dan menjaga keamanan situs.</li>
        <li>Mengetahui listing mana yang paling diminati, dalam bentuk angka gabungan.</li>
      </ul>
      <p>Kami tidak menjual data pribadi Anda dan tidak memakainya untuk iklan pihak lain.</p>

      <h2>Siapa yang bisa mengakses</h2>
      <p>
        Hanya tim {s.brandName} yang bertugas. Data disimpan di layanan penyimpanan dan hosting yang
        kami gunakan untuk menjalankan situs. Jika Anda memilih menghubungi kami lewat WhatsApp,
        percakapan tersebut juga tunduk pada kebijakan privasi WhatsApp.
      </p>

      <h2>Cookie dan penyimpanan di browser</h2>
      <p>
        Pengunjung umum tidak diberi cookie pelacak oleh situs ini. Browser Anda menyimpan penanda
        sementara (selama tab terbuka) agar satu kunjungan tidak dihitung berulang. Cookie hanya
        dipakai untuk login tim kami.
        {s.gaId &&
          " Situs ini juga memakai Google Analytics untuk statistik kunjungan, yang dapat memasang cookie miliknya sendiri."}
      </p>

      <h2>Berapa lama data disimpan</h2>
      <p>
        Data disimpan selama masih diperlukan untuk melayani Anda atau memenuhi kewajiban hukum,
        lalu dihapus. Anda dapat meminta penghapusan lebih awal kapan saja.
      </p>

      <h2>Hak Anda</h2>
      <p>
        Anda berhak meminta salinan data Anda, memperbaikinya, menarik persetujuan, atau meminta
        data dihapus. Hubungi kami lewat{" "}
        <Link href="/kontak" className="text-primary underline">
          halaman Kontak
        </Link>
        {s.email && (
          <>
            {" "}
            atau email{" "}
            <a href={`mailto:${s.email}`} className="text-primary underline">
              {s.email}
            </a>
          </>
        )}
        .
      </p>

      <h2>Perubahan kebijakan</h2>
      <p>Jika kebijakan ini berubah, tanggal di bagian atas halaman akan diperbarui.</p>
    </StaticPage>
  );
}
