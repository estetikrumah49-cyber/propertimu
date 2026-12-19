import type { Metadata } from "next";
import { CameraIcon, FileCheck2Icon, HandshakeIcon, SearchCheckIcon } from "lucide-react";
import { Container } from "@/components/layout/container";
import { OwnerSubmissionForm, type TypeOption } from "@/components/titip/owner-submission-form";
import { buildWhatsAppUrl } from "@/lib/format";
import { getActivePropertyTypes } from "@/lib/property-types/active";
import { listProvinceOptions } from "@/lib/regions";
import { getSiteSettings } from "@/lib/services/site-settings";
import { pageMetadata } from "@/lib/seo";

// /titip-properti (PRD FR-06): how consignment works, the form, and a short FAQ.
// The copy avoids business terms that are not known yet (fees, response times); those
// are explained by the team and agreed in writing (PRD 16.4).

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings();
  return pageMetadata({
    title: "Titip Properti",
    description: `Titipkan rumah, tanah, atau properti sewaan Anda untuk dipasarkan oleh ${brandName}.`,
    path: "/titip-properti",
  });
}

const STEPS = [
  {
    icon: FileCheck2Icon,
    title: "Anda titip",
    text: "Isi form singkat di bawah ini. Kami menghubungi Anda via WhatsApp.",
  },
  {
    icon: SearchCheckIcon,
    title: "Kami survei",
    text: "Tim kami melihat properti dan memeriksa kelengkapan dokumennya.",
  },
  {
    icon: CameraIcon,
    title: "Kami pasarkan",
    text: "Properti difoto, ditayangkan di situs, dan dipromosikan ke calon pembeli atau penyewa.",
  },
  { icon: HandshakeIcon, title: "Deal", text: "Kami dampingi negosiasi sampai transaksi selesai." },
];

const FAQ = [
  {
    q: "Properti apa saja yang bisa dititipkan?",
    a: "Jenis yang tersedia di form ini, untuk dijual maupun disewakan. Pilihan jenis menyesuaikan apakah properti mau dijual atau disewakan.",
  },
  {
    q: "Dokumen apa yang perlu disiapkan?",
    a: "Umumnya sertifikat (SHM/HGB atau lainnya), PBB terakhir, dan identitas pemilik. Dokumen tidak perlu diunggah di sini; tim kami akan memeriksanya saat survei.",
  },
  {
    q: "Bagaimana dengan biaya atau komisi?",
    a: "Ketentuan kerja sama dijelaskan oleh tim kami saat dihubungi dan dituangkan dalam perjanjian tertulis sebelum properti dipasarkan.",
  },
  {
    q: "Apakah nomor saya akan ditampilkan di situs?",
    a: "Tidak. Kontak pemilik tidak pernah ditampilkan; calon pembeli atau penyewa menghubungi tim kami.",
  },
];

export default async function TitipPropertiPage() {
  const [activeTypes, settings] = await Promise.all([getActivePropertyTypes(), getSiteSettings()]);
  const types: TypeOption[] = activeTypes.map((t) => ({
    code: t.code,
    label: t.label,
    modes: (["jual", "sewa"] as const).filter((m) => m in t.modes),
  }));
  const cities = [
    ...new Set(listProvinceOptions().flatMap((p) => p.cities.map((c) => c.name))),
  ].sort((a, b) => a.localeCompare(b, "id"));
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Halo, saya baru saja mengisi form Titip Properti di situs Anda.",
  );

  return (
    <>
      <section className="border-b bg-muted/40">
        <Container className="py-10 sm:py-14">
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Titip Properti Anda
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
            Ingin menjual atau menyewakan properti? Ceritakan sedikit tentang properti Anda, tim
            kami yang akan mengurus pemasarannya.
          </p>
        </Container>
      </section>

      <Container className="py-10 sm:py-14">
        <section aria-labelledby="alur">
          <h2 id="alur" className="text-2xl font-bold tracking-tight">
            Cara kerjanya
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-xl border bg-card p-5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">Langkah {i + 1}</span>
                </div>
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-labelledby="form-titip" className="rounded-xl border bg-card p-5 sm:p-8">
            <h2 id="form-titip" className="text-2xl font-bold tracking-tight">
              Form titip properti
            </h2>
            <p className="mt-1 mb-6 text-sm text-muted-foreground">
              Isian bertanda opsional boleh dikosongkan.
            </p>
            <OwnerSubmissionForm types={types} cities={cities} whatsappUrl={whatsappUrl} />
          </section>

          <section aria-labelledby="faq">
            <h2 id="faq" className="text-2xl font-bold tracking-tight">
              Pertanyaan umum
            </h2>
            <div className="mt-4 divide-y rounded-xl border bg-card">
              {FAQ.map((item) => (
                <details
                  key={item.q}
                  className="group p-4 [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-medium">
                    {item.q}
                    <span
                      className="text-xl text-muted-foreground transition-transform group-open:rotate-45"
                      aria-hidden
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-sm text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </Container>
    </>
  );
}
